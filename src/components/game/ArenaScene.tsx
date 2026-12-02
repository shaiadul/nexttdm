"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Sky } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import {
  ARENA_BOXES,
  ARENA_PICKUPS,
  ARENA_RAMPS,
} from "@/game/config/arena";
import { getArenaTextures } from "@/game/graphics/ProceduralTextures";
import { worldRuntime } from "@/game/state/useGameStore";

function StylizedPineTree({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 2.2, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.48, 4.4, 8]} />
        <meshStandardMaterial color="#4a3728" roughness={0.95} />
      </mesh>
      <mesh position={[0, 5.2, 0]} castShadow>
        <coneGeometry args={[2.2, 4.2, 8]} />
        <meshStandardMaterial color="#2f4f33" roughness={0.9} />
      </mesh>
      <mesh position={[0, 7.2, 0]} castShadow>
        <coneGeometry args={[1.6, 3.4, 8]} />
        <meshStandardMaterial color="#385e3c" roughness={0.9} />
      </mesh>
    </group>
  );
}

function WatchTower({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Steel Legs */}
      {[
        [-1.4, -1.4],
        [1.4, -1.4],
        [-1.4, 1.4],
        [1.4, 1.4],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 5.5, lz]} castShadow>
          <boxGeometry args={[0.32, 11, 0.32]} />
          <meshStandardMaterial color="#3b424c" metalness={0.6} roughness={0.5} />
        </mesh>
      ))}
      {/* Observation Cabin */}
      <mesh position={[0, 11.8, 0]} castShadow>
        <boxGeometry args={[3.8, 2.4, 3.8]} />
        <meshStandardMaterial color="#6d757d" roughness={0.8} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 13.3, 0]} castShadow>
        <boxGeometry args={[4.4, 0.35, 4.4]} />
        <meshStandardMaterial color="#363c44" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

function PickupCrate({
  id,
  type,
  position,
}: {
  id: string;
  type: "health" | "ammo";
  position: [number, number, number];
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const readyAt = worldRuntime.pickupCooldowns.get(id) ?? 0;
    const available = performance.now() >= readyAt;
    if (groupRef.current) {
      groupRef.current.visible = available;
      if (available) {
        groupRef.current.rotation.y = clock.elapsedTime * 1.1;
        groupRef.current.position.y =
          position[1] + 0.12 + Math.sin(clock.elapsedTime * 2.5) * 0.06;
      }
    }
  });

  return (
    <group>
      {/* Steel floor pad */}
      <mesh position={[position[0], position[1] - 0.56, position[2]]} receiveShadow>
        <boxGeometry args={[1.4, 0.08, 1.4]} />
        <meshStandardMaterial color="#333942" metalness={0.6} roughness={0.5} />
      </mesh>

      <group ref={groupRef} position={[position[0], position[1] + 0.12, position[2]]}>
        {type === "health" ? (
          <>
            {/* Realistic Tactical First-Aid Case */}
            <mesh castShadow>
              <boxGeometry args={[0.64, 0.36, 0.48]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.45} metalness={0.1} />
            </mesh>
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.28, 0.03, 0.09]} />
              <meshStandardMaterial color="#dc2626" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.09, 0.03, 0.28]} />
              <meshStandardMaterial color="#dc2626" roughness={0.4} />
            </mesh>
          </>
        ) : (
          <>
            {/* Olive Drab Steel Ammo Can */}
            <mesh castShadow>
              <boxGeometry args={[0.62, 0.38, 0.42]} />
              <meshStandardMaterial color="#4b5842" roughness={0.6} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[0.64, 0.08, 0.44]} />
              <meshStandardMaterial color="#384232" roughness={0.55} metalness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.215]}>
              <boxGeometry args={[0.24, 0.14, 0.02]} />
              <meshStandardMaterial color="#d4a017" metalness={0.7} roughness={0.3} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

export function ArenaScene() {
  const textures = useMemo(() => getArenaTextures(), []);

  return (
    <group>
      {/* Clear Daylight Sky & Horizon */}
      <color attach="background" args={["#b6d2eb"]} />
      <fog attach="fog" args={["#c7dceb", 65, 190]} />
      <Sky
        distance={450000}
        sunPosition={[65, 52, 35]}
        inclination={0.52}
        azimuth={0.22}
        turbidity={4.5}
        rayleigh={1.1}
        mieCoefficient={0.004}
        mieDirectionalG={0.82}
      />

      {/* Local Daylight IBL Reflections */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#fff7e6"
          scale={[45, 20, 1]}
          position={[35, 30, 20]}
          rotation={[Math.PI / 4, -Math.PI / 4, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.6}
          color="#cfe7ff"
          scale={28}
          position={[0, 35, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#9aa3ad"
          scale={[50, 50, 1]}
          position={[0, -10, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Natural Daylight Sun & Sky Fill */}
      <hemisphereLight args={["#dbeafe", "#6e6556", 0.9]} />
      <directionalLight
        position={[48, 64, 34]}
        intensity={2.6}
        color="#fff6e3"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={160}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-bias={-0.00035}
      />
      <directionalLight
        position={[-32, 24, -28]}
        intensity={0.55}
        color="#bfdbfe"
      />

      {/* Surrounding Daylight Grass Terrain Beyond Compound Walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial color="#586949" roughness={0.95} />
      </mesh>

      {/* Courtyard Asphalt Floor */}
      <RigidBody type="fixed" userData={{ kind: "world" }}>
        <CuboidCollider args={[42, 0.5, 42]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[84, 84]} />
          <meshStandardMaterial
            map={textures.asphaltColor}
            bumpMap={textures.asphaltBump}
            bumpScale={0.03}
            roughness={0.86}
            metalness={0.06}
          />
        </mesh>
      </RigidBody>

      {/* Painted Courtyard Tactical Markings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -31]}>
        <planeGeometry args={[28, 7]} />
        <meshStandardMaterial color="#2563eb" transparent opacity={0.18} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 31]}>
        <planeGeometry args={[28, 7]} />
        <meshStandardMaterial color="#b91c1c" transparent opacity={0.18} roughness={0.9} />
      </mesh>
      {/* Yellow Painted Road / Yard Centerline */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[74, 0.32]} />
        <meshStandardMaterial color="#eab308" transparent opacity={0.55} roughness={0.85} />
      </mesh>

      {/* Perimeter Watchtowers & Surrounding Compound Trees */}
      <WatchTower position={[-44, 0, -42]} />
      <WatchTower position={[44, 0, 42]} />
      <StylizedPineTree position={[-50, 0, -24]} scale={1.2} />
      <StylizedPineTree position={[-54, 0, 8]} scale={1.35} />
      <StylizedPineTree position={[-48, 0, 28]} scale={1.1} />
      <StylizedPineTree position={[50, 0, -28]} scale={1.25} />
      <StylizedPineTree position={[53, 0, 6]} scale={1.4} />
      <StylizedPineTree position={[48, 0, 26]} scale={1.15} />
      <StylizedPineTree position={[-18, 0, -50]} scale={1.3} />
      <StylizedPineTree position={[22, 0, -52]} scale={1.2} />
      <StylizedPineTree position={[-22, 0, 52]} scale={1.25} />
      <StylizedPineTree position={[18, 0, 50]} scale={1.3} />

      {/* Arena Walls, Shipping Containers, Timber Crates, and Steel Bridge */}
      {ARENA_BOXES.map((box) => {
        const isContainer =
          box.id.startsWith("monolith") ||
          box.id.startsWith("flank") ||
          box.id.endsWith("bunker");
        const isWoodCrate = box.id.includes("crate");
        const isDeck = box.tag === "deck";

        let map = textures.concreteColor;
        let bump: THREE.CanvasTexture | undefined = textures.concreteBump;
        let roughness = 0.85;
        let metalness = 0.08;
        let tint = "#e2e8f0";

        if (isContainer) {
          bump = textures.containerBump;
          roughness = 0.55;
          metalness = 0.45;
          tint = "#ffffff";
          if (box.id.includes("alpha") || box.id.includes("west")) {
            map = textures.containerBlueColor;
          } else if (box.id.includes("omega") || box.id.includes("east")) {
            map = textures.containerRedColor;
          } else {
            map = textures.containerSandColor;
          }
        } else if (isWoodCrate) {
          map = textures.woodCrateColor;
          bump = undefined;
          roughness = 0.88;
          metalness = 0.04;
          tint = "#ffffff";
        } else if (isDeck) {
          map = textures.steelDeckColor;
          bump = undefined;
          roughness = 0.45;
          metalness = 0.65;
          tint = "#cbd5e1";
        }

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
                map={map}
                bumpMap={bump}
                bumpScale={isContainer ? 0.06 : 0.03}
                color={tint}
                roughness={roughness}
                metalness={metalness}
              />
            </mesh>

            {/* Concrete / Steel Top Trim Cap */}
            {!isWoodCrate && (
              <mesh position={[0, box.size[1] * 0.5 - 0.06, 0]}>
                <boxGeometry
                  args={[box.size[0] + 0.05, 0.12, box.size[2] + 0.05]}
                />
                <meshStandardMaterial
                  color="#3e4550"
                  metalness={isContainer ? 0.6 : 0.15}
                  roughness={0.6}
                />
              </mesh>
            )}

            {/* Industrial Safety Hazard Curb on Bridge Deck */}
            {isDeck && (
              <mesh position={[0, -box.size[1] * 0.5 + 0.14, 0]}>
                <boxGeometry
                  args={[box.size[0] + 0.05, 0.24, box.size[2] + 0.05]}
                />
                <meshStandardMaterial
                  map={textures.hazardColor}
                  roughness={0.7}
                  metalness={0.2}
                />
              </mesh>
            )}
          </RigidBody>
        );
      })}

      {/* Steel Diamond-Plate Ramps up to Center Bridge */}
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
              map={textures.steelDeckColor}
              color="#9ca3af"
              roughness={0.5}
              metalness={0.6}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* Realistic Medkit & Ammo Crates */}
      {ARENA_PICKUPS.map((p) => (
        <PickupCrate key={p.id} id={p.id} type={p.type} position={p.position} />
      ))}
    </group>
  );
}
