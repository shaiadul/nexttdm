"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { WEAPONS } from "@/game/config/weapons";
import { worldRuntime } from "@/game/state/useGameStore";
import type { TeamId, WeaponId } from "@/game/types";

interface CombatantModelProps {
  entityId: string;
  team: TeamId;
  initialWeaponId: WeaponId;
  isEnemy: boolean;
}

export function CombatantModel({
  entityId,
  team,
  initialWeaponId,
  isEnemy,
}: CombatantModelProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Mesh>(null);
  const muzzleMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const accentMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hpBarGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);

  const primary = team === "alpha" ? "#38bdf8" : "#fb7185";
  const armor = team === "alpha" ? "#1e3a5f" : "#4c1d2e";
  const trim = team === "alpha" ? "#0f172a" : "#1f121b";
  const defaultWeapon = WEAPONS[initialWeaponId];

  useFrame(({ clock }) => {
    const live = worldRuntime.entities.get(entityId);
    if (!rootRef.current) return;

    if (!live || !live.alive) {
      rootRef.current.visible = false;
      return;
    }

    rootRef.current.visible = true;
    const speed = Math.hypot(live.velocity[0], live.velocity[2]);
    const stride =
      speed > 0.35 ? Math.sin(clock.elapsedTime * 11) * 0.48 : 0;

    if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;

    const w = WEAPONS[live.weaponId] || defaultWeapon;
    if (muzzleRef.current) {
      muzzleRef.current.visible = live.firing;
    }
    if (muzzleMatRef.current) {
      muzzleMatRef.current.color.set(w.tracerColor);
    }
    if (accentMatRef.current) {
      accentMatRef.current.color.set(w.tracerColor);
      accentMatRef.current.emissive.set(w.tracerColor);
    }

    if (hpBarGroupRef.current) {
      hpBarGroupRef.current.lookAt(camera.position);
    }

    if (hpFillRef.current) {
      const ratio = Math.max(0.001, Math.min(1, live.hp / live.maxHp));
      hpFillRef.current.scale.x = ratio;
      hpFillRef.current.position.x = -(1 - ratio) * 0.44;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Tactical Overhead Health Bar + Team Chevron */}
      <group ref={hpBarGroupRef} position={[0, 2.22, 0]}>
        <mesh>
          <planeGeometry args={[0.96, 0.11]} />
          <meshBasicMaterial color="#050914" transparent opacity={0.88} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0.005]}>
          <planeGeometry args={[0.88, 0.06]} />
          <meshBasicMaterial color={isEnemy ? "#f43f5e" : "#38bdf8"} />
        </mesh>
      </group>

      {/* Articulated Legs + Knee Armor */}
      <group ref={leftLegRef} position={[-0.17, 0.8, 0]}>
        <mesh position={[0, -0.38, 0]} castShadow>
          <boxGeometry args={[0.2, 0.78, 0.22]} />
          <meshStandardMaterial color={trim} metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.32, -0.12]}>
          <boxGeometry args={[0.16, 0.2, 0.06]} />
          <meshStandardMaterial color={armor} metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.17, 0.8, 0]}>
        <mesh position={[0, -0.38, 0]} castShadow>
          <boxGeometry args={[0.2, 0.78, 0.22]} />
          <meshStandardMaterial color={trim} metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.32, -0.12]}>
          <boxGeometry args={[0.16, 0.2, 0.06]} />
          <meshStandardMaterial color={armor} metalness={0.7} roughness={0.35} />
        </mesh>
      </group>

      {/* Exo-Suit Torso & Chest Rig */}
      <mesh position={[0, 1.14, 0]} castShadow>
        <boxGeometry args={[0.56, 0.66, 0.34]} />
        <meshStandardMaterial color={armor} roughness={0.35} metalness={0.68} />
      </mesh>
      {/* Shoulder Pauldrons */}
      <mesh position={[-0.36, 1.32, 0]} rotation={[0, 0, 0.22]} castShadow>
        <boxGeometry args={[0.2, 0.24, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.36, 1.32, 0]} rotation={[0, 0, -0.22]} castShadow>
        <boxGeometry args={[0.2, 0.24, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Back Thruster Pack + Glowing Core */}
      <mesh position={[0, 1.2, 0.22]} castShadow>
        <boxGeometry args={[0.36, 0.42, 0.14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.22, 0.3]}>
        <boxGeometry args={[0.18, 0.14, 0.03]} />
        <meshStandardMaterial
          color={primary}
          emissive={primary}
          emissiveIntensity={2.2}
        />
      </mesh>
      {/* Front Team Core */}
      <mesh position={[0, 1.2, -0.18]}>
        <boxGeometry args={[0.24, 0.18, 0.04]} />
        <meshStandardMaterial
          color={primary}
          emissive={primary}
          emissiveIntensity={2.0}
        />
      </mesh>

      {/* Helmet + Glowing Tactical T-Visor (y = 1.4 .. 1.82) */}
      <mesh position={[0, 1.63, 0]} castShadow>
        <boxGeometry args={[0.35, 0.36, 0.38]} />
        <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.75} />
      </mesh>
      <mesh position={[0, 1.65, -0.195]}>
        <boxGeometry args={[0.28, 0.11, 0.04]} />
        <meshStandardMaterial
          color={primary}
          emissive={primary}
          emissiveIntensity={2.8}
        />
      </mesh>
      {/* Helmet Crest */}
      <mesh position={[0, 1.83, 0.02]}>
        <boxGeometry args={[0.08, 0.06, 0.32]} />
        <meshStandardMaterial
          color={primary}
          emissive={primary}
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* Weapon Held Forward (-Z) */}
      <group position={[0.3, 1.15, -0.38]}>
        <mesh castShadow>
          <boxGeometry args={[0.09, 0.12, 0.68]} />
          <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.07, -0.06]}>
          <boxGeometry args={[0.04, 0.02, 0.44]} />
          <meshStandardMaterial
            ref={accentMatRef}
            color={defaultWeapon.tracerColor}
            emissive={defaultWeapon.tracerColor}
            emissiveIntensity={2.2}
          />
        </mesh>
        <mesh ref={muzzleRef} position={[0, 0.02, -0.42]} visible={false}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshBasicMaterial ref={muzzleMatRef} color={defaultWeapon.tracerColor} />
        </mesh>
      </group>
    </group>
  );
}
