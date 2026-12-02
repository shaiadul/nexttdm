import { soundEngine } from "../audio/SoundEngine";
import { WEAPONS } from "../config/weapons";
import {
  pushImpact,
  pushTracer,
  queueGrenadeThrow,
  useGameStore,
  worldRuntime,
} from "../state/useGameStore";
import type {
  BotNetSnapshot,
  DamageWeaponId,
  NetworkRoomState,
  TeamId,
  Vec3Tuple,
  WeaponId,
} from "../types";

export interface IncomingBotDamage {
  attackerId: string;
  attackerName: string;
  attackerTeam: TeamId;
  targetId: string;
  damage: number;
  headshot: boolean;
  weaponId: DamageWeaponId;
}

class NetworkManager {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private onBotDamageFromNet: ((ev: IncomingBotDamage) => void) | null = null;

  connect() {
    if (typeof window === "undefined") return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const url =
      process.env.NEXT_PUBLIC_WS_URL ||
      `${protocol}://${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        useGameStore.getState().setWsStatus(true, "ws", null);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          this.handleMessage(msg);
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        useGameStore
          .getState()
          .setWsStatus(
            false,
            "offline",
            "Multiplayer WS unavailable — Bot mode ready, or run `npm run dev` for WS."
          );
      };

      ws.onclose = () => {
        this.ws = null;
        useGameStore.getState().setWsStatus(false, "offline", null);
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
          if (useGameStore.getState().phase === "lobby") {
            this.connect();
          }
        }, 3000);
      };
    } catch {
      useGameStore
        .getState()
        .setWsStatus(false, "offline", "WebSocket connection failed.");
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  setBotDamageHandler(handler: ((ev: IncomingBotDamage) => void) | null) {
    this.onBotDamageFromNet = handler;
  }

  private send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  createRoom(opts: {
    name: string;
    team?: TeamId;
    weaponId: WeaponId;
    targetKills: number;
    teamSize: number;
    botBackfill: boolean;
  }) {
    this.send({ type: "join_room", create: true, ...opts });
  }

  joinRoom(opts: {
    roomId: string;
    name: string;
    team?: TeamId;
    weaponId: WeaponId;
  }) {
    this.send({ type: "join_room", create: false, ...opts });
  }

  leaveRoom() {
    this.send({ type: "leave_room" });
    useGameStore.getState().setRoomState(null);
  }

  switchTeam(team: TeamId) {
    this.send({ type: "switch_team", team });
  }

  setWeapon(weaponId: WeaponId) {
    this.send({ type: "set_weapon", weaponId });
  }

  updateRoomConfig(cfg: {
    targetKills?: number;
    teamSize?: number;
    botBackfill?: boolean;
  }) {
    this.send({ type: "update_room_config", ...cfg });
  }

  startMatch() {
    this.send({ type: "start_match" });
  }

  sendPlayerState(state: {
    position: Vec3Tuple;
    yaw: number;
    pitch: number;
    velocity: Vec3Tuple;
    crouched: boolean;
    weaponId: WeaponId;
    firing: boolean;
  }) {
    this.send({ type: "player_state", state });
  }

  sendShot(weaponId: WeaponId, origin: Vec3Tuple, end: Vec3Tuple) {
    this.send({ type: "player_shot", weaponId, origin, end });
  }

  sendGrenadeThrow(origin: Vec3Tuple, velocity: Vec3Tuple) {
    this.send({ type: "grenade_throw", origin, velocity });
  }

  sendBotSync(bots: BotNetSnapshot[]) {
    this.send({ type: "bot_sync", bots });
  }

  reportHit(payload: {
    targetId: string;
    targetIsBot: boolean;
    damage: number;
    headshot: boolean;
    weaponId: DamageWeaponId;
    attackerIsBot?: boolean;
    attackerId?: string;
    attackerName?: string;
    attackerTeam?: TeamId;
  }) {
    this.send({ type: "report_hit", ...payload });
  }

  reportBotKilled(payload: {
    attackerId: string;
    attackerName: string;
    attackerTeam: TeamId;
    attackerIsBot: boolean;
    targetId: string;
    targetName: string;
    targetTeam: TeamId;
    damage: number;
    headshot: boolean;
    weaponId: DamageWeaponId;
  }) {
    this.send({ type: "bot_killed", ...payload });
  }

  sendHealPickup(amount: number) {
    this.send({ type: "pickup_heal", amount });
  }

  private handleMessage(msg: Record<string, unknown>) {
    const store = useGameStore.getState();

    switch (msg.type) {
      case "welcome": {
        if (typeof msg.clientId === "string") {
          store.setLocalId(msg.clientId);
        }
        break;
      }
      case "error": {
        store.setWsStatus(
          store.wsConnected,
          store.transportMode,
          String(msg.message || "Room error")
        );
        break;
      }
      case "joined_room":
      case "room_state": {
        const room = msg.room as NetworkRoomState;
        store.setRoomState(room);
        const me = room.players.find((p) => p.id === store.localId);
        if (me) store.setLocalTeam(me.team);
        if (room.phase === "playing" && store.phase !== "playing") {
          store.startMultiplayerMatch(room);
        }
        break;
      }
      case "match_started": {
        const room = msg.room as NetworkRoomState;
        store.startMultiplayerMatch(room);
        break;
      }
      case "clock_sync": {
        if (typeof msg.timeRemaining === "number") {
          store.setTimeRemaining(msg.timeRemaining);
        }
        if (msg.scores) {
          store.setScores(msg.scores as { alpha: number; omega: number });
        }
        break;
      }
      case "remote_player_state": {
        const id = String(msg.id);
        const s = msg.state as {
          position: Vec3Tuple;
          yaw: number;
          pitch: number;
          velocity: Vec3Tuple;
          crouched: boolean;
          weaponId: WeaponId;
          firing: boolean;
        };
        const existing = worldRuntime.entities.get(id);
        if (existing) {
          existing.position = s.position;
          existing.yaw = s.yaw;
          existing.pitch = s.pitch;
          existing.velocity = s.velocity;
          existing.crouched = s.crouched;
          existing.weaponId = s.weaponId;
          existing.firing = s.firing;
          existing.hp = Number(msg.hp ?? existing.hp);
          existing.alive = Boolean(msg.alive ?? existing.alive);
          existing.team = (msg.team as TeamId) ?? existing.team;
          existing.name = String(msg.name ?? existing.name);
        } else {
          worldRuntime.entities.set(id, {
            id,
            name: String(msg.name || "Operator"),
            team: (msg.team as TeamId) || "alpha",
            isBot: false,
            position: s.position,
            yaw: s.yaw,
            pitch: s.pitch,
            velocity: s.velocity,
            hp: Number(msg.hp ?? 100),
            maxHp: 100,
            alive: Boolean(msg.alive ?? true),
            weaponId: s.weaponId,
            crouched: s.crouched,
            firing: s.firing,
            lastFireAt: 0,
            lastDamagedAt: 0,
          });
        }
        break;
      }
      case "remote_shot": {
        const weaponId = (msg.weaponId as WeaponId) || "carbine";
        const origin = msg.origin as Vec3Tuple;
        const end = msg.end as Vec3Tuple;
        const weapon = WEAPONS[weaponId];
        pushTracer({
          from: origin,
          to: end,
          color: weapon.tracerColor,
          width: weapon.tracerWidth,
        });
        pushImpact({
          position: end,
          normal: [0, 1, 0],
          color: "#94a3b8",
          isHit: false,
        });
        soundEngine.playShot(weaponId, 0.35);
        break;
      }
      case "remote_grenade_throw": {
        queueGrenadeThrow({
          id: Math.random().toString(36).slice(2, 10),
          throwerId: String(msg.id),
          throwerName: String(msg.name || "Operator"),
          throwerTeam: (msg.team as TeamId) || "alpha",
          origin: msg.origin as Vec3Tuple,
          velocity: msg.velocity as Vec3Tuple,
          isLocal: false,
        });
        soundEngine.playGrenadeThrow();
        break;
      }
      case "bot_states": {
        const bots = (msg.bots as BotNetSnapshot[]) || [];
        for (const b of bots) {
          const existing = worldRuntime.entities.get(b.id);
          if (existing) {
            existing.position = b.position;
            existing.yaw = b.yaw;
            existing.hp = b.hp;
            existing.alive = b.alive;
            existing.weaponId = b.weaponId;
            existing.firing = b.firing;
            existing.aiState = b.aiState;
          } else {
            worldRuntime.entities.set(b.id, {
              id: b.id,
              name: b.name,
              team: b.team,
              isBot: true,
              position: b.position,
              yaw: b.yaw,
              pitch: 0,
              velocity: [0, 0, 0],
              hp: b.hp,
              maxHp: 100,
              alive: b.alive,
              weaponId: b.weaponId,
              crouched: false,
              firing: b.firing,
              lastFireAt: 0,
              lastDamagedAt: 0,
              aiState: b.aiState,
            });
          }
        }
        break;
      }
      case "apply_bot_damage": {
        if (this.onBotDamageFromNet) {
          this.onBotDamageFromNet({
            attackerId: String(msg.attackerId),
            attackerName: String(msg.attackerName),
            attackerTeam: msg.attackerTeam as TeamId,
            targetId: String(msg.targetId),
            damage: Number(msg.damage),
            headshot: Boolean(msg.headshot),
            weaponId: (msg.weaponId as DamageWeaponId) || "carbine",
          });
        }
        break;
      }
      case "combat_hit": {
        const scores = msg.scores as { alpha: number; omega: number } | undefined;
        if (scores) store.setScores(scores);
        if (msg.room) store.setRoomState(msg.room as NetworkRoomState);

        const targetId = String(msg.targetId);
        const hpLeft = Number(msg.hpLeft ?? 0);
        const killed = Boolean(msg.killed);

        if (targetId === store.localId) {
          store.setLocalHp(hpLeft, true);
          if (killed) {
            store.setLocalAlive(false, String(msg.attackerName || "Enemy"));
            store.setRespawnCountdown(3);
          }
        } else {
          const ent = worldRuntime.entities.get(targetId);
          if (ent) {
            ent.hp = hpLeft;
            ent.alive = !killed;
          }
        }

        if (killed) {
          if (msg.attackerId === store.localId) {
            soundEngine.playKillConfirm();
            store.triggerKillBanner(
              String(msg.targetName),
              Boolean(msg.headshot),
              (msg.weaponId as DamageWeaponId) || "carbine"
            );
          }
          store.pushKillFeed({
            attackerName: String(msg.attackerName),
            attackerTeam: msg.attackerTeam as TeamId,
            victimName: String(msg.targetName),
            victimTeam: msg.targetTeam as TeamId,
            weaponId: (msg.weaponId as DamageWeaponId) || "carbine",
            headshot: Boolean(msg.headshot),
          });
        }
        break;
      }
      case "combat_respawn": {
        const targetId = String(msg.targetId);
        if (targetId === store.localId) {
          worldRuntime.pendingRespawnRequest = true;
        } else {
          const ent = worldRuntime.entities.get(targetId);
          if (ent) {
            ent.hp = 100;
            ent.alive = true;
          }
        }
        break;
      }
      case "match_ended": {
        if (msg.scores) {
          store.setScores(msg.scores as { alpha: number; omega: number });
        }
        if (msg.room) {
          store.setRoomState(msg.room as NetworkRoomState);
        }
        store.endMatch((msg.winner as TeamId | "draw") || "draw");
        break;
      }
    }
  }
}

export const networkManager = new NetworkManager();
