export type TeamId = "alpha" | "omega";

export type GameMode = "bots" | "multiplayer";

export type MatchPhase = "lobby" | "playing" | "ended";

export type WeaponId = "carbine" | "smg" | "shotgun" | "railgun";

export type DamageWeaponId = WeaponId | "grenade";

export type BotDifficulty = "recruit" | "tactical" | "veteran";

export type Vec3Tuple = [number, number, number];

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  shortName: string;
  slot: number;
  damage: number;
  headshotMultiplier: number;
  fireRateMs: number;
  magSize: number;
  reloadTimeMs: number;
  spread: number;
  moveSpreadBonus: number;
  pellets: number;
  range: number;
  recoilKick: number;
  automatic: boolean;
  tracerColor: string;
  tracerWidth: number;
  description: string;
}

export interface ArenaBox {
  id: string;
  position: Vec3Tuple;
  size: Vec3Tuple;
  color: string;
  accent?: string;
  emissive?: string;
  isWall?: boolean;
  isCover?: boolean;
  tag?: string;
}

export interface ArenaRamp {
  id: string;
  position: Vec3Tuple;
  size: Vec3Tuple;
  rotation: Vec3Tuple;
  color: string;
}

export interface ArenaPickup {
  id: string;
  type: "health" | "ammo";
  position: Vec3Tuple;
  amount: number;
}

export interface SpawnPoint {
  team: TeamId;
  position: Vec3Tuple;
  yaw: number;
}

export interface WaypointNode {
  id: number;
  position: Vec3Tuple;
  neighbors: number[];
  kind: "lane" | "cover" | "vantage" | "alpha-base" | "omega-base" | "pickup";
}

export interface LiveEntityState {
  id: string;
  name: string;
  team: TeamId;
  isBot: boolean;
  position: Vec3Tuple;
  yaw: number;
  pitch: number;
  velocity: Vec3Tuple;
  hp: number;
  maxHp: number;
  alive: boolean;
  weaponId: WeaponId;
  crouched: boolean;
  firing: boolean;
  lastFireAt: number;
  lastDamagedAt: number;
  aiState?: string;
}

export interface ScoreboardEntry {
  id: string;
  name: string;
  team: TeamId;
  isBot: boolean;
  kills: number;
  deaths: number;
  assists: number;
  alive: boolean;
  hp: number;
  weaponId: WeaponId;
}

export interface KillFeedItem {
  id: string;
  attackerName: string;
  attackerTeam: TeamId;
  victimName: string;
  victimTeam: TeamId;
  weaponId: DamageWeaponId;
  headshot: boolean;
  timestamp: number;
}

export interface ExplosionEvent {
  id: string;
  position: Vec3Tuple;
  radius: number;
  seed: number;
  createdAt: number;
}

export interface ShellCasingEvent {
  id: string;
  position: Vec3Tuple;
  velocity: Vec3Tuple;
  createdAt: number;
}

export interface PendingGrenadeThrow {
  id: string;
  throwerId: string;
  throwerName: string;
  throwerTeam: TeamId;
  origin: Vec3Tuple;
  velocity: Vec3Tuple;
  isLocal: boolean;
}

export interface TracerEvent {
  id: string;
  from: Vec3Tuple;
  to: Vec3Tuple;
  color: string;
  width: number;
  createdAt: number;
}

export interface ImpactEvent {
  id: string;
  position: Vec3Tuple;
  normal: Vec3Tuple;
  color: string;
  isHit: boolean;
  headshot?: boolean;
  createdAt: number;
}

export interface LobbyPlayer {
  id: string;
  name: string;
  team: TeamId;
  weaponId: WeaponId;
  kills: number;
  deaths: number;
  assists: number;
  hp: number;
  alive: boolean;
}

export interface NetworkRoomState {
  id: string;
  hostId: string;
  phase: MatchPhase;
  targetKills: number;
  durationSec: number;
  timeRemaining: number;
  teamSize: number;
  botBackfill: boolean;
  scores: { alpha: number; omega: number };
  players: LobbyPlayer[];
}

export interface BotNetSnapshot {
  id: string;
  name: string;
  team: TeamId;
  position: Vec3Tuple;
  yaw: number;
  hp: number;
  alive: boolean;
  weaponId: WeaponId;
  firing: boolean;
  kills: number;
  deaths: number;
  aiState: string;
}
