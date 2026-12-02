import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import next from "next";
import { WebSocketServer, WebSocket } from "ws";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

/** @type {Map<string, any>} */
const rooms = new Map();
/** @type {Map<WebSocket, { clientId: string, roomId: string | null }>} */
const clients = new Map();

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function getBalancedTeam(room) {
  let alpha = 0;
  let omega = 0;
  for (const p of room.players.values()) {
    if (p.team === "alpha") alpha++;
    else omega++;
  }
  return alpha <= omega ? "alpha" : "omega";
}

function serializeRoom(room) {
  const now = Date.now();
  const timeRemaining =
    room.phase === "playing" && room.matchEndTime
      ? Math.max(0, Math.ceil((room.matchEndTime - now) / 1000))
      : room.durationSec;

  return {
    id: room.id,
    hostId: room.hostId,
    phase: room.phase,
    targetKills: room.targetKills,
    durationSec: room.durationSec,
    timeRemaining,
    teamSize: room.teamSize,
    botBackfill: room.botBackfill,
    scores: { ...room.scores },
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      team: p.team,
      weaponId: p.weaponId,
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      hp: p.hp,
      alive: p.alive,
    })),
  };
}

function sendTo(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room, payload, excludeClientId = null) {
  const encoded = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (p.id === excludeClientId) continue;
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(encoded);
    }
  }
}

function endMatch(room, reason = "score") {
  if (room.phase !== "playing") return;
  room.phase = "ended";
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }

  let winner = "draw";
  if (room.scores.alpha > room.scores.omega) winner = "alpha";
  else if (room.scores.omega > room.scores.alpha) winner = "omega";

  broadcastRoom(room, {
    type: "match_ended",
    reason,
    winner,
    scores: { ...room.scores },
    room: serializeRoom(room),
  });
}

function startMatch(room) {
  if (room.timerInterval) clearInterval(room.timerInterval);
  room.phase = "playing";
  room.scores = { alpha: 0, omega: 0 };
  room.matchEndTime = Date.now() + room.durationSec * 1000;
  room.botVitals.clear();

  for (const p of room.players.values()) {
    p.kills = 0;
    p.deaths = 0;
    p.assists = 0;
    p.hp = 100;
    p.alive = true;
    p.respawnAt = 0;
  }

  broadcastRoom(room, {
    type: "match_started",
    room: serializeRoom(room),
  });

  room.timerInterval = setInterval(() => {
    if (room.phase !== "playing") {
      clearInterval(room.timerInterval);
      room.timerInterval = null;
      return;
    }
    const remaining = Math.max(
      0,
      Math.ceil((room.matchEndTime - Date.now()) / 1000)
    );
    if (remaining <= 0) {
      endMatch(room, "time");
    } else {
      broadcastRoom(room, {
        type: "clock_sync",
        timeRemaining: remaining,
        scores: { ...room.scores },
      });
    }
  }, 1000);
}

function removeClientFromRoom(ws) {
  const meta = clients.get(ws);
  if (!meta || !meta.roomId) return;

  const room = rooms.get(meta.roomId);
  meta.roomId = null;
  if (!room) return;

  room.players.delete(meta.clientId);

  if (room.players.size === 0) {
    if (room.timerInterval) clearInterval(room.timerInterval);
    rooms.delete(room.id);
    return;
  }

  if (room.hostId === meta.clientId) {
    const nextHost = room.players.values().next().value;
    if (nextHost) room.hostId = nextHost.id;
  }

  broadcastRoom(room, {
    type: "room_state",
    room: serializeRoom(room),
  });
}

app.prepare().then(() => {
  const server = createServer((req, res) => {
    handle(req, res);
  });

  const handleUpgrade = app.getUpgradeHandler();
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (url.pathname === "/ws") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    } else {
      handleUpgrade(req, socket, head);
    }
  });

  wss.on("connection", (ws) => {
    const clientId = randomUUID().slice(0, 8);
    clients.set(ws, { clientId, roomId: null });
    sendTo(ws, { type: "welcome", clientId });

    ws.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const meta = clients.get(ws);
      if (!meta) return;

      if (msg.type === "join_room") {
        removeClientFromRoom(ws);

        let room;
        if (msg.create) {
          const id = generateRoomCode();
          room = {
            id,
            hostId: clientId,
            phase: "lobby",
            targetKills: Math.min(100, Math.max(10, Number(msg.targetKills) || 30)),
            durationSec: 300,
            teamSize: Math.min(5, Math.max(1, Number(msg.teamSize) || 4)),
            botBackfill: msg.botBackfill !== false,
            scores: { alpha: 0, omega: 0 },
            players: new Map(),
            botVitals: new Map(),
            matchEndTime: null,
            timerInterval: null,
          };
          rooms.set(id, room);
        } else {
          const code = String(msg.roomId || "").trim().toUpperCase();
          room = rooms.get(code);
          if (!room) {
            sendTo(ws, { type: "error", message: `Room "${code}" not found.` });
            return;
          }
        }

        const requestedTeam =
          msg.team === "alpha" || msg.team === "omega"
            ? msg.team
            : getBalancedTeam(room);

        room.players.set(clientId, {
          id: clientId,
          ws,
          name: String(msg.name || "Operator").slice(0, 18),
          team: requestedTeam,
          weaponId: msg.weaponId || "carbine",
          kills: 0,
          deaths: 0,
          assists: 0,
          hp: 100,
          alive: true,
          respawnAt: 0,
        });

        meta.roomId = room.id;

        sendTo(ws, {
          type: "joined_room",
          room: serializeRoom(room),
        });
        broadcastRoom(
          room,
          { type: "room_state", room: serializeRoom(room) },
          clientId
        );
        return;
      }

      if (!meta.roomId) return;
      const room = rooms.get(meta.roomId);
      if (!room) return;
      const player = room.players.get(clientId);
      if (!player) return;

      switch (msg.type) {
        case "leave_room": {
          removeClientFromRoom(ws);
          break;
        }
        case "switch_team": {
          if (msg.team === "alpha" || msg.team === "omega") {
            player.team = msg.team;
            broadcastRoom(room, { type: "room_state", room: serializeRoom(room) });
          }
          break;
        }
        case "set_weapon": {
          if (typeof msg.weaponId === "string") {
            player.weaponId = msg.weaponId;
          }
          break;
        }
        case "update_room_config": {
          if (room.hostId !== clientId || room.phase === "playing") return;
          if (typeof msg.targetKills === "number") {
            room.targetKills = Math.min(100, Math.max(10, msg.targetKills));
          }
          if (typeof msg.teamSize === "number") {
            room.teamSize = Math.min(5, Math.max(1, msg.teamSize));
          }
          if (typeof msg.botBackfill === "boolean") {
            room.botBackfill = msg.botBackfill;
          }
          broadcastRoom(room, { type: "room_state", room: serializeRoom(room) });
          break;
        }
        case "start_match": {
          if (room.hostId !== clientId) return;
          startMatch(room);
          break;
        }
        case "player_state": {
          if (room.phase !== "playing") return;
          broadcastRoom(
            room,
            {
              type: "remote_player_state",
              id: clientId,
              name: player.name,
              team: player.team,
              hp: player.hp,
              alive: player.alive,
              state: msg.state,
            },
            clientId
          );
          break;
        }
        case "player_shot": {
          if (room.phase !== "playing") return;
          broadcastRoom(
            room,
            {
              type: "remote_shot",
              id: clientId,
              weaponId: msg.weaponId,
              origin: msg.origin,
              end: msg.end,
            },
            clientId
          );
          break;
        }
        case "grenade_throw": {
          if (room.phase !== "playing") return;
          broadcastRoom(
            room,
            {
              type: "remote_grenade_throw",
              id: clientId,
              name: player.name,
              team: player.team,
              origin: msg.origin,
              velocity: msg.velocity,
            },
            clientId
          );
          break;
        }
        case "bot_sync": {
          if (room.phase !== "playing" || room.hostId !== clientId) return;
          broadcastRoom(
            room,
            {
              type: "bot_states",
              bots: msg.bots,
            },
            clientId
          );
          break;
        }
        case "report_hit": {
          if (room.phase !== "playing") return;
          const dmg = Math.max(1, Math.min(150, Number(msg.damage) || 0));
          const targetId = String(msg.targetId || "");
          const targetIsBot = Boolean(msg.targetIsBot);
          const headshot = Boolean(msg.headshot);
          const weaponId = String(msg.weaponId || "carbine");
          const attackerIsBot = Boolean(msg.attackerIsBot);
          const attackerId = attackerIsBot ? String(msg.attackerId || "") : clientId;
          const attackerName = attackerIsBot
            ? String(msg.attackerName || "Bot")
            : player.name;
          const attackerTeam =
            msg.attackerTeam === "alpha" || msg.attackerTeam === "omega"
              ? msg.attackerTeam
              : player.team;

          if (!targetIsBot) {
            const victim = room.players.get(targetId);
            if (!victim || !victim.alive || victim.team === attackerTeam) return;

            victim.hp = Math.max(0, victim.hp - dmg);
            const killed = victim.hp <= 0;

            if (killed) {
              victim.alive = false;
              victim.deaths += 1;
              if (!attackerIsBot) {
                const attacker = room.players.get(attackerId);
                if (attacker) attacker.kills += 1;
              }
              room.scores[attackerTeam] += 1;

              setTimeout(() => {
                if (room.phase === "playing" && room.players.has(victim.id)) {
                  victim.hp = 100;
                  victim.alive = true;
                  broadcastRoom(room, {
                    type: "combat_respawn",
                    targetId: victim.id,
                    targetIsBot: false,
                  });
                }
              }, 3000);
            }

            broadcastRoom(room, {
              type: "combat_hit",
              attackerId,
              attackerName,
              attackerTeam,
              targetId: victim.id,
              targetName: victim.name,
              targetTeam: victim.team,
              targetIsBot: false,
              damage: dmg,
              headshot,
              weaponId,
              hpLeft: victim.hp,
              killed,
              scores: { ...room.scores },
              room: killed ? serializeRoom(room) : undefined,
            });

            if (killed && room.scores[attackerTeam] >= room.targetKills) {
              endMatch(room, "score");
            }
          } else {
            // Forward bot hit to room host so Yuka bot simulation applies damage cleanly
            const host = room.players.get(room.hostId);
            if (host && host.ws) {
              sendTo(host.ws, {
                type: "apply_bot_damage",
                attackerId,
                attackerName,
                attackerTeam,
                targetId,
                damage: dmg,
                headshot,
                weaponId,
              });
            }
          }
          break;
        }
        case "bot_killed": {
          // Host reports authoritative bot elimination
          if (room.phase !== "playing" || room.hostId !== clientId) return;
          const attackerTeam = msg.attackerTeam === "omega" ? "omega" : "alpha";
          if (!msg.attackerIsBot) {
            const attacker = room.players.get(msg.attackerId);
            if (attacker) attacker.kills += 1;
          }
          room.scores[attackerTeam] += 1;

          broadcastRoom(room, {
            type: "combat_hit",
            attackerId: msg.attackerId,
            attackerName: msg.attackerName,
            attackerTeam,
            targetId: msg.targetId,
            targetName: msg.targetName,
            targetTeam: msg.targetTeam,
            targetIsBot: true,
            damage: msg.damage || 100,
            headshot: Boolean(msg.headshot),
            weaponId: msg.weaponId || "carbine",
            hpLeft: 0,
            killed: true,
            scores: { ...room.scores },
            room: serializeRoom(room),
          });

          if (room.scores[attackerTeam] >= room.targetKills) {
            endMatch(room, "score");
          }
          break;
        }
        case "pickup_heal": {
          if (room.phase !== "playing") return;
          player.hp = Math.min(100, player.hp + Number(msg.amount || 35));
          break;
        }
      }
    });

    ws.on("close", () => {
      removeClientFromRoom(ws);
      clients.delete(ws);
    });
  });

  server.listen(port, hostname, () => {
    console.log(
      `> NextTDM Server ready at http://${hostname}:${port} (${dev ? "dev" : "production"})`
    );
  });
});