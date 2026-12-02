"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { WEAPONS } from "@/game/config/weapons";
import { useGameStore, worldRuntime } from "@/game/state/useGameStore";

/**
 * First-person multi-part sci-fi weapon viewmodel with smooth ADS, walk bob, recoil, and reload.
 */
export function WeaponViewmodel({
  recoilKickRef,
  moveSpeedRef,
}: {
  recoilKickRef: React.MutableRefObject<number>;
  moveSpeedRef: React.MutableRefObject<number>;
}) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const rigRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Group>(null);
  const adsBlendRef = useRef(0);

  const selectedWeapon = useGameStore((s) => s.selectedWeapon);
  const isReloading = useGameStore((s) => s.isReloading);
  const reloadProgress = useGameStore((s) => s.reloadProgress);
  const localAlive = useGameStore((s) => s.localAlive);
  const weapon = WEAPONS[selectedWeapon];

  useFrame(({ clock }, rawDelta) => {
    if (!rootRef.current || !rigRef.current) return;
    rootRef.current.visible = localAlive;
    if (!localAlive) return;

    const delta = Math.min(rawDelta, 0.05);
    rootRef.current.position.copy(camera.position);
    rootRef.current.quaternion.copy(camera.quaternion);

    const targetAds = worldRuntime.localAds && !isReloading ? 1 : 0;
    adsBlendRef.current +=
      (targetAds - adsBlendRef.current) * Math.min(1, delta * 14);
    const ads = adsBlendRef.current;

    const speed = moveSpeedRef.current;
    const t = clock.elapsedTime;
    const bobScale = (1 - ads * 0.78) * Math.min(1, speed / 7);
    const bobX = Math.cos(t * 9.5) * 0.008 * bobScale;
    const bobY = Math.abs(Math.sin(t * 9.5)) * 0.01 * bobScale;

    const kick = recoilKickRef.current;
    const reloadDip = isReloading ? Math.sin(reloadProgress * Math.PI) * 0.18 : 0;
    const reloadTilt = isReloading ? Math.sin(reloadProgress * Math.PI) * 0.65 : 0;

    // Interpolate from hipfire (0.24, -0.21, -0.46) to centered ADS optic (0, -0.155, -0.36)
    const x = THREE.MathUtils.lerp(0.24, 0, ads) + bobX;
    const y = THREE.MathUtils.lerp(-0.21, -0.152, ads) - bobY - reloadDip;
    const z = THREE.MathUtils.lerp(-0.46, -0.34, ads) + kick * 0.34;

    rigRef.current.position.set(x, y, z);
    rigRef.current.rotation.set(
      kick * 0.55 - reloadTilt,
      THREE.MathUtils.lerp(-0.035, 0, ads),
      reloadTilt * 0.4
    );

    if (muzzleRef.current) {
      muzzleRef.current.visible = kick > 0.035;
      muzzleRef.current.rotation.z = t * 25;
      muzzleRef.current.scale.setScalar(0.85 + kick * 6.5);
    }
  });

  const bodyLen =
    selectedWeapon === "railgun"
      ? 0.64
      : selectedWeapon === "shotgun"
        ? 0.54
        : selectedWeapon === "smg"
          ? 0.36
          : 0.48;

  return (
    <group ref={rootRef}>
      <group ref={rigRef}>
        {/* Main Upper Receiver */}
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.068, 0.078, bodyLen]} />
          <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.28} />
        </mesh>

        {/* Lower Grip & Angled Foregrip */}
        <mesh position={[0, -0.055, 0.12]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.044, 0.095, 0.055]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.042, -0.04]}>
          <boxGeometry args={[0.042, 0.055, 0.11]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* Handguard & Side Rails */}
        <mesh position={[0, 0.014, -bodyLen * 0.42]}>
          <boxGeometry args={[0.054, 0.056, bodyLen * 0.52]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Heavy Barrel & Muzzle Brake */}
        <mesh
          position={[0, 0.014, -bodyLen * 0.72]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.016, 0.02, bodyLen * 0.35, 10]} />
          <meshStandardMaterial color="#090d16" metalness={0.92} roughness={0.2} />
        </mesh>

        {/* Glowing Energy Coils / Accent Strip */}
        <mesh position={[0, 0.051, -0.06]}>
          <boxGeometry args={[0.024, 0.01, bodyLen * 0.65]} />
          <meshStandardMaterial
            color={weapon.tracerColor}
            emissive={weapon.tracerColor}
            emissiveIntensity={2.6}
          />
        </mesh>
        <mesh position={[0.036, 0.014, -0.08]}>
          <boxGeometry args={[0.006, 0.018, bodyLen * 0.45]} />
          <meshStandardMaterial
            color={weapon.tracerColor}
            emissive={weapon.tracerColor}
            emissiveIntensity={2.0}
          />
        </mesh>

        {/* Holographic Sight Housing + Glowing Reticle Dot */}
        <group position={[0, 0.072, 0.04]}>
          <mesh position={[-0.02, 0, 0]}>
            <boxGeometry args={[0.008, 0.038, 0.055]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0.02, 0, 0]}>
            <boxGeometry args={[0.008, 0.038, 0.055]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.019, 0]}>
            <boxGeometry args={[0.048, 0.007, 0.055]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Sight Glass */}
          <mesh position={[0, 0.002, 0]}>
            <planeGeometry args={[0.032, 0.026]} />
            <meshBasicMaterial
              color={weapon.tracerColor}
              transparent
              opacity={0.14}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Glowing Holo Dot */}
          <mesh position={[0, 0.002, -0.005]}>
            <sphereGeometry args={[0.0028, 6, 6]} />
            <meshBasicMaterial color={weapon.tracerColor} />
          </mesh>
        </group>

        {/* Star Muzzle Flash */}
        <group
          ref={muzzleRef}
          position={[0, 0.014, -bodyLen * 0.92]}
          visible={false}
        >
          <mesh>
            <octahedronGeometry args={[0.045, 0]} />
            <meshBasicMaterial color={weapon.tracerColor} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.14, 0.022, 0.022]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.14, 0.022, 0.022]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
