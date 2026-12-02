import * as YUKA from "yuka";
import type { World, Ray } from "@dimforge/rapier3d-compat";
import {
  ARENA_BOXES,
  ARENA_HALF_SIZE,
  ARENA_PICKUPS,
  ARENA_WAYPOINTS,
  SPAWN_POINTS,
} from "../config/arena";
import { WEAPONS } from "../config/weapons";
import {
  castCombatRay,
  hasWorldLineOfSight,
  sampleFloorHeight,
} from "../physics/CombatPhysics";
import { pushImpact, pushTracer, worldRuntime } from "../state/useGameStore";
import type {
  BotDifficulty,
  BotNetSnapshot,
  DamageWeaponId,
  LiveEntityState,
  TeamId,
  Vec3Tuple,
  WeaponId,
} from "../types";

export interface BotCombatCallbacks {
  onKill: (info: {
    attackerId: string;
    attackerName: string;
    attackerTeam: TeamId;
    attackerIsBot: boolean;
    victimId: string;
    victimName: string;
    victimTeam: TeamId;
    victimIsBot: boolean;
    weaponId: DamageWeaponId;
    headshot: boolean;
  }) => void;
  onLocalPlayerDamaged: (
    damage: number,
    attackerId: string,
    attackerName: string
  ) => void;
  onBotShot?: (
    from: Vec3Tuple,
    to: Vec3Tuple,
    weaponId: WeaponId
  ) => void;
}

const BOT_CALLSIGNS: Record<TeamId, string[]> = {
  alpha: ["Aegis", "Specter", "Valkyrie", "Cobalt", "Apex"],
  omega: ["Reaper", "Viper", "Kodiak", "Crimson", "Phantom"],
};

const BOT_WEAPONS: WeaponId[] = ["carbine", "smg", "shotgun", "railgun"];

interface DifficultyTuning {
  aimSpread: number;
  reactionSec: number;
  fireIntervalScale: number;
  maxSpeed: number;
  strafeStrength: number;
}

const DIFFICULTY_MAP: Record<BotDifficulty, DifficultyTuning> = {
  recruit: {
    aimSpread: 0.095,
    reactionSec: 0.55,
    fireIntervalScale: 1.5,
    maxSpeed: 5.4,
    strafeStrength: 0.35,
  },
  tactical: {
    aimSpread: 0.048,
    reactionSec: 0.28,
    fireIntervalScale: 1.15,
    maxSpeed: 6.4,
    strafeStrength: 0.7,
  },
  veteran: {
    aimSpread: 0.022,
    reactionSec: 0.14,
    fireIntervalScale: 0.95,
    maxSpeed: 7.2,
    strafeStrength: 1.0,
  },
};

function buildTacticalGraph(): YUKA.Graph {
  const graph = new YUKA.Graph();
  graph.digraph = false;

  for (const wp of ARENA_WAYPOINTS) {
    graph.addNode(
      new YUKA.NavNode(
        wp.id,
        new YUKA.Vector3(wp.position[0], wp.position[1], wp.position[2])
      )
    );
  }

  const edgeSet = new Set<string>();
  for (const wp of ARENA_WAYPOINTS) {
    for (const neighborId of wp.neighbors) {
      const a = Math.min(wp.id, neighborId);
      const b = Math.max(wp.id, neighborId);
      const key = `${a}-${b}`;
      if (edgeSet.has(key)) continue;
      edgeSet.add(key);

      const nA = graph.getNode(a) as YUKA.NavNode | null;
      const nB = graph.getNode(b) as YUKA.NavNode | null;
      if (nA && nB) {
        const cost = nA.position.distanceTo(nB.position);
        graph.addEdge(new YUKA.NavEdge(a, b, cost));
        graph.addEdge(new YUKA.NavEdge(b, a, cost));
      }
    }
  }

  return graph;
}

function buildYukaObstacles(): YUKA.GameEntity[] {
  const obstacles: YUKA.GameEntity[] = [];
  for (const box of ARENA_BOXES) {
    if (box.isWall || box.tag === "deck") continue;
    const obs = new YUKA.GameEntity();
    obs.position.set(box.position[0], 0.9, box.position[2]);
    obs.boundingRadius = Math.max(box.size[0], box.size[2]) * 0.55 + 0.45;
    obstacles.push(obs);
  }
  return obstacles;
}

class PatrolState extends YUKA.State<TacticalBotAgent> {
  enter(bot: TacticalBotAgent) {
    bot.aiLabel = "PATROL";
    bot.followPath.active = true;
    bot.planPathToStrategicPoint();
  }
  execute(bot: TacticalBotAgent) {
    if (bot.currentTargetId) {
      bot.stateMachine.changeTo("ENGAGE");
      return;
    }
    if (bot.hp < 36) {
      bot.stateMachine.changeTo("COVER");
      return;
    }
    const cur = bot.followPath.path.current();
    if (
      !cur ||
      (bot.followPath.path.finished() &&
        Math.hypot(bot.position.x - cur.x, bot.position.z - cur.z) < 2.6)
    ) {
      bot.planPathToStrategicPoint();
    }
  }
  exit() {}
}

class EngageState extends YUKA.State<TacticalBotAgent> {
  enter(bot: TacticalBotAgent) {
    bot.aiLabel = "ENGAGE";
    bot.followPath.active = false;
    bot.strafeSign = Math.random() < 0.5 ? 1 : -1;
    bot.strafeSwitchTimer = 0.9 + Math.random() * 1.1;
  }
  execute(bot: TacticalBotAgent) {
    if (bot.hp < 32 && Math.random() < 0.08) {
      bot.stateMachine.changeTo("COVER");
      return;
    }
    if (!bot.currentTargetId) {
      if (bot.lastKnownTargetPos) {
        bot.stateMachine.changeTo("HUNT");
      } else {
        bot.stateMachine.changeTo("PATROL");
      }
    }
  }
  exit() {}
}

class HuntState extends YUKA.State<TacticalBotAgent> {
  enter(bot: TacticalBotAgent) {
    bot.aiLabel = "HUNT";
    bot.followPath.active = true;
    bot.huntTimer = 4.5;
    if (bot.lastKnownTargetPos) {
      bot.planPathToPoint(bot.lastKnownTargetPos);
    }
  }
  execute(bot: TacticalBotAgent) {
    if (bot.currentTargetId) {
      bot.stateMachine.changeTo("ENGAGE");
      return;
    }
    if (bot.huntTimer <= 0 || bot.followPath.path.finished()) {
      bot.lastKnownTargetPos = null;
      bot.stateMachine.changeTo("PATROL");
    }
  }
  exit() {}
}

class TakeCoverState extends YUKA.State<TacticalBotAgent> {
  enter(bot: TacticalBotAgent) {
    bot.aiLabel = "COVER";
    bot.followPath.active = true;
    bot.coverTimer = 4.0;
    bot.planPathToHealthOrCover();
  }
  execute(bot: TacticalBotAgent) {
    if (bot.hp >= 65 || bot.coverTimer <= 0) {
      if (bot.currentTargetId) {
        bot.stateMachine.changeTo("ENGAGE");
      } else {
        bot.stateMachine.changeTo("PATROL");
      }
    }
  }
  exit() {}
}

export class TacticalBotAgent extends YUKA.Vehicle {
  id: string;
  team: TeamId;
  weaponId: WeaponId;
  hp = 100;
  maxHp = 100;
  alive = true;
  kills = 0;
  deaths = 0;
  respawnAt = 0;
  yaw = 0;
  aiLabel = "PATROL";

  followPath: YUKA.FollowPathBehavior;
  obstacleAvoidance: YUKA.ObstacleAvoidanceBehavior;
  separation: YUKA.SeparationBehavior;
  stateMachine: YUKA.StateMachine<TacticalBotAgent>;

  patrolState = new PatrolState();
  engageState = new EngageState();
  huntState = new HuntState();
  coverState = new TakeCoverState();

  currentTargetId: string | null = null;
  lastKnownTargetPos: Vec3Tuple | null = null;
  targetAcquiredAt = 0;
  lastFireAt = 0;
  lastDamagedAt = 0;
  strafeSign = 1;
  strafeSwitchTimer = 1.0;
  huntTimer = 0;
  coverTimer = 0;
  replanTimer = 0;
  groundY = 0;

  private graph: YUKA.Graph;
  private tuning: DifficultyTuning;

  constructor(
    id: string,
    name: string,
    team: TeamId,
    weaponId: WeaponId,
    graph: YUKA.Graph,
    obstacles: YUKA.GameEntity[],
    difficulty: BotDifficulty
  ) {
    super();
    this.id = id;
    this.name = name;
    this.team = team;
    this.weaponId = weaponId;
    this.graph = graph;
    this.tuning = DIFFICULTY_MAP[difficulty];

    this.maxSpeed = this.tuning.maxSpeed;
    this.maxForce = 18;
    this.mass = 1;
    this.boundingRadius = 0.65;
    this.updateNeighborhood = true;
    this.neighborhoodRadius = 4.2;
    this.updateOrientation = false; // We orient toward enemy or velocity manually

    this.followPath = new YUKA.FollowPathBehavior(new YUKA.Path(), 1.6);
    this.followPath.weight = 1.4;
    this.obstacleAvoidance = new YUKA.ObstacleAvoidanceBehavior(obstacles);
    this.obstacleAvoidance.dBoxMinLength = 3.2;
    this.obstacleAvoidance.weight = 2.6;
    this.separation = new YUKA.SeparationBehavior();
    this.separation.weight = 1.3;

    this.steering.add(this.followPath);
    this.steering.add(this.obstacleAvoidance);
    this.steering.add(this.separation);

    this.stateMachine = new YUKA.StateMachine(this);
    this.stateMachine.add("PATROL", this.patrolState);
    this.stateMachine.add("ENGAGE", this.engageState);
    this.stateMachine.add("HUNT", this.huntState);
    this.stateMachine.add("COVER", this.coverState);

    this.spawnAtTeamBase();
    this.stateMachine.changeTo("PATROL");
  }

  spawnAtTeamBase() {
    const teamSpawns = SPAWN_POINTS.filter((s) => s.team === this.team);
    const chosen = teamSpawns[Math.floor(Math.random() * teamSpawns.length)];
    const jitterX = (Math.random() - 0.5) * 2.2;
    const jitterZ = (Math.random() - 0.5) * 2.2;

    this.position.set(chosen.position[0] + jitterX, 0.9, chosen.position[2] + jitterZ);
    this.velocity.set(0, 0, 0);
    this.yaw = chosen.yaw;
    this.groundY = 0;
    this.hp = this.maxHp;
    this.alive = true;
    this.currentTargetId = null;
    this.lastKnownTargetPos = null;
    this.planPathToStrategicPoint();
  }

  private findClosestNodeId(pos: Vec3Tuple): number {
    let bestId = 0;
    let bestDist = Infinity;
    for (const wp of ARENA_WAYPOINTS) {
      const dx = wp.position[0] - pos[0];
      const dz = wp.position[2] - pos[2];
      const d = dx * dx + dz * dz;
      if (d < bestDist) {
        bestDist = d;
        bestId = wp.id;
      }
    }
    return bestId;
  }

  planPathToPoint(target: Vec3Tuple) {
    const startId = this.findClosestNodeId([
      this.position.x,
      this.position.y,
      this.position.z,
    ]);
    const endId = this.findClosestNodeId(target);
    this.buildAStarPath(startId, endId);
  }

  planPathToStrategicPoint() {
    const startId = this.findClosestNodeId([
      this.position.x,
      this.position.y,
      this.position.z,
    ]);

    // Mix of center bridge, mid-lanes, and pushing enemy side
    const candidates = ARENA_WAYPOINTS.filter((wp) => {
      if (wp.kind === "vantage" || wp.kind === "lane" || wp.kind === "cover") {
        return true;
      }
      if (this.team === "alpha" && wp.kind === "omega-base") return true;
      if (this.team === "omega" && wp.kind === "alpha-base") return true;
      return false;
    });

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.buildAStarPath(startId, chosen ? chosen.id : 23);
  }

  planPathToHealthOrCover() {
    const startId = this.findClosestNodeId([
      this.position.x,
      this.position.y,
      this.position.z,
    ]);
    const healNodes = ARENA_WAYPOINTS.filter(
      (wp) => wp.kind === "pickup" || wp.kind === "cover"
    );
    let best = healNodes[0];
    let bestDist = Infinity;
    for (const wp of healNodes) {
      const d = Math.hypot(
        wp.position[0] - this.position.x,
        wp.position[2] - this.position.z
      );
      if (d < bestDist) {
        bestDist = d;
        best = wp;
      }
    }
    this.buildAStarPath(startId, best ? best.id : 13);
  }

  private buildAStarPath(startId: number, endId: number) {
    const path = new YUKA.Path();
    path.loop = false;

    if (startId === endId) {
      const node = this.graph.getNode(endId) as YUKA.NavNode | null;
      if (node) path.add(node.position.clone());
      this.followPath.path = path;
      return;
    }

    const astar = new YUKA.AStar(this.graph, startId, endId);
    astar.search();

    if (astar.found) {
      const ids = astar.getPath();
      for (const nid of ids) {
        const node = this.graph.getNode(nid) as YUKA.NavNode | null;
        if (node) {
          path.add(node.position.clone());
        }
      }
    } else {
      const fallback = this.graph.getNode(endId) as YUKA.NavNode | null;
      if (fallback) path.add(fallback.position.clone());
    }

    this.followPath.path = path;
  }

  stepCombatAI(
    delta: number,
    nowMs: number,
    rapierWorld: World,
    RayCtor: typeof Ray,
    callbacks: BotCombatCallbacks
  ) {
    if (!this.alive) return;

    this.huntTimer = Math.max(0, this.huntTimer - delta);
    this.coverTimer = Math.max(0, this.coverTimer - delta);
    this.replanTimer -= delta;

    // 1. Scan enemy entities using Rapier LOS raycast
    const eyeOrigin: Vec3Tuple = [
      this.position.x,
      this.groundY + 1.52,
      this.position.z,
    ];
    let bestTarget: LiveEntityState | null = null;
    let bestScore = -Infinity;

    for (const entity of worldRuntime.entities.values()) {
      if (!entity.alive || entity.team === this.team || entity.id === this.id) {
        continue;
      }
      const targetAim: Vec3Tuple = [
        entity.position[0],
        entity.position[1] + 1.25,
        entity.position[2],
      ];
      const dx = targetAim[0] - eyeOrigin[0];
      const dy = targetAim[1] - eyeOrigin[1];
      const dz = targetAim[2] - eyeOrigin[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist > WEAPONS[this.weaponId].range * 0.95) continue;

      if (hasWorldLineOfSight(rapierWorld, RayCtor, eyeOrigin, targetAim)) {
        const score = 100 - dist + (100 - entity.hp) * 0.35;
        if (score > bestScore) {
          bestScore = score;
          bestTarget = entity;
        }
      }
    }

    if (bestTarget) {
      if (this.currentTargetId !== bestTarget.id) {
        this.targetAcquiredAt = nowMs;
      }
      this.currentTargetId = bestTarget.id;
      this.lastKnownTargetPos = [...bestTarget.position];
    } else {
      this.currentTargetId = null;
    }

    // 2. Run Yuka StateMachine
    this.stateMachine.update();

    // 3. Apply tactical strafe / ideal engagement spacing in EngageState
    if (bestTarget && this.aiLabel === "ENGAGE") {
      this.strafeSwitchTimer -= delta;
      if (this.strafeSwitchTimer <= 0) {
        this.strafeSign *= -1;
        this.strafeSwitchTimer = 0.8 + Math.random() * 1.1;
      }

      const tx = bestTarget.position[0] - this.position.x;
      const tz = bestTarget.position[2] - this.position.z;
      const dist = Math.hypot(tx, tz) || 1;
      const nx = tx / dist;
      const nz = tz / dist;

      // Face the target smoothly (note: mesh faces -Z when yaw=0, or +Z? Let's standardize!)
      // Standardize: forward vector at yaw=0 is (0, 0, -1) => (-sin(yaw), 0, -cos(yaw))
      const desiredYaw = Math.atan2(-nx, -nz);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, delta * 10);

      // Desired engagement distance by weapon
      const idealDist =
        this.weaponId === "shotgun"
          ? 7.5
          : this.weaponId === "smg"
            ? 12
            : this.weaponId === "railgun"
              ? 24
              : 16;

      const radialSpeed =
        dist > idealDist + 3 ? 3.5 : dist < idealDist - 2.5 ? -3.0 : 0;
      const strafeSpeed = 4.2 * this.tuning.strafeStrength * this.strafeSign;

      // Lateral vector (-nz, nx)
      this.velocity.x = nx * radialSpeed + -nz * strafeSpeed;
      this.velocity.z = nz * radialSpeed + nx * strafeSpeed;

      // Fire weapon if reaction window elapsed
      const weapon = WEAPONS[this.weaponId];
      const interval = weapon.fireRateMs * this.tuning.fireIntervalScale;
      const reactionReady =
        nowMs - this.targetAcquiredAt >= this.tuning.reactionSec * 1000;

      if (reactionReady && nowMs - this.lastFireAt >= interval) {
        this.lastFireAt = nowMs;
        this.fireAtTarget(bestTarget, eyeOrigin, rapierWorld, RayCtor, callbacks);
      }
    } else {
      // Face movement direction when navigating
      const speedSq =
        this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z;
      if (speedSq > 0.25) {
        const moveYaw = Math.atan2(-this.velocity.x, -this.velocity.z);
        let diff = moveYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, delta * 7);
      }
    }

    // 4. Clamp inside arena & resolve solid box collisions so Yuka bots never penetrate cover
    this.resolveArenaCollisions();

    // 5. Sample floor/ramp height via Rapier so bots climb ramps smoothly
    const sampledY = sampleFloorHeight(
      rapierWorld,
      RayCtor,
      this.position.x,
      this.groundY,
      this.position.z
    );
    this.groundY += (sampledY - this.groundY) * Math.min(1, delta * 14);
    this.position.y = this.groundY + 0.9;

    // 6. Heal pads pickup check for bots
    for (const pickup of ARENA_PICKUPS) {
      if (pickup.type !== "health") continue;
      const readyAt = worldRuntime.pickupCooldowns.get(pickup.id) ?? 0;
      if (nowMs < readyAt || this.hp >= this.maxHp) continue;
      const d = Math.hypot(
        this.position.x - pickup.position[0],
        this.position.z - pickup.position[2]
      );
      if (d < 1.8) {
        this.hp = Math.min(this.maxHp, this.hp + pickup.amount);
        worldRuntime.pickupCooldowns.set(pickup.id, nowMs + 10000);
      }
    }
  }

  private fireAtTarget(
    target: LiveEntityState,
    eyeOrigin: Vec3Tuple,
    rapierWorld: World,
    RayCtor: typeof Ray,
    callbacks: BotCombatCallbacks
  ) {
    const weapon = WEAPONS[this.weaponId];
    const targetCenter: Vec3Tuple = [
      target.position[0],
      target.position[1] + 1.18,
      target.position[2],
    ];
    const dx = targetCenter[0] - eyeOrigin[0];
    const dy = targetCenter[1] - eyeOrigin[1];
    const dz = targetCenter[2] - eyeOrigin[2];
    const dist = Math.hypot(dx, dy, dz) || 1;
    const baseDir: Vec3Tuple = [dx / dist, dy / dist, dz / dist];

    for (let p = 0; p < weapon.pellets; p++) {
      const spread = weapon.spread + this.tuning.aimSpread;
      const dir: Vec3Tuple = [
        baseDir[0] + (Math.random() - 0.5) * spread * 2,
        baseDir[1] + (Math.random() - 0.5) * spread * 1.4,
        baseDir[2] + (Math.random() - 0.5) * spread * 2,
      ];

      const hit = castCombatRay(
        rapierWorld,
        RayCtor,
        eyeOrigin,
        dir,
        weapon.range,
        this.id,
        this.team
      );

      const endPoint: Vec3Tuple = hit
        ? hit.hitPoint
        : [
            eyeOrigin[0] + dir[0] * weapon.range,
            eyeOrigin[1] + dir[1] * weapon.range,
            eyeOrigin[2] + dir[2] * weapon.range,
          ];

      pushTracer({
        from: [
          eyeOrigin[0] + Math.sin(-this.yaw) * 0.45,
          eyeOrigin[1] - 0.12,
          eyeOrigin[2] - Math.cos(this.yaw) * 0.45,
        ],
        to: endPoint,
        color: weapon.tracerColor,
        width: weapon.tracerWidth,
      });

      callbacks.onBotShot?.(eyeOrigin, endPoint, this.weaponId);

      if (hit) {
        pushImpact({
          position: hit.hitPoint,
          normal: hit.normal,
          color: hit.targetKind === "combatant" ? "#ef4444" : "#94a3b8",
          isHit: hit.targetKind === "combatant",
          headshot: hit.headshot,
        });

        if (hit.targetKind === "combatant" && hit.targetId) {
          const dmg = Math.round(
            weapon.damage * (hit.headshot ? weapon.headshotMultiplier : 1)
          );
          if (hit.targetId === worldRuntime.entities.get(hit.targetId)?.id) {
            const victim = worldRuntime.entities.get(hit.targetId);
            if (victim && victim.alive) {
              if (!victim.isBot && victim.id === hit.targetId) {
                // Local or remote human hit
                callbacks.onLocalPlayerDamaged(dmg, this.id, this.name);
              }
            }
          }
          // If hit target is another Yuka bot, apply directly via manager
          if (hit.targetIsBot) {
            worldRuntime.pendingBotDamage.push({
              targetId: hit.targetId,
              damage: dmg,
              attackerId: this.id,
              attackerName: this.name,
              attackerTeam: this.team,
              headshot: hit.headshot,
              weaponId: this.weaponId,
            });
          }
        }
      }
    }
  }

  private resolveArenaCollisions() {
    const r = 0.65;
    const limit = ARENA_HALF_SIZE - 0.8;
    if (this.position.x < -limit) {
      this.position.x = -limit;
      this.velocity.x = Math.max(0, this.velocity.x);
    } else if (this.position.x > limit) {
      this.position.x = limit;
      this.velocity.x = Math.min(0, this.velocity.x);
    }
    if (this.position.z < -limit) {
      this.position.z = -limit;
      this.velocity.z = Math.max(0, this.velocity.z);
    } else if (this.position.z > limit) {
      this.position.z = limit;
      this.velocity.z = Math.min(0, this.velocity.z);
    }

    for (const box of ARENA_BOXES) {
      if (box.isWall || box.tag === "deck") continue;
      // Skip elevated deck rails if bot is under the deck
      if (box.position[1] - box.size[1] / 2 > this.groundY + 1.6) continue;

      const minX = box.position[0] - box.size[0] / 2 - r;
      const maxX = box.position[0] + box.size[0] / 2 + r;
      const minZ = box.position[2] - box.size[2] / 2 - r;
      const maxZ = box.position[2] + box.size[2] / 2 + r;

      if (
        this.position.x > minX &&
        this.position.x < maxX &&
        this.position.z > minZ &&
        this.position.z < maxZ
      ) {
        const dLeft = Math.abs(this.position.x - minX);
        const dRight = Math.abs(maxX - this.position.x);
        const dTop = Math.abs(this.position.z - minZ);
        const dBottom = Math.abs(maxZ - this.position.z);
        const minPen = Math.min(dLeft, dRight, dTop, dBottom);

        if (minPen === dLeft) {
          this.position.x = minX;
          this.velocity.x = Math.min(0, this.velocity.x);
        } else if (minPen === dRight) {
          this.position.x = maxX;
          this.velocity.x = Math.max(0, this.velocity.x);
        } else if (minPen === dTop) {
          this.position.z = minZ;
          this.velocity.z = Math.min(0, this.velocity.z);
        } else {
          this.position.z = maxZ;
          this.velocity.z = Math.max(0, this.velocity.z);
        }
      }
    }
  }
}

export class YukaAIManager {
  entityManager = new YUKA.EntityManager();
  graph: YUKA.Graph;
  obstacles: YUKA.GameEntity[];
  bots = new Map<string, TacticalBotAgent>();

  constructor() {
    this.graph = buildTacticalGraph();
    this.obstacles = buildYukaObstacles();
  }

  resetBots(
    alphaCount: number,
    omegaCount: number,
    difficulty: BotDifficulty
  ) {
    this.clear();

    const spawnTeam = (team: TeamId, count: number) => {
      const names = BOT_CALLSIGNS[team];
      for (let i = 0; i < count; i++) {
        const id = `bot-${team}-${i + 1}`;
        const name = `${names[i % names.length]}-${i + 1}`;
        const weapon = BOT_WEAPONS[i % BOT_WEAPONS.length];
        const agent = new TacticalBotAgent(
          id,
          name,
          team,
          weapon,
          this.graph,
          this.obstacles,
          difficulty
        );
        this.entityManager.add(agent);
        this.bots.set(id, agent);

        worldRuntime.entities.set(id, {
          id,
          name,
          team,
          isBot: true,
          position: [agent.position.x, agent.groundY, agent.position.z],
          yaw: agent.yaw,
          pitch: 0,
          velocity: [0, 0, 0],
          hp: agent.hp,
          maxHp: agent.maxHp,
          alive: true,
          weaponId: agent.weaponId,
          crouched: false,
          firing: false,
          lastFireAt: 0,
          lastDamagedAt: 0,
          aiState: agent.aiLabel,
        });
      }
    };

    spawnTeam("alpha", alphaCount);
    spawnTeam("omega", omegaCount);
  }

  clear() {
    for (const id of this.bots.keys()) {
      worldRuntime.entities.delete(id);
    }
    this.entityManager.clear();
    this.bots.clear();
  }

  applyDamage(
    targetId: string,
    damage: number,
    attackerId: string,
    attackerName: string,
    attackerTeam: TeamId,
    attackerIsBot: boolean,
    weaponId: DamageWeaponId,
    headshot: boolean,
    callbacks: BotCombatCallbacks
  ): { killed: boolean; hpLeft: number } {
    const bot = this.bots.get(targetId);
    if (!bot || !bot.alive) return { killed: false, hpLeft: 0 };

    bot.hp = Math.max(0, bot.hp - damage);
    bot.lastDamagedAt = performance.now();

    // React to incoming fire by looking toward attacker if not engaged
    const attacker = worldRuntime.entities.get(attackerId);
    if (attacker && !bot.currentTargetId) {
      bot.lastKnownTargetPos = [...attacker.position];
      bot.stateMachine.changeTo("HUNT");
    }

    if (bot.hp <= 0) {
      bot.alive = false;
      bot.deaths += 1;
      bot.respawnAt = performance.now() + 3000;

      const attackerBot = this.bots.get(attackerId);
      if (attackerBot) attackerBot.kills += 1;

      const live = worldRuntime.entities.get(bot.id);
      if (live) {
        live.hp = 0;
        live.alive = false;
      }

      callbacks.onKill({
        attackerId,
        attackerName,
        attackerTeam,
        attackerIsBot,
        victimId: bot.id,
        victimName: bot.name,
        victimTeam: bot.team,
        victimIsBot: true,
        weaponId,
        headshot,
      });
      return { killed: true, hpLeft: 0 };
    }

    const live = worldRuntime.entities.get(bot.id);
    if (live) live.hp = bot.hp;

    return { killed: false, hpLeft: bot.hp };
  }

  update(
    delta: number,
    rapierWorld: World,
    RayCtor: typeof Ray,
    callbacks: BotCombatCallbacks
  ) {
    const clampedDelta = Math.min(delta, 0.05);
    const nowMs = performance.now();

    // Process pending bot-on-bot damage queued during this frame
    while (worldRuntime.pendingBotDamage.length > 0) {
      const dmgEvent = worldRuntime.pendingBotDamage.shift();
      if (!dmgEvent) break;
      const attacker = worldRuntime.entities.get(dmgEvent.attackerId);
      this.applyDamage(
        dmgEvent.targetId,
        dmgEvent.damage,
        dmgEvent.attackerId,
        dmgEvent.attackerName,
        dmgEvent.attackerTeam,
        attacker?.isBot ?? true,
        dmgEvent.weaponId,
        dmgEvent.headshot,
        callbacks
      );
    }

    // Step Yuka steering & entity manager
    this.entityManager.update(clampedDelta);

    for (const bot of this.bots.values()) {
      if (!bot.alive) {
        if (nowMs >= bot.respawnAt) {
          bot.spawnAtTeamBase();
        }
      } else {
        bot.stepCombatAI(clampedDelta, nowMs, rapierWorld, RayCtor, callbacks);
      }

      // Sync into worldRuntime for rendering, hit detection, minimap & net sync
      const live = worldRuntime.entities.get(bot.id);
      if (live) {
        live.position[0] = bot.position.x;
        live.position[1] = bot.groundY;
        live.position[2] = bot.position.z;
        live.yaw = bot.yaw;
        live.velocity[0] = bot.velocity.x;
        live.velocity[1] = bot.velocity.y;
        live.velocity[2] = bot.velocity.z;
        live.hp = bot.hp;
        live.alive = bot.alive;
        live.firing = nowMs - bot.lastFireAt < 110;
        live.lastFireAt = bot.lastFireAt;
        live.aiState = bot.aiLabel;
      }
    }
  }

  getSnapshots(): BotNetSnapshot[] {
    const list: BotNetSnapshot[] = [];
    for (const bot of this.bots.values()) {
      list.push({
        id: bot.id,
        name: bot.name,
        team: bot.team,
        position: [bot.position.x, bot.groundY, bot.position.z],
        yaw: bot.yaw,
        hp: bot.hp,
        alive: bot.alive,
        weaponId: bot.weaponId,
        firing: performance.now() - bot.lastFireAt < 110,
        kills: bot.kills,
        deaths: bot.deaths,
        aiState: bot.aiLabel,
      });
    }
    return list;
  }
}
