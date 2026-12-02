"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { worldRuntime } from "@/game/state/useGameStore";
import type { TeamId, WeaponId } from "@/game/types";

interface CombatantModelProps {
  entityId: string;
  team: TeamId;
  initialWeaponId: WeaponId;
  isEnemy: boolean;
}

/**
 * Realistic modern tactical operator character model (FAST helmet, ballistic goggles, plate carrier, BDU, rifle).
 */
export function CombatantModel({
  entityId,
  team,
  isEnemy,
}: CombatantModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Group>(null);
  const hpBarGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);

  // Authentic military squad uniforms: Navy/Slate Urban (Alpha) vs Desert/Coyote PMC (Omega)
  const bduShirt = team === "alpha" ? "#2f435a" : "#746850";
  const bduPants = team === "alpha" ? "#374151" : "#5c5340";
  const rigVest = team === "alpha" ? "#1f252d" : "#5c4c38";
  const helmetColor = team === "alpha" ? "#283546" : "#6c614b";
  const armbandColor = team === "alpha" ? "#2563eb" : "#b91c1c";

  useFrame((state) => {
    const camera = state.camera;
    const live = worldRuntime.entities.get(entityId);
    if (!rootRef.current) return;

    if (!live || !live.alive) {
      rootRef.current.visible = false;
      return;
    }

    rootRef.current.visible = true;
    const speed = Math.hypot(live.velocity[0], live.velocity[2]);
    const stride =
      speed > 0.35 ? Math.sin(state.clock.elapsedTime * 11) * 0.5 : 0;

    if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;

    if (muzzleRef.current) {
      muzzleRef.current.visible = live.firing;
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
      {/* Overhead Tactical Health Bar */}
      <group ref={hpBarGroupRef} position={[0, 2.18, 0]}>
        <mesh>
          <planeGeometry args={[0.96, 0.11]} />
          <meshBasicMaterial color="#111827" transparent opacity={0.85} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0.005]}>
          <planeGeometry args={[0.88, 0.06]} />
          <meshBasicMaterial color={isEnemy ? "#ef4444" : "#3b82f6"} />
        </mesh>
      </group>

      {/* Articulated Combat Legs & Tactical Boots */}
      <group ref={leftLegRef} position={[-0.16, 0.82, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <boxGeometry args={[0.2, 0.68, 0.22]} />
          <meshStandardMaterial color={bduPants} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.32, -0.115]}>
          <boxGeometry args={[0.14, 0.16, 0.04]} />
          <meshStandardMaterial color="#1c1917" roughness={0.8} />
        </mesh>
        {/* Boot */}
        <mesh position={[0, -0.73, -0.04]} castShadow>
          <boxGeometry args={[0.21, 0.16, 0.3]} />
          <meshStandardMaterial color="#1f1b18" roughness={0.85} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.16, 0.82, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <boxGeometry args={[0.2, 0.68, 0.22]} />
          <meshStandardMaterial color={bduPants} roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.32, -0.115]}>
          <boxGeometry args={[0.14, 0.16, 0.04]} />
          <meshStandardMaterial color="#1c1917" roughness={0.8} />
        </mesh>
        {/* Boot */}
        <mesh position={[0, -0.73, -0.04]} castShadow>
          <boxGeometry args={[0.21, 0.16, 0.3]} />
          <meshStandardMaterial color="#1f1b18" roughness={0.85} />
        </mesh>
      </group>

      {/* BDU Torso & Tactical Plate Carrier Vest */}
      <mesh position={[0, 1.14, 0]} castShadow>
        <boxGeometry args={[0.5, 0.64, 0.28]} />
        <meshStandardMaterial color={bduShirt} roughness={0.9} />
      </mesh>
      {/* Plate Carrier + Mag Pouches */}
      <mesh position={[0, 1.16, 0]} castShadow>
        <boxGeometry args={[0.53, 0.5, 0.34]} />
        <meshStandardMaterial color={rigVest} roughness={0.82} />
      </mesh>
      <mesh position={[-0.12, 1.04, -0.19]}>
        <boxGeometry args={[0.1, 0.16, 0.06]} />
        <meshStandardMaterial color={rigVest} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.04, -0.19]}>
        <boxGeometry args={[0.1, 0.16, 0.06]} />
        <meshStandardMaterial color={rigVest} roughness={0.8} />
      </mesh>
      <mesh position={[0.12, 1.04, -0.19]}>
        <boxGeometry args={[0.1, 0.16, 0.06]} />
        <meshStandardMaterial color={rigVest} roughness={0.8} />
      </mesh>
      {/* Backpack */}
      <mesh position={[0, 1.18, 0.22]} castShadow>
        <boxGeometry args={[0.34, 0.42, 0.15]} />
        <meshStandardMaterial color={rigVest} roughness={0.85} />
      </mesh>

      {/* Arms + Team Recognition Armband */}
      <mesh position={[-0.33, 1.18, -0.05]} rotation={[0.3, 0, 0.12]} castShadow>
        <boxGeometry args={[0.15, 0.48, 0.16]} />
        <meshStandardMaterial color={bduShirt} roughness={0.9} />
      </mesh>
      <mesh position={[-0.35, 1.24, -0.05]} rotation={[0.3, 0, 0.12]}>
        <boxGeometry args={[0.16, 0.09, 0.17]} />
        <meshStandardMaterial color={armbandColor} roughness={0.8} />
      </mesh>
      <mesh position={[0.32, 1.18, -0.14]} rotation={[0.85, 0, -0.1]} castShadow>
        <boxGeometry args={[0.15, 0.48, 0.16]} />
        <meshStandardMaterial color={bduShirt} roughness={0.9} />
      </mesh>

      {/* Neck & Head (Skin) + FAST Ballistic Helmet & Goggles (y = 1.44..1.84) */}
      <mesh position={[0, 1.56, 0]} castShadow>
        <boxGeometry args={[0.26, 0.28, 0.28]} />
        <meshStandardMaterial color="#c99e7d" roughness={0.75} />
      </mesh>
      {/* Helmet Shell */}
      <mesh position={[0, 1.69, 0.01]} castShadow>
        <boxGeometry args={[0.35, 0.22, 0.36]} />
        <meshStandardMaterial color={helmetColor} roughness={0.65} metalness={0.15} />
      </mesh>
      {/* NVG Shroud Mount */}
      <mesh position={[0, 1.71, -0.18]}>
        <boxGeometry args={[0.08, 0.08, 0.04]} />
        <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* Tinted Ballistic Goggles */}
      <mesh position={[0, 1.61, -0.15]}>
        <boxGeometry args={[0.27, 0.08, 0.04]} />
        <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.18} />
      </mesh>

      {/* Held Tactical Rifle */}
      <group position={[0.28, 1.14, -0.4]}>
        <mesh castShadow>
          <boxGeometry args={[0.06, 0.09, 0.56]} />
          <meshStandardMaterial color="#181b20" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.01, -0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.018, 0.36, 8]} />
          <meshStandardMaterial color="#111317" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.07, -0.05]}>
          <boxGeometry args={[0.036, 0.11, 0.06]} />
          <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.5} />
        </mesh>
        <group ref={muzzleRef} position={[0, 0.01, -0.6]} visible={false}>
          <mesh>
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color="#ffbd4a" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
