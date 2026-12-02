"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BallCollider,
  RigidBody,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import { soundEngine } from "@/game/audio/SoundEngine";
import { networkManager } from "@/game/net/NetworkManager";
import { hasWorldLineOfSight } from "@/game/physics/CombatPhysics";
import {
  pushExplosion,
  useGameStore,
  worldRuntime,
} from "@/game/state/useGameStore";
import type { DamageWeaponId, TeamId, Vec3Tuple } from "@/game/types";

export interface ActiveGrenade {
  id: string;
  throwerId: string;
  throwerName: string;
  throwerTeam: TeamId;
  origin: Vec3Tuple;
  velocity: Vec3Tuple;
  isLocal: boolean;
  thrownAt: number;
}

export interface GrenadeHitBotPayload {
  targetId: string;
  damage: number;
  headshot: boolean;
  weaponId: DamageWeaponId;
}

function GrenadeUnit({
  grenade,
  onDetonate,
}: {
  grenade: ActiveGrenade;
  onDetonate: (g: ActiveGrenade, pos: Vec3Tuple) => void;
}) {
  const rbRef = useRef<RapierRigidBody>(null);
  const ledRef = useRef<THREE.MeshBasicMaterial>(null);
  const detonatedRef = useRef(false);

  useFrame(({ clock }) => {
    if (detonatedRef.current || !rbRef.current) return;

    if (ledRef.current) {
      const blink = Math.sin(clock.elapsedTime * 22) > 0;
      ledRef.current.color.set(blink ? "#ef4444" : "#450a0a");
    }

    if (performance.now() - grenade.thrownAt >= 2100) {
      detonatedRef.current = true;
      const t = rbRef.current.translation();
      onDetonate(grenade, [t.x, t.y, t.z]);
    }
  });

  return (
    <RigidBody
      ref={rbRef}
      type="dynamic"
      position={grenade.origin}
      linearVelocity={grenade.velocity}
      angularVelocity={[8, 5, -6]}
      restitution={0.42}
      friction={0.7}
      linearDamping={0.2}
      angularDamping={0.25}
      colliders={false}
      userData={{ kind: "pickup" }}
    >
      <BallCollider args={[0.14]} />
      <group>
        {/* M67 Olive Frag Body */}
        <mesh castShadow>
          <sphereGeometry args={[0.13, 12, 10]} />
          <meshStandardMaterial color="#4b5842" roughness={0.65} metalness={0.35} />
        </mesh>
        {/* Fuse Collar & Lever Spoon */}
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.06, 8]} />
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0.05, 0.08, 0]} rotation={[0, 0, -0.35]}>
          <boxGeometry args={[0.025, 0.14, 0.04]} />
          <meshStandardMaterial color="#18181b" metalness={0.85} roughness={0.3} />
        </mesh>
        {/* Blinking Fuse Indicator */}
        <mesh position={[0, 0.17, 0]}>
          <sphereGeometry args={[0.032, 6, 6]} />
          <meshBasicMaterial ref={ledRef} color="#ef4444" />
        </mesh>
      </group>
    </RigidBody>
  );
}

import type * as THREE from "three";

export function GrenadeManager({
  onHitBot,
  onSelfDamage,
}: {
  onHitBot: (payload: GrenadeHitBotPayload) => {
    killed: boolean;
    hpLeft: number;
  };
  onSelfDamage: (damage: number) => void;
}) {
  const { world, rapier } = useRapier();
  const [grenades, setGrenades] = useState<ActiveGrenade[]>([]);

  useFrame(() => {
    if (worldRuntime.grenadeThrowQueue.length === 0) return;
    const spawned: ActiveGrenade[] = [];
    while (worldRuntime.grenadeThrowQueue.length > 0) {
      const next = worldRuntime.grenadeThrowQueue.shift();
      if (next) {
        spawned.push({
          ...next,
          thrownAt: performance.now(),
        });
      }
    }
    if (spawned.length > 0) {
      setGrenades((prev) => [...prev, ...spawned]);
    }
  });

  const handleDetonate = (g: ActiveGrenade, pos: Vec3Tuple) => {
    setGrenades((prev) => prev.filter((item) => item.id !== g.id));
    pushExplosion(pos, 8.5);

    const lp = worldRuntime.localPosition;
    const distToLocal = Math.hypot(
      pos[0] - lp[0],
      pos[1] - lp[1],
      pos[2] - lp[2]
    );
    const vol = Math.max(0.15, 1 - distToLocal / 42);
    soundEngine.playExplosion(vol);

    if (distToLocal < 24) {
      const trauma = Math.pow(Math.max(0, 1 - distToLocal / 24), 1.4);
      worldRuntime.explosionShakeIntensity = Math.max(
        worldRuntime.explosionShakeIntensity,
        trauma
      );
      worldRuntime.explosionShakeAt = performance.now();
    }

    if (!g.isLocal) return;

    const store = useGameStore.getState();
    if (store.phase !== "playing") return;

    const blastRadius = 8.5;
    let anyHit = false;
    let anyKill = false;

    for (const ent of worldRuntime.entities.values()) {
      if (!ent.alive) continue;
      if (ent.team === g.throwerTeam && ent.id !== store.localId) continue;

      const targetCenter: Vec3Tuple = [
        ent.position[0],
        ent.position[1] + 1.0,
        ent.position[2],
      ];
      const dx = targetCenter[0] - pos[0];
      const dy = targetCenter[1] - pos[1];
      const dz = targetCenter[2] - pos[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist > blastRadius) continue;

      const clearLos = hasWorldLineOfSight(
        world,
        rapier.Ray,
        [pos[0], pos[1] + 0.25, pos[2]],
        targetCenter
      );
      if (!clearLos && dist > 2.2) continue;

      const falloff = Math.max(0, 1 - dist / blastRadius);
      const rawDmg = Math.round(25 + 95 * falloff);
      const dmg = clearLos ? rawDmg : Math.round(rawDmg * 0.45);
      if (dmg <= 0) continue;

      if (ent.id === store.localId) {
        onSelfDamage(Math.min(55, dmg));
        continue;
      }

      anyHit = true;

      if (ent.isBot) {
        const isHost =
          store.mode === "bots" || store.roomState?.hostId === store.localId;
        if (isHost) {
          const res = onHitBot({
            targetId: ent.id,
            damage: dmg,
            headshot: false,
            weaponId: "grenade",
          });
          if (res.killed) anyKill = true;
        } else {
          networkManager.reportHit({
            targetId: ent.id,
            targetIsBot: true,
            damage: dmg,
            headshot: false,
            weaponId: "grenade",
          });
        }
      } else if (store.mode === "multiplayer") {
        networkManager.reportHit({
          targetId: ent.id,
          targetIsBot: false,
          damage: dmg,
          headshot: false,
          weaponId: "grenade",
        });
      }
    }

    if (anyHit) {
      store.triggerHitmarker(false, anyKill);
      soundEngine.playHitmarker(false);
      if (anyKill) soundEngine.playKillConfirm();
    }
  };

  return (
    <group>
      {grenades.map((g) => (
        <GrenadeUnit key={g.id} grenade={g} onDetonate={handleDetonate} />
      ))}
    </group>
  );
}
