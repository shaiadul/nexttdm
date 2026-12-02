"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import * as THREE from "three";
import {
  YukaAIManager,
  type BotCombatCallbacks,
} from "@/game/ai/YukaManager";
import { soundEngine } from "@/game/audio/SoundEngine";
import { networkManager } from "@/game/net/NetworkManager";
import { useGameStore, worldRuntime } from "@/game/state/useGameStore";
import type { ScoreboardEntry, TeamId, WeaponId } from "@/game/types";
import { ArenaScene } from "./ArenaScene";
import { CombatantModel } from "./CombatantModel";
import { EffectsManager } from "./EffectsManager";
import { GrenadeManager } from "./GrenadeManager";
import {
  LocalPlayerController,
  type LocalHitBotPayload,
} from "./LocalPlayerController";
import { RemotePlayers } from "./RemotePlayers";

interface RenderBotMeta {
  id: string;
  name: string;
  team: TeamId;
  weaponId: WeaponId;
}

const BOT_CALLSIGNS: Record<TeamId, string[]> = {
  alpha: ["Aegis", "Specter", "Valkyrie", "Cobalt", "Apex"],
  omega: ["Reaper", "Viper", "Kodiak", "Crimson", "Phantom"],
};
const BOT_WEAPONS: WeaponId[] = ["carbine", "smg", "shotgun", "railgun"];

function buildBotRoster(alphaCount: number, omegaCount: number): RenderBotMeta[] {
  const list: RenderBotMeta[] = [];
  const addTeam = (team: TeamId, count: number) => {
    const names = BOT_CALLSIGNS[team];
    for (let i = 0; i < count; i++) {
      list.push({
        id: `bot-${team}-${i + 1}`,
        name: `${names[i % names.length]}-${i + 1}`,
        team,
        weaponId: BOT_WEAPONS[i % BOT_WEAPONS.length],
      });
    }
  };
  addTeam("alpha", alphaCount);
  addTeam("omega", omegaCount);
  return list;
}

function BotUnit({
  bot,
  localTeam,
}: {
  bot: RenderBotMeta;
  localTeam: TeamId;
}) {
  const rbRef = useRef<RapierRigidBody>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const live = worldRuntime.entities.get(bot.id);
    if (!live || !rbRef.current || !groupRef.current) return;

    const colliderY = live.alive ? live.position[1] : -40;
    rbRef.current.setNextKinematicTranslation({
      x: live.position[0],
      y: colliderY,
      z: live.position[2],
    });

    groupRef.current.position.set(
      live.position[0],
      live.position[1],
      live.position[2]
    );
    groupRef.current.rotation.y = live.yaw;
  });

  return (
    <>
      <RigidBody
        ref={rbRef}
        type="kinematicPosition"
        position={[0, 1.5, 0]}
        userData={{
          kind: "combatant",
          id: bot.id,
          team: bot.team,
          isBot: true,
          name: bot.name,
        }}
      >
        <CapsuleCollider args={[0.52, 0.38]} position={[0, 0.9, 0]} />
      </RigidBody>
      <group ref={groupRef}>
        <CombatantModel
          entityId={bot.id}
          team={bot.team}
          initialWeaponId={bot.weaponId}
          isEnemy={bot.team !== localTeam}
        />
      </group>
    </>
  );
}

export function GameWorld() {
  const { world, rapier } = useRapier();
  const yukaManager = useMemo(() => new YukaAIManager(), []);

  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const localId = useGameStore((s) => s.localId);
  const localTeam = useGameStore((s) => s.localTeam);
  const botTeamSize = useGameStore((s) => s.botTeamSize);
  const botDifficulty = useGameStore((s) => s.botDifficulty);
  const roomState = useGameStore((s) => s.roomState);

  const [netBots, setNetBots] = useState<RenderBotMeta[]>([]);
  const localStatsRef = useRef({ kills: 0, deaths: 0 });
  const lastBotNetSyncRef = useRef(0);
  const lastScoreboardSyncRef = useRef(0);
  const lastClockTickRef = useRef(0);

  const isHostBackfill =
    mode === "multiplayer" &&
    roomState?.hostId === localId &&
    Boolean(roomState?.botBackfill);

  const isBotAuthority = mode === "bots" || isHostBackfill;

  // Compute bot counts deterministically so render list needs no setState inside effects
  const botCounts = useMemo(() => {
    if (phase !== "playing") return { alpha: 0, omega: 0 };
    if (mode === "bots") {
      return {
        alpha: localTeam === "alpha" ? Math.max(0, botTeamSize - 1) : botTeamSize,
        omega: localTeam === "omega" ? Math.max(0, botTeamSize - 1) : botTeamSize,
      };
    }
    if (isHostBackfill && roomState) {
      const alphaHumans = roomState.players.filter(
        (p) => p.team === "alpha"
      ).length;
      const omegaHumans = roomState.players.filter(
        (p) => p.team === "omega"
      ).length;
      return {
        alpha: Math.max(0, roomState.teamSize - alphaHumans),
        omega: Math.max(0, roomState.teamSize - omegaHumans),
      };
    }
    return { alpha: 0, omega: 0 };
  }, [phase, mode, localTeam, botTeamSize, isHostBackfill, roomState]);

  const authorityBots = useMemo(
    () =>
      isBotAuthority
        ? buildBotRoster(botCounts.alpha, botCounts.omega)
        : [],
    [isBotAuthority, botCounts.alpha, botCounts.omega]
  );

  const renderBots = isBotAuthority ? authorityBots : netBots;

  const handleCombatCallbacks = useMemo<BotCombatCallbacks>(
    () => ({
      onKill: ({
        attackerId,
        attackerName,
        attackerTeam,
        attackerIsBot,
        victimId,
        victimName,
        victimTeam,
        weaponId,
        headshot,
      }) => {
        const store = useGameStore.getState();

        if (store.mode === "bots") {
          if (attackerId === store.localId) {
            localStatsRef.current.kills += 1;
            store.triggerKillBanner(victimName, headshot, weaponId);
          }
          const nextScores = {
            ...store.scores,
            [attackerTeam]: store.scores[attackerTeam] + 1,
          };
          store.setScores(nextScores);
          store.pushKillFeed({
            attackerName,
            attackerTeam,
            victimName,
            victimTeam,
            weaponId,
            headshot,
          });

          if (nextScores[attackerTeam] >= store.targetKills) {
            store.endMatch(attackerTeam);
          }
        } else if (store.mode === "multiplayer") {
          networkManager.reportBotKilled({
            attackerId,
            attackerName,
            attackerTeam,
            attackerIsBot,
            targetId: victimId,
            targetName: victimName,
            targetTeam: victimTeam,
            damage: 100,
            headshot,
            weaponId,
          });
        }
      },
      onLocalPlayerDamaged: (damage, attackerId, attackerName) => {
        const store = useGameStore.getState();
        if (!store.localAlive || store.phase !== "playing") return;

        if (store.mode === "bots") {
          const nextHp = Math.max(0, store.localHp - damage);
          store.setLocalHp(nextHp, true);
          if (nextHp <= 0) {
            localStatsRef.current.deaths += 1;
            store.setLocalAlive(false, attackerName);
            store.setRespawnCountdown(3);

            const killerBot = yukaManager.bots.get(attackerId);
            if (killerBot) killerBot.kills += 1;
            const killerTeam =
              killerBot?.team ??
              (store.localTeam === "alpha" ? "omega" : "alpha");
            const nextScores = {
              ...store.scores,
              [killerTeam]: store.scores[killerTeam] + 1,
            };
            store.setScores(nextScores);
            store.pushKillFeed({
              attackerName,
              attackerTeam: killerTeam,
              victimName: store.playerName,
              victimTeam: store.localTeam,
              weaponId: killerBot?.weaponId ?? "carbine",
              headshot: false,
            });

            if (nextScores[killerTeam] >= store.targetKills) {
              store.endMatch(killerTeam);
            }
          }
        } else if (store.mode === "multiplayer") {
          const bot = yukaManager.bots.get(attackerId);
          networkManager.reportHit({
            targetId: store.localId,
            targetIsBot: false,
            damage,
            headshot: false,
            weaponId: bot?.weaponId ?? "carbine",
            attackerIsBot: true,
            attackerId,
            attackerName,
            attackerTeam: bot?.team,
          });
        }
      },
      onBotShot: (from, _to, weaponId) => {
        const lp = worldRuntime.localPosition;
        const dist = Math.hypot(from[0] - lp[0], from[2] - lp[2]);
        if (dist < 28) {
          soundEngine.playShot(
            weaponId,
            Math.max(0.08, 0.38 * (1 - dist / 28))
          );
        }
      },
    }),
    [yukaManager]
  );

  // Initialize Yuka AI simulation entities when match starts
  useEffect(() => {
    if (phase !== "playing") {
      yukaManager.clear();
      return;
    }

    localStatsRef.current = { kills: 0, deaths: 0 };
    lastClockTickRef.current = performance.now();

    if (isBotAuthority) {
      const tier = mode === "bots" ? botDifficulty : "tactical";
      yukaManager.resetBots(botCounts.alpha, botCounts.omega, tier);
    } else {
      yukaManager.clear();
    }
  }, [
    phase,
    mode,
    isBotAuthority,
    botCounts.alpha,
    botCounts.omega,
    botDifficulty,
    yukaManager,
  ]);

  // Host receives damage applied to bots by remote multiplayer clients
  useEffect(() => {
    if (mode !== "multiplayer" || roomState?.hostId !== localId) {
      networkManager.setBotDamageHandler(null);
      return;
    }
    networkManager.setBotDamageHandler((ev) => {
      yukaManager.applyDamage(
        ev.targetId,
        ev.damage,
        ev.attackerId,
        ev.attackerName,
        ev.attackerTeam,
        false,
        ev.weaponId,
        ev.headshot,
        handleCombatCallbacks
      );
    });
    return () => networkManager.setBotDamageHandler(null);
  }, [mode, roomState?.hostId, localId, yukaManager, handleCombatCallbacks]);

  const handleLocalHitBot = useCallback(
    (payload: LocalHitBotPayload) => {
      const store = useGameStore.getState();
      return yukaManager.applyDamage(
        payload.targetId,
        payload.damage,
        store.localId,
        store.playerName,
        store.localTeam,
        false,
        payload.weaponId,
        payload.headshot,
        handleCombatCallbacks
      );
    },
    [yukaManager, handleCombatCallbacks]
  );

  const handleLocalSelfGrenadeDamage = useCallback(
    (damage: number) => {
      const store = useGameStore.getState();
      if (!store.localAlive || store.phase !== "playing") return;

      if (store.mode === "bots") {
        const nextHp = Math.max(0, store.localHp - damage);
        store.setLocalHp(nextHp, true);
        if (nextHp <= 0) {
          localStatsRef.current.deaths += 1;
          store.setLocalAlive(false, "Frag Grenade");
          store.setRespawnCountdown(3);
          store.pushKillFeed({
            attackerName: store.playerName,
            attackerTeam: store.localTeam,
            victimName: store.playerName,
            victimTeam: store.localTeam,
            weaponId: "grenade",
            headshot: false,
          });
        }
      } else if (store.mode === "multiplayer") {
        networkManager.reportHit({
          targetId: store.localId,
          targetIsBot: false,
          damage,
          headshot: false,
          weaponId: "grenade",
          attackerIsBot: true,
          attackerId: "self-frag",
          attackerName: "Frag Grenade",
          attackerTeam: store.localTeam === "alpha" ? "omega" : "alpha",
        });
      }
    },
    []
  );

  useFrame((_, rawDelta) => {
    const store = useGameStore.getState();
    if (store.phase !== "playing") return;

    const now = performance.now();

    // 1-second match clock tick in offline bot mode
    if (store.mode === "bots" && now - lastClockTickRef.current >= 1000) {
      lastClockTickRef.current = now;
      store.tickSecond();
    }

    // Step Yuka AI if we are authority (solo bot match or MP host)
    if (isBotAuthority) {
      yukaManager.update(rawDelta, world, rapier.Ray, handleCombatCallbacks);

      if (
        store.mode === "multiplayer" &&
        now - lastBotNetSyncRef.current >= 50
      ) {
        lastBotNetSyncRef.current = now;
        networkManager.sendBotSync(yukaManager.getSnapshots());
      }
    } else if (store.mode === "multiplayer") {
      // Non-host peer: check if worldRuntime has bot entities that need rendering
      const synced: RenderBotMeta[] = [];
      for (const ent of worldRuntime.entities.values()) {
        if (ent.isBot) {
          synced.push({
            id: ent.id,
            name: ent.name,
            team: ent.team,
            weaponId: ent.weaponId,
          });
        }
      }
      if (synced.length !== netBots.length) {
        setNetBots(synced);
      }
    }

    // Periodic Scoreboard Sync (~4 Hz)
    if (now - lastScoreboardSyncRef.current >= 250) {
      lastScoreboardSyncRef.current = now;
      const entries: ScoreboardEntry[] = [];

      if (store.mode === "bots") {
        entries.push({
          id: store.localId,
          name: store.playerName,
          team: store.localTeam,
          isBot: false,
          kills: localStatsRef.current.kills,
          deaths: localStatsRef.current.deaths,
          assists: 0,
          alive: store.localAlive,
          hp: store.localHp,
          weaponId: store.selectedWeapon,
        });
      } else if (store.roomState) {
        for (const p of store.roomState.players) {
          entries.push({
            id: p.id,
            name: p.name,
            team: p.team,
            isBot: false,
            kills: p.kills,
            deaths: p.deaths,
            assists: p.assists,
            alive: p.alive,
            hp: p.hp,
            weaponId: p.weaponId,
          });
        }
      }

      for (const b of yukaManager.bots.values()) {
        entries.push({
          id: b.id,
          name: b.name,
          team: b.team,
          isBot: true,
          kills: b.kills,
          deaths: b.deaths,
          assists: 0,
          alive: b.alive,
          hp: b.hp,
          weaponId: b.weaponId,
        });
      }

      entries.sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
      store.setScoreboard(entries);
    }
  });

  return (
    <>
      <ArenaScene />
      {phase === "playing" && (
        <LocalPlayerController onLocalHitBot={handleLocalHitBot} />
      )}
      {renderBots.map((bot) => (
        <BotUnit key={bot.id} bot={bot} localTeam={localTeam} />
      ))}
      <RemotePlayers />
      <GrenadeManager
        onHitBot={handleLocalHitBot}
        onSelfDamage={handleLocalSelfGrenadeDamage}
      />
      <EffectsManager />
    </>
  );
}
