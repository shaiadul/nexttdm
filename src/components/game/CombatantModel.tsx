"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getArenaTextures } from "@/game/graphics/ProceduralTextures";
import { worldRuntime } from "@/game/state/useGameStore";
import type { TeamId, WeaponId } from "@/game/types";

interface CombatantModelProps {
  entityId: string;
  team: TeamId;
  initialWeaponId: WeaponId;
  isEnemy: boolean;
}

/**
 * Realistic tactical soldier character with contoured limbs, BDU camo textures, domed helmet & rifle.
 */
export function CombatantModel({
  entityId,
  team,
  isEnemy,
}: CombatantModelProps) {
  const textures = useMemo(() => getArenaTextures(), []);
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Group>(null);
  const hpBarGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);

  const camoTex =
    team === "alpha" ? textures.camoAlphaColor : textures.camoOmegaColor;
  const rigVest = team === "alpha" ? "#21262d" : "#564836";
  const helmetColor = team === "alpha" ? "#29333f" : "#675c47";
  const armbandColor = team === "alpha" ? "#2e548a" : "#8f2c27";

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
          <planeGeometry args={[0.92, 0.09]} />
          <meshBasicMaterial color="#111418" transparent opacity={0.82} />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0.005]}>
          <planeGeometry args={[0.86, 0.05]} />
          <meshBasicMaterial color={isEnemy ? "#dc2626" : "#3b82f6"} />
        </mesh>
      </group>

      {/* Articulated Cylindrical Legs + Knee Pads + Boots */}
      <group ref={leftLegRef} position={[-0.15, 0.84, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.088, 0.68, 10]} />
          <meshStandardMaterial map={camoTex} roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.32, -0.095]}>
          <boxGeometry args={[0.12, 0.14, 0.04]} />
          <meshStandardMaterial color="#1c1c1b" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.74, -0.035]} castShadow>
          <boxGeometry args={[0.18, 0.16, 0.28]} />
          <meshStandardMaterial color="#1f1c19" roughness={0.88} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.15, 0.84, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.088, 0.68, 10]} />
          <meshStandardMaterial map={camoTex} roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.32, -0.095]}>
          <boxGeometry args={[0.12, 0.14, 0.04]} />
          <meshStandardMaterial color="#1c1c1b" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.74, -0.035]} castShadow>
          <boxGeometry args={[0.18, 0.16, 0.28]} />
          <meshStandardMaterial color="#1f1c19" roughness={0.88} />
        </mesh>
      </group>

      {/* Contoured Torso & Tactical Plate Carrier */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.21, 0.62, 12]} />
        <meshStandardMaterial map={camoTex} roughness={0.92} />
      </mesh>
      <mesh position={[0, 1.17, 0]} castShadow>
        <boxGeometry args={[0.48, 0.46, 0.31]} />
        <meshStandardMaterial color={rigVest} roughness={0.86} />
      </mesh>
      {/* Mag Pouches */}
      {[-0.12, 0, 0.12].map((px, i) => (
        <mesh key={i} position={[px, 1.05, -0.175]}>
          <boxGeometry args={[0.09, 0.15, 0.05]} />
          <meshStandardMaterial color={rigVest} roughness={0.84} />
        </mesh>
      ))}
      {/* Tactical Pack */}
      <mesh position={[0, 1.18, 0.2]} castShadow>
        <boxGeometry args={[0.32, 0.4, 0.14]} />
        <meshStandardMaterial color={rigVest} roughness={0.88} />
      </mesh>

      {/* Cylindrical Arms + Team Patch */}
      <group position={[-0.3, 1.24, -0.04]} rotation={[0.32, 0, 0.12]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.072, 0.062, 0.48, 10]} />
          <meshStandardMaterial map={camoTex} roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[0.076, 0.076, 0.08, 10]} />
          <meshStandardMaterial color={armbandColor} roughness={0.85} />
        </mesh>
      </group>
      <group position={[0.29, 1.24, -0.12]} rotation={[0.85, 0, -0.1]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.072, 0.062, 0.48, 10]} />
          <meshStandardMaterial map={camoTex} roughness={0.92} />
        </mesh>
      </group>

      {/* Head & Rounded FAST Ballistic Helmet + Goggles */}
      <mesh position={[0, 1.56, 0]} castShadow>
        <sphereGeometry args={[0.14, 12, 10]} />
        <meshStandardMaterial color="#bfa084" roughness={0.78} />
      </mesh>
      {/* Domed Helmet Shell */}
      <mesh position={[0, 1.63, 0.01]} castShadow>
        <sphereGeometry args={[0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshStandardMaterial color={helmetColor} roughness={0.68} metalness={0.18} />
      </mesh>
      {/* NVG Shroud Mount */}
      <mesh position={[0, 1.71, -0.17]}>
        <boxGeometry args={[0.06, 0.07, 0.035]} />
        <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* Ballistic Goggles */}
      <mesh position={[0, 1.61, -0.13]}>
        <boxGeometry args={[0.23, 0.07, 0.06]} />
        <meshStandardMaterial color="#101318" metalness={0.85} roughness={0.18} />
      </mesh>

      {/* Held Tactical Rifle */}
      <group position={[0.27, 1.14, -0.4]}>
        <mesh castShadow>
          <boxGeometry args={[0.055, 0.085, 0.56]} />
          <meshStandardMaterial
            map={textures.gunMetalColor}
            normalMap={textures.gunMetalNormal}
            color="#a3aab3"
            metalness={0.78}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0.01, -0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.017, 0.36, 10]} />
          <meshStandardMaterial color="#14161a" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.07, -0.05]}>
          <boxGeometry args={[0.034, 0.11, 0.058]} />
          <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.5} />
        </mesh>
        <group ref={muzzleRef} position={[0, 0.01, -0.6]} visible={false}>
          <mesh>
            <octahedronGeometry args={[0.085, 0]} />
            <meshBasicMaterial color="#ffbd4a" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
