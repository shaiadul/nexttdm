"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getArenaTextures } from "@/game/graphics/ProceduralTextures";
import { useGameStore, worldRuntime } from "@/game/state/useGameStore";
import type { WeaponId } from "@/game/types";

function RealisticGunGeometry({ weaponId }: { weaponId: WeaponId }) {
  const textures = useMemo(() => getArenaTextures(), []);
  const gunMetal = "#262a30";
  const darkSteel = "#14161a";
  const polymerFde = "#625643";
  const oliveStock = "#464d3b";

  const isSniper = weaponId === "railgun";
  const isShotgun = weaponId === "shotgun";
  const isSmg = weaponId === "smg";

  const barrelLen = isSniper ? 0.56 : isShotgun ? 0.44 : isSmg ? 0.22 : 0.36;
  const receiverLen = isSniper ? 0.34 : isShotgun ? 0.3 : isSmg ? 0.24 : 0.28;

  return (
    <group>
      {/* Tactical Gloved Hands & Camo Sleeve */}
      <group position={[0.01, -0.065, 0.14]} rotation={[0.28, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.056, 0.085, 0.07]} />
          <meshStandardMaterial color="#232426" roughness={0.88} />
        </mesh>
      </group>
      <group position={[-0.025, -0.05, -0.14]} rotation={[0.15, 0.2, 0.2]}>
        <mesh>
          <boxGeometry args={[0.065, 0.058, 0.11]} />
          <meshStandardMaterial color="#232426" roughness={0.88} />
        </mesh>
        <mesh
          position={[-0.05, -0.05, 0.16]}
          rotation={[Math.PI / 2 - 0.25, 0, 0.35]}
        >
          <cylinderGeometry args={[0.038, 0.044, 0.28, 12]} />
          <meshStandardMaterial map={textures.camoAlphaColor} roughness={0.92} />
        </mesh>
      </group>

      {/* Upper & Lower Receiver with Brushed Gunmetal Normal Map */}
      <mesh position={[0, 0.01, 0]}>
        <boxGeometry args={[0.054, 0.068, receiverLen]} />
        <meshStandardMaterial
          map={isSniper ? undefined : textures.gunMetalColor}
          normalMap={textures.gunMetalNormal}
          normalScale={new THREE.Vector2(0.6, 0.6)}
          color={isSniper ? oliveStock : "#cfd4dc"}
          metalness={isSniper ? 0.35 : 0.8}
          roughness={isSniper ? 0.65 : 0.32}
        />
      </mesh>
      <mesh position={[0, -0.022, 0.02]}>
        <boxGeometry args={[0.048, 0.036, receiverLen * 0.85]} />
        <meshStandardMaterial
          map={textures.gunMetalColor}
          normalMap={textures.gunMetalNormal}
          color="#a3aab3"
          metalness={0.75}
          roughness={0.4}
        />
      </mesh>

      {/* Pistol Grip */}
      <mesh position={[0, -0.068, 0.1]} rotation={[0.32, 0, 0]}>
        <boxGeometry args={[0.038, 0.095, 0.048]} />
        <meshStandardMaterial
          color={isShotgun ? "#3d2c1e" : polymerFde}
          roughness={0.75}
        />
      </mesh>

      {/* Buttstock */}
      <mesh position={[0, -0.005, receiverLen * 0.5 + 0.12]}>
        <boxGeometry args={[0.044, 0.078, 0.22]} />
        <meshStandardMaterial
          color={isShotgun ? "#4a3322" : isSniper ? oliveStock : polymerFde}
          roughness={0.72}
        />
      </mesh>

      {/* Magazine / Underbarrel Tube */}
      {isShotgun ? (
        <mesh
          position={[0, -0.025, -receiverLen * 0.5 - barrelLen * 0.42]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.014, 0.014, barrelLen * 0.85, 12]} />
          <meshStandardMaterial color={darkSteel} metalness={0.82} roughness={0.32} />
        </mesh>
      ) : (
        <mesh
          position={[0, -0.085, -0.035]}
          rotation={[isSmg ? 0.18 : -0.14, 0, 0]}
        >
          <boxGeometry
            args={[
              0.032,
              isSniper ? 0.075 : 0.125,
              isSmg ? 0.036 : 0.056,
            ]}
          />
          <meshStandardMaterial color="#272b30" metalness={0.65} roughness={0.45} />
        </mesh>
      )}

      {/* Handguard / Tubular Shroud / Pump Forend */}
      {isShotgun || isSniper ? (
        <mesh position={[0, 0.006, -receiverLen * 0.5 - barrelLen * 0.28]}>
          <boxGeometry
            args={[0.05, 0.052, isShotgun ? 0.18 : barrelLen * 0.62]}
          />
          <meshStandardMaterial
            color={isShotgun ? "#4a3322" : oliveStock}
            metalness={isShotgun ? 0.1 : 0.4}
            roughness={isShotgun ? 0.8 : 0.55}
          />
        </mesh>
      ) : (
        <mesh
          position={[0, 0.012, -receiverLen * 0.5 - barrelLen * 0.28]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.026, 0.028, barrelLen * 0.64, 10]} />
          <meshStandardMaterial
            map={textures.gunMetalColor}
            normalMap={textures.gunMetalNormal}
            color={gunMetal}
            metalness={0.75}
            roughness={0.38}
          />
        </mesh>
      )}

      {/* Vertical Foregrip on Carbine */}
      {weaponId === "carbine" && (
        <mesh position={[0, -0.052, -0.22]}>
          <cylinderGeometry args={[0.014, 0.016, 0.075, 10]} />
          <meshStandardMaterial color={polymerFde} roughness={0.8} />
        </mesh>
      )}

      {/* Top Picatinny Rail */}
      <mesh position={[0, 0.048, -0.04]}>
        <boxGeometry args={[0.024, 0.01, receiverLen + 0.1]} />
        <meshStandardMaterial color={darkSteel} metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Brass Ejection Port & Side PEQ-15 Tactical Laser Module */}
      <mesh position={[0.028, 0.015, -0.02]}>
        <boxGeometry args={[0.004, 0.022, 0.065]} />
        <meshStandardMaterial color="#856b38" metalness={0.8} roughness={0.35} />
      </mesh>
      {!isShotgun && (
        <group position={[0.036, 0.015, -receiverLen * 0.5 - 0.09]}>
          <mesh>
            <boxGeometry args={[0.024, 0.024, 0.075]} />
            <meshStandardMaterial color={polymerFde} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, -0.039]}>
            <cylinderGeometry args={[0.006, 0.006, 0.008, 8]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
        </group>
      )}

      {/* Steel Barrel */}
      <mesh
        position={[0, 0.016, -receiverLen * 0.5 - barrelLen * 0.5]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.012, 0.014, barrelLen, 14]} />
        <meshStandardMaterial color="#181b20" metalness={0.88} roughness={0.28} />
      </mesh>

      {/* Suppressor (SMG) or Muzzle Brake (Carbine / Sniper) */}
      <mesh
        position={[
          0,
          0.016,
          -receiverLen * 0.5 - barrelLen - (isSmg ? 0.04 : 0.01),
        ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry
          args={[
            isSmg ? 0.021 : 0.016,
            isSmg ? 0.021 : 0.015,
            isSmg ? 0.14 : 0.055,
            12,
          ]}
        />
        <meshStandardMaterial color="#0f1114" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* Optics: Telescopic Scope (DMR) or Holographic Red-Dot Sight */}
      {isSniper ? (
        <group position={[0, 0.078, -0.02]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.021, 0.018, 0.26, 14]} />
            <meshStandardMaterial color="#15181c" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0, -0.13]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.021, 0.05, 14]} />
            <meshStandardMaterial color="#15181c" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Tinted Scope Lens */}
          <mesh position={[0, 0, 0.131]}>
            <circleGeometry args={[0.016, 16]} />
            <meshStandardMaterial color="#0c4a6e" metalness={0.9} roughness={0.1} />
          </mesh>
        </group>
      ) : (
        <group position={[0, 0.068, 0.01]}>
          {/* EOTech / Reflex Optic Hood */}
          <mesh position={[-0.019, 0, 0]}>
            <boxGeometry args={[0.006, 0.036, 0.058]} />
            <meshStandardMaterial color={darkSteel} metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0.019, 0, 0]}>
            <boxGeometry args={[0.006, 0.036, 0.058]} />
            <meshStandardMaterial color={darkSteel} metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.018, 0]}>
            <boxGeometry args={[0.044, 0.006, 0.058]} />
            <meshStandardMaterial color={darkSteel} metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.001, 0]}>
            <planeGeometry args={[0.032, 0.026]} />
            <meshBasicMaterial
              color="#93c5fd"
              transparent
              opacity={0.12}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 0.001, -0.004]}>
            <sphereGeometry args={[0.0022, 6, 6]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * First-person realistic firearm viewmodel with ADS, walk bob, recoil kick, and gunfire muzzle flash.
 */
export function WeaponViewmodel({
  recoilKickRef,
  moveSpeedRef,
  externalRootRef,
}: {
  recoilKickRef: React.MutableRefObject<number>;
  moveSpeedRef: React.MutableRefObject<number>;
  externalRootRef?: React.MutableRefObject<THREE.Group | null>;
}) {
  const internalRootRef = useRef<THREE.Group>(null);
  const rootRef = externalRootRef ?? internalRootRef;
  const rigRef = useRef<THREE.Group>(null);
  const muzzleRef = useRef<THREE.Group>(null);
  const adsBlendRef = useRef(0);

  const selectedWeapon = useGameStore((s) => s.selectedWeapon);
  const isReloading = useGameStore((s) => s.isReloading);
  const reloadProgress = useGameStore((s) => s.reloadProgress);
  const localAlive = useGameStore((s) => s.localAlive);

  // Prevent Three.js frustum culling from hiding close viewmodel meshes while sprinting
  useEffect(() => {
    if (!rootRef.current) return;
    rootRef.current.traverse((obj) => {
      obj.frustumCulled = false;
    });
  }, [selectedWeapon, rootRef]);

  useFrame((state, rawDelta) => {
    const camera = state.camera;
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
    const t = state.clock.elapsedTime;
    const bobScale = (1 - ads * 0.8) * Math.min(1, speed / 7.5);
    const bobX = Math.cos(t * 9.5) * 0.006 * bobScale;
    const bobY = Math.abs(Math.sin(t * 9.5)) * 0.008 * bobScale;

    const kick = recoilKickRef.current;
    const reloadDip = isReloading ? Math.sin(reloadProgress * Math.PI) * 0.18 : 0;
    const reloadTilt = isReloading ? Math.sin(reloadProgress * Math.PI) * 0.65 : 0;

    // Keep gun safely beyond near clip plane even during sprint/recoil
    const x = THREE.MathUtils.lerp(0.22, 0, ads) + bobX;
    const y = THREE.MathUtils.lerp(-0.2, -0.148, ads) - bobY - reloadDip;
    const z = THREE.MathUtils.lerp(-0.52, -0.4, ads) + kick * 0.25;

    rigRef.current.position.set(x, y, z);
    rigRef.current.rotation.set(
      kick * 0.45 - reloadTilt,
      THREE.MathUtils.lerp(-0.03, 0, ads),
      reloadTilt * 0.35
    );
    rootRef.current.updateMatrixWorld(true);

    if (muzzleRef.current) {
      muzzleRef.current.visible = kick > 0.035;
      muzzleRef.current.rotation.z = t * 32;
      muzzleRef.current.scale.setScalar(0.8 + kick * 7);
    }
  });

  const muzzleZ =
    selectedWeapon === "railgun"
      ? -0.78
      : selectedWeapon === "shotgun"
        ? -0.64
        : selectedWeapon === "smg"
          ? -0.46
          : -0.56;

  return (
    <group ref={rootRef}>
      <group ref={rigRef}>
        <RealisticGunGeometry weaponId={selectedWeapon} />

        {/* Realistic Gunpowder Muzzle Flash */}
        <group ref={muzzleRef} position={[0, 0.016, muzzleZ]} visible={false}>
          <mesh>
            <octahedronGeometry args={[0.042, 0]} />
            <meshBasicMaterial color="#ffd27d" />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.16, 0.025, 0.025]} />
            <meshBasicMaterial color="#fff3cf" />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.16, 0.025, 0.025]} />
            <meshBasicMaterial color="#ff9d2e" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
