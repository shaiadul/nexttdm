import { create } from "zustand";
import { WEAPONS } from "../config/weapons";
import type {
  BotDifficulty,
  DamageWeaponId,
  ExplosionEvent,
  GameMode,
  ImpactEvent,
  KillFeedItem,
  LiveEntityState,
  MatchPhase,
  NetworkRoomState,
  PendingGrenadeThrow,
  ScoreboardEntry,
  TeamId,
  TracerEvent,
  Vec3Tuple,
  WeaponId,
} from "../types";

/**
 * High-frequency mutable simulation state read/written inside R3F useFrame loops.
 * Kept outside React state so 60fps physics, Yuka AI, and tracer updates never trigger React re-renders.
 */
export const worldRuntime = {
  entities: new Map<string, LiveEntityState>(),
  tracers: [] as TracerEvent[],
  impacts: [] as ImpactEvent[],
  explosions: [] as ExplosionEvent[],
  grenadeThrowQueue: [] as PendingGrenadeThrow[],
  pickupCooldowns: new Map<string, number>(),
  localPosition: [0, 1.5, -31] as Vec3Tuple,
  localYaw: Math.PI,
  localPitch: 0,
  localSpread: 0,
  localAds: false,
  explosionShakeIntensity: 0,
  explosionShakeAt: 0,
  pendingRespawnRequest: false,
  pendingBotDamage: [] as Array<{
    targetId: string;
    damage: number;
    attackerId: string;
    attackerName: string;
    attackerTeam: TeamId;
    headshot: boolean;
    weaponId: WeaponId;
  }>,
};

export function pushExplosion(position: Vec3Tuple, radius = 8.5) {
  worldRuntime.explosions.push({
    id: Math.random().toString(36).slice(2, 10),
    position,
    radius,
    seed: Math.random() * 1000,
    createdAt: performance.now(),
  });
  if (worldRuntime.explosions.length > 12) {
    worldRuntime.explosions.shift();
  }
}

export function queueGrenadeThrow(item: PendingGrenadeThrow) {
  worldRuntime.grenadeThrowQueue.push(item);
}

export function pushTracer(tracer: Omit<TracerEvent, "id" | "createdAt">) {
  worldRuntime.tracers.push({
    ...tracer,
    id: Math.random().toString(36).slice(2, 10),
    createdAt: performance.now(),
  });
  if (worldRuntime.tracers.length > 64) {
    worldRuntime.tracers.shift();
  }
}

export function pushImpact(impact: Omit<ImpactEvent, "id" | "createdAt">) {
  worldRuntime.impacts.push({
    ...impact,
    id: Math.random().toString(36).slice(2, 10),
    createdAt: performance.now(),
  });
  if (worldRuntime.impacts.length > 64) {
    worldRuntime.impacts.shift();
  }
}

export interface HitmarkerState {
  at: number;
  headshot: boolean;
  killed: boolean;
}

interface GameStoreState {
  // Match config & lobby
  phase: MatchPhase;
  mode: GameMode;
  playerName: string;
  localId: string;
  localTeam: TeamId;
  selectedWeapon: WeaponId;
  botTeamSize: number;
  botDifficulty: BotDifficulty;
  targetKills: number;
  matchDurationSec: number;
  mouseSensitivity: number;
  soundEnabled: boolean;

  // Live match HUD
  scores: { alpha: number; omega: number };
  timeRemaining: number;
  winner: TeamId | "draw" | null;
  localHp: number;
  localAlive: boolean;
  respawnCountdown: number;
  ammo: Record<WeaponId, number>;
  reserveAmmo: Record<WeaponId, number>;
  grenades: number;
  isReloading: boolean;
  reloadProgress: number;
  hitmarker: HitmarkerState | null;
  killBanner: {
    victimName: string;
    headshot: boolean;
    weaponId: DamageWeaponId;
    at: number;
  } | null;
  damageFlashAt: number;
  lastKillerName: string | null;
  killFeed: KillFeedItem[];
  scoreboard: ScoreboardEntry[];
  pointerLocked: boolean;
  pauseOpen: boolean;
  tabScoreboardOpen: boolean;

  // Multiplayer state
  wsConnected: boolean;
  wsError: string | null;
  roomState: NetworkRoomState | null;
  transportMode: "ws" | "broadcast" | "offline";

  // Actions
  setPlayerName: (name: string) => void;
  setLocalId: (id: string) => void;
  setLocalTeam: (team: TeamId) => void;
  setSelectedWeapon: (weapon: WeaponId) => void;
  setBotConfig: (cfg: {
    botTeamSize?: number;
    botDifficulty?: BotDifficulty;
    targetKills?: number;
  }) => void;
  setMouseSensitivity: (val: number) => void;
  setSoundEnabled: (val: boolean) => void;
  setPointerLocked: (locked: boolean) => void;
  setPauseOpen: (open: boolean) => void;
  setTabScoreboardOpen: (open: boolean) => void;

  startBotMatch: () => void;
  startMultiplayerMatch: (room: NetworkRoomState) => void;
  endMatch: (winner: TeamId | "draw") => void;
  returnToLobby: () => void;

  setScores: (scores: { alpha: number; omega: number }) => void;
  setTimeRemaining: (sec: number) => void;
  tickSecond: () => void;
  setLocalHp: (hp: number, damaged?: boolean) => void;
  setLocalAlive: (alive: boolean, killerName?: string | null) => void;
  setRespawnCountdown: (sec: number) => void;
  consumeAmmo: (weapon: WeaponId) => void;
  consumeGrenade: () => boolean;
  setReloadState: (reloading: boolean, progress?: number) => void;
  finishReload: (weapon: WeaponId) => void;
  refillAllAmmo: () => void;
  triggerHitmarker: (headshot: boolean, killed: boolean) => void;
  triggerKillBanner: (victimName: string, headshot: boolean, weaponId: DamageWeaponId) => void;
  pushKillFeed: (item: Omit<KillFeedItem, "id" | "timestamp">) => void;
  setScoreboard: (entries: ScoreboardEntry[]) => void;

  setWsStatus: (
    connected: boolean,
    transportMode: "ws" | "broadcast" | "offline",
    error?: string | null
  ) => void;
  setRoomState: (room: NetworkRoomState | null) => void;
}

const initialAmmo = (): Record<WeaponId, number> => ({
  carbine: WEAPONS.carbine.magSize,
  smg: WEAPONS.smg.magSize,
  shotgun: WEAPONS.shotgun.magSize,
  railgun: WEAPONS.railgun.magSize,
});

const initialReserve = (): Record<WeaponId, number> => ({
  carbine: 150,
  smg: 180,
  shotgun: 40,
  railgun: 24,
});

export const useGameStore = create<GameStoreState>((set, get) => ({
  phase: "lobby",
  mode: "bots",
  playerName: "Vanguard-01",
  localId: "local-player",
  localTeam: "alpha",
  selectedWeapon: "carbine",
  botTeamSize: 4,
  botDifficulty: "tactical",
  targetKills: 30,
  matchDurationSec: 300,
  mouseSensitivity: 1.0,
  soundEnabled: true,

  scores: { alpha: 0, omega: 0 },
  timeRemaining: 300,
  winner: null,
  localHp: 100,
  localAlive: true,
  respawnCountdown: 0,
  ammo: initialAmmo(),
  reserveAmmo: initialReserve(),
  grenades: 2,
  isReloading: false,
  reloadProgress: 0,
  hitmarker: null,
  killBanner: null,
  damageFlashAt: 0,
  lastKillerName: null,
  killFeed: [],
  scoreboard: [],
  pointerLocked: false,
  pauseOpen: false,
  tabScoreboardOpen: false,

  wsConnected: false,
  wsError: null,
  roomState: null,
  transportMode: "offline",

  setPlayerName: (playerName) => set({ playerName }),
  setLocalId: (localId) => set({ localId }),
  setLocalTeam: (localTeam) => set({ localTeam }),
  setSelectedWeapon: (selectedWeapon) =>
    set({ selectedWeapon, isReloading: false, reloadProgress: 0 }),
  setBotConfig: (cfg) =>
    set((s) => ({
      botTeamSize: cfg.botTeamSize ?? s.botTeamSize,
      botDifficulty: cfg.botDifficulty ?? s.botDifficulty,
      targetKills: cfg.targetKills ?? s.targetKills,
    })),
  setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  setPointerLocked: (pointerLocked) => set({ pointerLocked }),
  setPauseOpen: (pauseOpen) => set({ pauseOpen }),
  setTabScoreboardOpen: (tabScoreboardOpen) => set({ tabScoreboardOpen }),

  startBotMatch: () => {
    worldRuntime.entities.clear();
    worldRuntime.tracers.length = 0;
    worldRuntime.impacts.length = 0;
    worldRuntime.explosions.length = 0;
    worldRuntime.grenadeThrowQueue.length = 0;
    worldRuntime.pickupCooldowns.clear();
    set((s) => ({
      phase: "playing",
      mode: "bots",
      scores: { alpha: 0, omega: 0 },
      timeRemaining: s.matchDurationSec,
      winner: null,
      localHp: 100,
      localAlive: true,
      respawnCountdown: 0,
      ammo: initialAmmo(),
      reserveAmmo: initialReserve(),
      grenades: 2,
      isReloading: false,
      reloadProgress: 0,
      killFeed: [],
      scoreboard: [],
      pauseOpen: false,
      lastKillerName: null,
    }));
  },

  startMultiplayerMatch: (room) => {
    worldRuntime.entities.clear();
    worldRuntime.tracers.length = 0;
    worldRuntime.impacts.length = 0;
    worldRuntime.explosions.length = 0;
    worldRuntime.grenadeThrowQueue.length = 0;
    worldRuntime.pickupCooldowns.clear();
    const myId = get().localId;
    const me = room.players.find((p) => p.id === myId);
    set({
      phase: "playing",
      mode: "multiplayer",
      roomState: room,
      localTeam: me?.team ?? get().localTeam,
      targetKills: room.targetKills,
      scores: { ...room.scores },
      timeRemaining: room.timeRemaining,
      winner: null,
      localHp: 100,
      localAlive: true,
      respawnCountdown: 0,
      ammo: initialAmmo(),
      reserveAmmo: initialReserve(),
      grenades: 2,
      isReloading: false,
      reloadProgress: 0,
      killFeed: [],
      pauseOpen: false,
      lastKillerName: null,
    });
  },

  endMatch: (winner) => {
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock();
    }
    set({ phase: "ended", winner, pauseOpen: false, pointerLocked: false });
  },

  returnToLobby: () => {
    if (typeof document !== "undefined" && document.pointerLockElement) {
      document.exitPointerLock();
    }
    worldRuntime.entities.clear();
    worldRuntime.tracers.length = 0;
    worldRuntime.impacts.length = 0;
    set({
      phase: "lobby",
      winner: null,
      pauseOpen: false,
      pointerLocked: false,
      killFeed: [],
    });
  },

  setScores: (scores) => set({ scores }),
  setTimeRemaining: (timeRemaining) => set({ timeRemaining }),
  tickSecond: () =>
    set((s) => {
      if (s.phase !== "playing" || s.mode !== "bots") return s;
      const next = Math.max(0, s.timeRemaining - 1);
      if (next <= 0) {
        const winner: TeamId | "draw" =
          s.scores.alpha > s.scores.omega
            ? "alpha"
            : s.scores.omega > s.scores.alpha
              ? "omega"
              : "draw";
        if (typeof document !== "undefined" && document.pointerLockElement) {
          document.exitPointerLock();
        }
        return { timeRemaining: 0, phase: "ended", winner, pauseOpen: false };
      }
      return { timeRemaining: next };
    }),

  setLocalHp: (localHp, damaged = false) =>
    set((s) => ({
      localHp: Math.max(0, Math.min(100, localHp)),
      damageFlashAt: damaged ? performance.now() : s.damageFlashAt,
    })),

  setLocalAlive: (localAlive, killerName = null) =>
    set((s) => ({
      localAlive,
      lastKillerName: localAlive ? null : killerName ?? s.lastKillerName,
      isReloading: false,
    })),

  setRespawnCountdown: (respawnCountdown) => set({ respawnCountdown }),

  consumeAmmo: (weapon) =>
    set((s) => ({
      ammo: { ...s.ammo, [weapon]: Math.max(0, s.ammo[weapon] - 1) },
    })),

  consumeGrenade: () => {
    const cur = get().grenades;
    if (cur <= 0) return false;
    set({ grenades: cur - 1 });
    return true;
  },

  setReloadState: (isReloading, reloadProgress = 0) =>
    set({ isReloading, reloadProgress }),

  finishReload: (weapon) =>
    set((s) => {
      const mag = WEAPONS[weapon].magSize;
      const cur = s.ammo[weapon];
      const res = s.reserveAmmo[weapon];
      const needed = Math.max(0, mag - cur);
      const take = Math.min(needed, res);
      return {
        ammo: { ...s.ammo, [weapon]: cur + take },
        reserveAmmo: { ...s.reserveAmmo, [weapon]: res - take },
        isReloading: false,
        reloadProgress: 0,
      };
    }),

  refillAllAmmo: () =>
    set({
      ammo: initialAmmo(),
      reserveAmmo: initialReserve(),
      grenades: 2,
    }),

  triggerHitmarker: (headshot, killed) =>
    set({
      hitmarker: { at: performance.now(), headshot, killed },
    }),

  triggerKillBanner: (victimName, headshot, weaponId) =>
    set({
      killBanner: { victimName, headshot, weaponId, at: performance.now() },
    }),

  pushKillFeed: (item) =>
    set((s) => ({
      killFeed: [
        {
          ...item,
          id: Math.random().toString(36).slice(2, 10),
          timestamp: Date.now(),
        },
        ...s.killFeed,
      ].slice(0, 6),
    })),

  setScoreboard: (scoreboard) => set({ scoreboard }),

  setWsStatus: (wsConnected, transportMode, wsError = null) =>
    set({ wsConnected, transportMode, wsError }),

  setRoomState: (roomState) => set({ roomState }),
}));
