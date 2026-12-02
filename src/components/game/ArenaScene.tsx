"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Stars } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import {
  ARENA_BOXES,
  ARENA_PICKUPS,
  ARENA_RAMPS,
} from "@/game/config/arena";
import { getArenaTextures } from "@/game/graphics/ProceduralTextures";
import { worldRuntime } from "@/game/state/useGameStore";

function CentralFusionReactor() {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y = t * 0.9;
      outerRingRef.current.rotation.x = Math.sin(t * 0.6) * 0.25;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y = -t * 1.4;
      innerRingRef.current.rotation.z = Math.cos(t * 0.8) * 0.3;
    }
    if (coreRef.current) {
      coreRef.current.position.y = 6.2 + Math.sin(t * 2.2) * 0.22;
      coreRef.current.rotation.y = t * 1.6;
    }
  });

  return (
    <group>
      {/* Translucent plasma column rising from center bridge */}
      <mesh position={[0, 12, 0]}>
        <cylinderGeometry args={[0.28, 0.55, 19, 16, 1, true]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={coreRef} position={[0, 6.2, 0]}>
        <octahedronGeometry args={[0.75, 0]} />
        <meshStandardMaterial
          color="#7dd3fc"
          emissive="#38bdf8"
          emissiveIntensity={2.8}
          metalness={0.5}
          roughness={0.15}
        />
      </mesh>
      <mesh ref={outerRingRef} position={[0, 6.2, 0]}>
        <torusGeometry args={[1.45, 0.06, 12, 48]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={2.2}
        />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 6.2, 0]}>
        <torusGeometry args={[1.08, 0.045, 12, 36]} />
        <meshStandardMaterial
          color="#a78bfa"
          emissive="#8b5cf6"
          emissiveIntensity={2.2}
        />
      </mesh>
    </group>
  );
}

function TeamBasePortal({
  z,
  color,
}: {
  z: number;
  color: string;
}) {
  return (
    <group position={[0, 0, z]}>
      {/* Base illuminated arch pylons (cosmetic outside play lane) */}
      <mesh position={[-14, 4.2, 0]} castShadow>
        <boxGeometry args={[1.4, 8.4, 1.4]} />
        <meshStandardMaterial color="#182235" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[14, 4.2, 0]} castShadow>
        <boxGeometry args={[1.4, 8.4, 1.4]} />
        <meshStandardMaterial color="#182235" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 8.2, 0]}>
        <boxGeometry args={[29.4, 0.9, 1.4]} />
        <meshStandardMaterial color="#182235" metalness={0.75} roughness={0.25} />
      </mesh>
      {/* Glowing Neon Arch Strip */}
      <mesh position={[0, 7.72, 0]}>
        <boxGeometry args={[26.5, 0.16, 1.48]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2.6}
        />
      </mesh>
      {/* Holographic Floor Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[5.5, 6.1, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.45} />
      </mesh>
    </group>
  );
}

function PickupPad({
  id,
  type,
  position,
}: {
  id: string;
  type: "health" | "ammo";
  position: [number, number, number];
}) {
  const orbRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const color = type === "health" ? "#10b981" : "#f59e0b";

  useFrame(({ clock }) => {
    const readyAt = worldRuntime.pickupCooldowns.get(id) ?? 0;
    const available = performance.now() >= readyAt;
    if (orbRef.current) {
      orbRef.current.visible = available;
      if (available) {
        orbRef.current.rotation.y = clock.elapsedTime * 2.1;
        orbRef.current.rotation.x = Math.sin(clock.elapsedTime * 1.4) * 0.25;
        orbRef.current.position.y =
          position[1] + 0.45 + Math.sin(clock.elapsedTime * 3.2) * 0.14;
      }
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = clock.elapsedTime * 1.2;
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = available
        ? 0.75
        : 0.18;
    }
  });

  return (
    <group>
      <mesh
        position={[position[0], position[1] - 0.52, position[2]]}
        receiveShadow
      >
        <cylinderGeometry args={[0.9, 1.05, 0.12, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh
        ref={ringRef}
        position={[position[0], position[1] - 0.44, position[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.52, 0.78, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} />
      </mesh>
      <mesh ref={orbRef} position={[position[0], position[1] + 0.45, position[2]]}>
        {type === "health" ? (
          <octahedronGeometry args={[0.34, 0]} />
        ) : (
          <boxGeometry args={[0.46, 0.34, 0.46]} />
        )}
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2.2}
          roughness={0.15}
          metalness={0.65}
        />
      </mesh>
    </group>
  );
}

export function ArenaScene() {
  const textures = useMemo(() => getArenaTextures(), []);

  return (
    <group>
      {/* Atmosphere & Procedural Local IBL Environment (No External HDR Fetch) */}
      <color attach="background" args={["#050914"]} />
      <fog attach="fog" args={["#050914", 42, 115]} />
      <Stars
        radius={85}
        depth={40}
        count={1600}
        factor={3.2}
        saturation={0.4}
        fade
        speed={0.4}
      />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#7dd3fc"
          scale={[30, 8, 1]}
          position={[0, 18, -32]}
          rotation={[Math.PI / 4, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#fda4af"
          scale={[30, 8, 1]}
          position={[0, 18, 32]}
          rotation={[-Math.PI / 4, Math.PI, 0]}
        />
        <Lightformer
          form="ring"
          intensity={2.2}
          color="#e0f2fe"
          scale={18}
          position={[0, 26, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Main Arena Lighting */}
      <hemisphereLight args={["#bae6fd", "#0b1120", 0.55]} />
      <directionalLight
        position={[26, 42, 20]}
        intensity={2.1}
        color="#f8fafc"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-camera-left={-46}
        shadow-camera-right={46}
        shadow-camera-top={46}
        shadow-camera-bottom={-46}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-24, 22, -22]}
        intensity={0.75}
        color="#38bdf8"
      />

      {/* Base & Center Accent Lights */}
      <pointLight position={[0, 6.5, -31]} intensity={55} distance={34} color="#0ea5e9" />
      <pointLight position={[0, 6.5, 31]} intensity={55} distance={34} color="#f43f5e" />
      <pointLight position={[0, 7.5, 0]} intensity={48} distance={28} color="#38bdf8" />

      {/* Ground Floor Collider & Textured Deck */}
      <RigidBody type="fixed" userData={{ kind: "world" }}>
        <CuboidCollider args={[42, 0.5, 42]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[84, 84]} />
          <meshStandardMaterial
            map={textures.floorColor}
            bumpMap={textures.floorBump}
            bumpScale={0.04}
            roughness={0.55}
            metalness={0.45}
          />
        </mesh>
      </RigidBody>

      {/* Team Zone Floor Markings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -31]}>
        <planeGeometry args={[28, 7]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.16} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 31]}>
        <planeGeometry args={[28, 7]} />
        <meshBasicMaterial color="#f43f5e" transparent opacity={0.16} />
      </mesh>
      {/* Center Midline Strip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[74, 0.4]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.35} />
      </mesh>

      {/* Cosmetic Overhead Arena Gantry & Base Portals */}
      <TeamBasePortal z={-35.5} color="#38bdf8" />
      <TeamBasePortal z={35.5} color="#fb7185" />
      <CentralFusionReactor />

      {[-20, 0, 20].map((zPos) => (
        <group key={`gantry-${zPos}`} position={[0, 12.5, zPos]}>
          <mesh>
            <boxGeometry args={[76, 0.7, 0.9]} />
            <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.4, 0]}>
            <boxGeometry args={[62, 0.12, 0.25]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      ))}

      {/* Arena Walls, Cover Crates, and Center Bridge Deck */}
      {ARENA_BOXES.map((box) => {
        const useCrate =
          box.isCover &&
          Math.max(box.size[0], box.size[2]) <= 4.5 &&
          box.size[1] <= 2.4;

        return (
          <RigidBody
            key={box.id}
            type="fixed"
            position={box.position}
            colliders="cuboid"
            userData={{ kind: "world" }}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={box.size} />
              <meshStandardMaterial
                map={useCrate ? textures.crateColor : textures.panelColor}
                bumpMap={useCrate ? undefined : textures.panelBump}
                bumpScale={0.035}
                color={box.isWall ? "#8ca3c7" : "#cbd5e1"}
                roughness={0.42}
                metalness={0.58}
              />
            </mesh>

            {/* Top Cap / Rim Trim */}
            <mesh position={[0, box.size[1] * 0.5 - 0.07, 0]}>
              <boxGeometry
                args={[box.size[0] + 0.06, 0.14, box.size[2] + 0.06]}
              />
              <meshStandardMaterial
                color="#0f172a"
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>

            {/* Hazard Base Trim on Monoliths / Deck */}
            {(box.tag === "deck" || box.id.startsWith("monolith")) && (
              <mesh position={[0, -box.size[1] * 0.5 + 0.16, 0]}>
                <boxGeometry
                  args={[box.size[0] + 0.05, 0.28, box.size[2] + 0.05]}
                />
                <meshStandardMaterial
                  map={textures.hazardColor}
                  roughness={0.5}
                  metalness={0.3}
                />
              </mesh>
            )}

            {/* Neon Accent Strip */}
            {box.emissive && (
              <mesh position={[0, box.size[1] * 0.4, 0]}>
                <boxGeometry
                  args={[box.size[0] + 0.08, 0.14, box.size[2] + 0.08]}
                />
                <meshStandardMaterial
                  color={box.emissive}
                  emissive={box.emissive}
                  emissiveIntensity={2.5}
                />
              </mesh>
            )}
          </RigidBody>
        );
      })}

      {/* Ramps up to Central Deck */}
      {ARENA_RAMPS.map((ramp) => (
        <RigidBody
          key={ramp.id}
          type="fixed"
          position={ramp.position}
          rotation={ramp.rotation}
          colliders="cuboid"
          userData={{ kind: "world" }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={ramp.size} />
            <meshStandardMaterial
              map={textures.panelColor}
              color="#94a3b8"
              roughness={0.45}
              metalness={0.55}
            />
          </mesh>
          <mesh position={[0, ramp.size[1] * 0.5 + 0.01, 0]}>
            <boxGeometry args={[ramp.size[0] * 0.92, 0.04, 0.35]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={1.8}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* Pickups */}
      {ARENA_PICKUPS.map((p) => (
        <PickupPad key={p.id} id={p.id} type={p.type} position={p.position} />
      ))}
    </group>
  );
}
