"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Sky, Sparkles } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import {
  ARENA_BOXES,
  ARENA_PICKUPS,
  ARENA_RAMPS,
} from "@/game/config/arena";
import { getArenaTextures } from "@/game/graphics/ProceduralTextures";
import { worldRuntime } from "@/game/state/useGameStore";
import { CompoundProps, SurroundingEnvironment } from "./CompoundProps";

function WatchTower({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[
        [-1.4, -1.4],
        [1.4, -1.4],
        [-1.4, 1.4],
        [1.4, 1.4],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 5.5, lz]} castShadow>
          <boxGeometry args={[0.32, 11, 0.32]} />
          <meshStandardMaterial color="#3c4045" metalness={0.65} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 11.8, 0]} castShadow>
        <boxGeometry args={[3.8, 2.4, 3.8]} />
        <meshStandardMaterial color="#6e6b64" roughness={0.85} />
      </mesh>
      <mesh position={[0, 13.3, 0]} castShadow>
        <boxGeometry args={[4.4, 0.35, 4.4]} />
        <meshStandardMaterial color="#36393d" metalness={0.55} roughness={0.55} />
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
        groupRef.current.rotation.y = clock.elapsedTime * 0.9;
        groupRef.current.position.y =
          position[1] + 0.1 + Math.sin(clock.elapsedTime * 2.2) * 0.04;
      }
    }
  });

  return (
    <group>
      <mesh position={[position[0], position[1] - 0.56, position[2]]} receiveShadow>
        <boxGeometry args={[1.4, 0.08, 1.4]} />
        <meshStandardMaterial color="#33363b" metalness={0.6} roughness={0.55} />
      </mesh>

      <group ref={groupRef} position={[position[0], position[1] + 0.1, position[2]]}>
        {type === "health" ? (
          <>
            <mesh castShadow>
              <boxGeometry args={[0.64, 0.36, 0.48]} />
              <meshStandardMaterial color="#cfd4da" roughness={0.55} metalness={0.15} />
            </mesh>
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.28, 0.03, 0.09]} />
              <meshStandardMaterial color="#991b1b" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.09, 0.03, 0.28]} />
              <meshStandardMaterial color="#991b1b" roughness={0.5} />
            </mesh>
          </>
        ) : (
          <>
            <mesh castShadow>
              <boxGeometry args={[0.62, 0.38, 0.42]} />
              <meshStandardMaterial color="#4a513e" roughness={0.68} metalness={0.42} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[0.64, 0.08, 0.44]} />
              <meshStandardMaterial color="#363c2d" roughness={0.6} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.215]}>
              <boxGeometry args={[0.24, 0.14, 0.02]} />
              <meshStandardMaterial color="#a68428" metalness={0.7} roughness={0.35} />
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
      {/* Bright Natural Daylight Sky & Horizon */}
      <color attach="background" args={["#cfd9e3"]} />
      <fog attach="fog" args={["#cfd9e3", 62, 185]} />
      <Sky
        distance={450000}
        sunPosition={[48, 56, 28]}
        inclination={0.56}
        azimuth={0.22}
        turbidity={4.8}
        rayleigh={1.25}
        mieCoefficient={0.005}
        mieDirectionalG={0.82}
      />

      {/* Bright Daylight Sun & Sky Bounce IBL */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#fff4e0"
          scale={[45, 22, 1]}
          position={[45, 34, 24]}
          rotation={[Math.PI / 4, -Math.PI / 4, 0]}
        />
        <Lightformer
          form="ring"
          intensity={2.1}
          color="#dbeafe"
          scale={30}
          position={[0, 38, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.25}
          color="#9e9689"
          scale={[50, 50, 1]}
          position={[0, -10, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Crisp Natural Daylight & Ground Bounce Fill */}
      <hemisphereLight args={["#e6f0fa", "#787064", 1.15]} />
      <directionalLight
        position={[48, 58, 28]}
        intensity={3.8}
        color="#fff8eb"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={165}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-bias={-0.0003}
      />
      <directionalLight
        position={[-36, 26, -26]}
        intensity={0.95}
        color="#dbeafe"
      />

      {/* Dry Arid Perimeter Ground Beyond Compound */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial color="#665e4d" roughness={0.96} />
      </mesh>

      {/* Courtyard Weathered Asphalt Floor with Normal + Roughness PBR */}
      <RigidBody type="fixed" userData={{ kind: "world" }}>
        <CuboidCollider args={[42, 0.5, 42]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[84, 84]} />
          <meshStandardMaterial
            map={textures.asphaltColor}
            normalMap={textures.asphaltNormal}
            normalScale={new THREE.Vector2(0.7, 0.7)}
            roughnessMap={textures.asphaltRoughness}
            roughness={0.9}
            metalness={0.14}
          />
        </mesh>
      </RigidBody>

      {/* Subtle Floating Sunlit Dust Motes */}
      <Sparkles
        count={65}
        scale={[70, 10, 70]}
        position={[0, 5, 0]}
        size={1.2}
        speed={0.2}
        opacity={0.28}
        color="#f5e6cc"
      />

      {/* Sun-Faded Courtyard Markings Decal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]} receiveShadow>
        <planeGeometry args={[78, 78]} />
        <meshStandardMaterial
          map={textures.courtyardDecal}
          transparent
          roughness={0.92}
          depthWrite={false}
        />
      </mesh>

      {/* Perimeter Watchtowers */}
      <WatchTower position={[-44, 0, -42]} />
      <WatchTower position={[44, 0, 42]} />

      {/* Realistic Military Props & Exterior Industrial Skyline */}
      <CompoundProps />
      <SurroundingEnvironment />

      {/* Arena Walls, Weathered Containers, Timber Crates, and Steel Bridge */}
      {ARENA_BOXES.map((box) => {
        const isContainer =
          box.id.startsWith("monolith") ||
          box.id.startsWith("flank") ||
          box.id.endsWith("bunker");
        const isWoodCrate = box.id.includes("crate");
        const isDeck = box.tag === "deck";

        let map = textures.concreteColor;
        let normalMap: THREE.CanvasTexture | undefined = textures.concreteNormal;
        let roughness = 0.88;
        let metalness = 0.06;
        let tint = "#d6d1c8";

        if (isContainer) {
          normalMap = textures.containerNormal;
          roughness = 0.58;
          metalness = 0.42;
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
          normalMap = textures.woodCrateNormal;
          roughness = 0.9;
          metalness = 0.04;
          tint = "#ffffff";
        } else if (isDeck) {
          map = textures.steelDeckColor;
          normalMap = undefined;
          roughness = 0.5;
          metalness = 0.62;
          tint = "#b4b9bf";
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
                normalMap={normalMap}
                normalScale={new THREE.Vector2(0.85, 0.85)}
                color={tint}
                roughness={roughness}
                metalness={metalness}
              />
            </mesh>

            {!isWoodCrate && (
              <mesh position={[0, box.size[1] * 0.5 - 0.06, 0]}>
                <boxGeometry
                  args={[box.size[0] + 0.05, 0.12, box.size[2] + 0.05]}
                />
                <meshStandardMaterial
                  color="#393c40"
                  metalness={isContainer ? 0.55 : 0.15}
                  roughness={0.68}
                />
              </mesh>
            )}

            {isContainer && (
              <>
                <mesh position={[box.size[0] * 0.5 + 0.02, 0, -box.size[2] * 0.16]}>
                  <boxGeometry args={[0.04, box.size[1] * 0.88, 0.06]} />
                  <meshStandardMaterial color="#8c9299" metalness={0.8} roughness={0.42} />
                </mesh>
                <mesh position={[box.size[0] * 0.5 + 0.02, 0, box.size[2] * 0.16]}>
                  <boxGeometry args={[0.04, box.size[1] * 0.88, 0.06]} />
                  <meshStandardMaterial color="#8c9299" metalness={0.8} roughness={0.42} />
                </mesh>
                <mesh position={[-box.size[0] * 0.5 - 0.02, 0, -box.size[2] * 0.16]}>
                  <boxGeometry args={[0.04, box.size[1] * 0.88, 0.06]} />
                  <meshStandardMaterial color="#8c9299" metalness={0.8} roughness={0.42} />
                </mesh>
                <mesh position={[-box.size[0] * 0.5 - 0.02, 0, box.size[2] * 0.16]}>
                  <boxGeometry args={[0.04, box.size[1] * 0.88, 0.06]} />
                  <meshStandardMaterial color="#8c9299" metalness={0.8} roughness={0.42} />
                </mesh>
              </>
            )}

            {isDeck && (
              <mesh position={[0, -box.size[1] * 0.5 + 0.14, 0]}>
                <boxGeometry
                  args={[box.size[0] + 0.05, 0.24, box.size[2] + 0.05]}
                />
                <meshStandardMaterial
                  map={textures.hazardColor}
                  roughness={0.78}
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
              color="#91969c"
              roughness={0.55}
              metalness={0.58}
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
