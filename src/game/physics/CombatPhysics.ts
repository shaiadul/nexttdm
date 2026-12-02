import type { World, Ray, RigidBody, Collider } from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import type { TeamId, Vec3Tuple } from "../types";
import { worldRuntime } from "../state/useGameStore";

export interface ColliderUserData {
  kind?: "world" | "combatant" | "pickup";
  id?: string;
  team?: TeamId;
  isBot?: boolean;
  name?: string;
}

export interface CombatRayResult {
  hitPoint: Vec3Tuple;
  normal: Vec3Tuple;
  distance: number;
  targetKind: "world" | "combatant";
  targetId?: string;
  targetTeam?: TeamId;
  targetIsBot?: boolean;
  targetName?: string;
  headshot: boolean;
}

const _dir = new THREE.Vector3();

/**
 * Casts a combat hitscan ray using Rapier's query pipeline.
 * Filters out sensor colliders, dead entities, and optionally friendly combatants.
 */
export function castCombatRay(
  world: World,
  RayCtor: typeof Ray,
  origin: Vec3Tuple,
  direction: Vec3Tuple,
  maxDistance: number,
  shooterId: string,
  shooterTeam: TeamId,
  excludeBody?: RigidBody
): CombatRayResult | null {
  _dir.set(direction[0], direction[1], direction[2]).normalize();

  const ray = new RayCtor(
    { x: origin[0], y: origin[1], z: origin[2] },
    { x: _dir.x, y: _dir.y, z: _dir.z }
  );

  const filterPredicate = (collider: Collider) => {
    if (collider.isSensor()) return false;
    const parent = collider.parent();
    const ud = parent?.userData as ColliderUserData | undefined;
    if (!ud) return true;
    if (ud.kind === "pickup") return false;
    if (ud.kind === "combatant") {
      if (ud.id === shooterId) return false;
      if (ud.team === shooterTeam) return false;
      const live = ud.id ? worldRuntime.entities.get(ud.id) : undefined;
      if (live && !live.alive) return false;
    }
    return true;
  };

  const hit = world.castRayAndGetNormal(
    ray,
    maxDistance,
    true,
    undefined,
    undefined,
    undefined,
    excludeBody,
    filterPredicate
  );

  if (!hit) return null;

  const pt = ray.pointAt(hit.timeOfImpact);
  const parent = hit.collider.parent();
  const ud = parent?.userData as ColliderUserData | undefined;

  if (ud?.kind === "combatant" && ud.id) {
    const live = worldRuntime.entities.get(ud.id);
    const feetY = live ? live.position[1] : 0;
    // Head hitbox starts at 1.32m above entity's feet level (total height ~1.8m)
    const headshot = pt.y - feetY >= 1.32;

    return {
      hitPoint: [pt.x, pt.y, pt.z],
      normal: [hit.normal.x, hit.normal.y, hit.normal.z],
      distance: hit.timeOfImpact,
      targetKind: "combatant",
      targetId: ud.id,
      targetTeam: ud.team,
      targetIsBot: ud.isBot,
      targetName: ud.name,
      headshot,
    };
  }

  return {
    hitPoint: [pt.x, pt.y, pt.z],
    normal: [hit.normal.x, hit.normal.y, hit.normal.z],
    distance: hit.timeOfImpact,
    targetKind: "world",
    headshot: false,
  };
}

/**
 * Checks unobstructed world line-of-sight between two 3D points using Rapier.
 * Ignores combatants and sensors so AI vision only respects solid world geometry.
 */
export function hasWorldLineOfSight(
  world: World,
  RayCtor: typeof Ray,
  from: Vec3Tuple,
  to: Vec3Tuple
): boolean {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.05) return true;

  const ray = new RayCtor(
    { x: from[0], y: from[1], z: from[2] },
    { x: dx / dist, y: dy / dist, z: dz / dist }
  );

  const hit = world.castRay(
    ray,
    dist - 0.15,
    true,
    undefined,
    undefined,
    undefined,
    undefined,
    (collider) => {
      if (collider.isSensor()) return false;
      const ud = collider.parent()?.userData as ColliderUserData | undefined;
      return ud?.kind !== "combatant" && ud?.kind !== "pickup";
    }
  );

  return hit === null;
}

/**
 * Downward Rapier raycast to sample floor/ramp height at (x, z).
 */
export function sampleFloorHeight(
  world: World,
  RayCtor: typeof Ray,
  x: number,
  currentY: number,
  z: number
): number {
  const ray = new RayCtor(
    { x, y: currentY + 1.6, z },
    { x: 0, y: -1, z: 0 }
  );
  const hit = world.castRay(
    ray,
    8,
    true,
    undefined,
    undefined,
    undefined,
    undefined,
    (collider) => {
      if (collider.isSensor()) return false;
      const ud = collider.parent()?.userData as ColliderUserData | undefined;
      return ud?.kind !== "combatant" && ud?.kind !== "pickup";
    }
  );
  if (!hit) return 0;
  return currentY + 1.6 - hit.timeOfImpact;
}
