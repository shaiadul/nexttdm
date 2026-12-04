"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type * as THREE from "three";
import { getArenaTextures } from "@/game/graphics/ProceduralTextures";

/**
 * Parked 6x6 Military Tactical Cargo Truck with Rapier collision hull.
 */
function MilitaryTruck({
  position,
  rotationY = 0,
  tint = "#494e3d",
}: {
  position: [number, number, number];
  rotationY?: number;
  tint?: string;
}) {
  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}
      userData={{ kind: "world" }}
    >
      <CuboidCollider args={[1.35, 1.45, 3.6]} position={[0, 1.45, 0]} />

      {/* Chassis */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.32, 6.8]} />
        <meshStandardMaterial color="#1d2024" roughness={0.8} metalness={0.45} />
      </mesh>

      {/* Cab & Hood */}
      <mesh position={[0, 1.48, -1.75]} castShadow receiveShadow>
        <boxGeometry args={[2.25, 1.25, 1.65]} />
        <meshStandardMaterial color={tint} roughness={0.82} metalness={0.15} />
      </mesh>
      <mesh position={[0, 1.2, -2.9]} castShadow receiveShadow>
        <boxGeometry args={[2.15, 0.72, 1.1]} />
        <meshStandardMaterial color={tint} roughness={0.82} metalness={0.15} />
      </mesh>
      {/* Tinted Windshield */}
      <mesh position={[0, 1.68, -2.59]}>
        <boxGeometry args={[1.95, 0.52, 0.05]} />
        <meshStandardMaterial color="#10151c" roughness={0.12} metalness={0.9} />
      </mesh>
      {/* Grill & Headlights */}
      <mesh position={[0, 1.16, -3.46]}>
        <boxGeometry args={[1.35, 0.36, 0.05]} />
        <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* Rear Canvas Cargo Bed */}
      <mesh position={[0, 1.98, 1.18]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 2.05, 4.15]} />
        <meshStandardMaterial color="#615a47" roughness={0.94} />
      </mesh>
      <mesh position={[0, 1.0, 1.18]} castShadow receiveShadow>
        <boxGeometry args={[2.46, 0.45, 4.22]} />
        <meshStandardMaterial color={tint} roughness={0.82} />
      </mesh>

      {/* 6 Heavy Tires */}
      {[
        [-1.12, -2.4],
        [1.12, -2.4],
        [-1.12, 0.65],
        [1.12, 0.65],
        [-1.12, 2.15],
        [1.12, 2.15],
      ].map(([wx, wz], idx) => (
        <mesh
          key={idx}
          position={[wx, 0.52, wz]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.52, 0.52, 0.36, 16]} />
          <meshStandardMaterial color="#191918" roughness={0.92} />
        </mesh>
      ))}
    </RigidBody>
  );
}

/**
 * Weathered 55-Gallon Steel Oil Drums tucked against walls/containers.
 */
function OilDrumCluster({
  position,
  colors = ["#5e3b28", "#3d4852", "#474c3b"],
}: {
  position: [number, number, number];
  colors?: string[];
}) {
  const offsets: [number, number, number][] = [
    [0, 0.52, 0],
    [0.72, 0.52, 0.25],
    [0.25, 0.52, -0.72],
  ];

  return (
    <group position={position}>
      {offsets.map(([ox, oy, oz], idx) => (
        <group key={idx} position={[ox, oy, oz]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.34, 0.34, 1.04, 16]} />
            <meshStandardMaterial
              color={colors[idx % colors.length]}
              roughness={0.62}
              metalness={0.45}
            />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.06, 16]} />
            <meshStandardMaterial color="#232528" metalness={0.7} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.06, 16]} />
            <meshStandardMaterial color="#232528" metalness={0.7} roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WoodPallet({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const textures = useMemo(() => getArenaTextures(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.14, 1.1]} />
        <meshStandardMaterial
          map={textures.woodCrateColor}
          normalMap={textures.woodCrateNormal}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.14, 1.1]} />
        <meshStandardMaterial
          map={textures.woodCrateColor}
          normalMap={textures.woodCrateNormal}
          roughness={0.92}
        />
      </mesh>
    </group>
  );
}

function FloodLightPole({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 6.5, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.21, 13, 10]} />
        <meshStandardMaterial color="#3c4045" metalness={0.72} roughness={0.45} />
      </mesh>
      <mesh position={[0, 13, 0.3]}>
        <boxGeometry args={[1.8, 0.48, 0.42]} />
        <meshStandardMaterial color="#1f2226" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, 12.95, 0.52]}>
        <planeGeometry args={[1.55, 0.34]} />
        <meshStandardMaterial color="#d6d3c9" roughness={0.25} metalness={0.3} />
      </mesh>
    </group>
  );
}

function SandbagStack({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const textures = useMemo(() => getArenaTextures(), []);
  const bags: [number, number, number][] = [
    [-0.52, 0.14, 0],
    [0, 0.14, 0],
    [0.52, 0.14, 0],
    [-0.26, 0.38, 0],
    [0.26, 0.38, 0],
    [0, 0.62, 0],
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {bags.map(([bx, by, bz], idx) => (
        <mesh key={idx} position={[bx, by, bz]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.24, 0.38]} />
          <meshStandardMaterial map={textures.sandbagColor} roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
}

function JerseyBarrier({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  const textures = useMemo(() => getArenaTextures(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.44, 0.72]} />
        <meshStandardMaterial
          map={textures.concreteColor}
          normalMap={textures.concreteNormal}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[0, 0.64, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.56, 0.44, 0.36]} />
        <meshStandardMaterial
          map={textures.concreteColor}
          normalMap={textures.concreteNormal}
          roughness={0.92}
        />
      </mesh>
    </group>
  );
}

function TeamFlag({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const clothRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!clothRef.current) return;
    const t = clock.elapsedTime;
    clothRef.current.rotation.y = Math.sin(t * 2.4) * 0.2;
    clothRef.current.rotation.z = Math.cos(t * 1.8) * 0.035;
  });

  return (
    <group position={position}>
      <mesh position={[0, 4.4, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.1, 8.8, 10]} />
        <meshStandardMaterial color="#71767c" metalness={0.75} roughness={0.4} />
      </mesh>
      <mesh ref={clothRef} position={[1.05, 7.9, 0]} castShadow>
        <boxGeometry args={[2.0, 1.15, 0.04]} />
        <meshStandardMaterial color={color} roughness={0.92} />
      </mesh>
    </group>
  );
}

function RotatingRadarDish({ position }: { position: [number, number, number] }) {
  const dishRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (dishRef.current) {
      dishRef.current.rotation.y = clock.elapsedTime * 0.55;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.22, 0.3, 1.2, 10]} />
        <meshStandardMaterial color="#45494e" metalness={0.7} roughness={0.45} />
      </mesh>
      <group ref={dishRef} position={[0, 1.35, 0]}>
        <mesh rotation={[0.45, 0, 0]} castShadow>
          <cylinderGeometry args={[1.35, 0.25, 0.55, 18]} />
          <meshStandardMaterial color="#9ca0a6" metalness={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.45, 0.5]}>
          <cylinderGeometry args={[0.05, 0.05, 0.9, 8]} />
          <meshStandardMaterial color="#1f2226" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

function OverheadCraneGantry() {
  return (
    <group position={[0, 15.8, 0]}>
      <mesh castShadow>
        <boxGeometry args={[80, 1.1, 1.4]} />
        <meshStandardMaterial color="#383c42" metalness={0.72} roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.75, 0]}>
        <boxGeometry args={[76, 0.3, 0.9]} />
        <meshStandardMaterial color="#6b5632" metalness={0.55} roughness={0.55} />
      </mesh>
      <mesh position={[-8, -1.2, 0]} castShadow>
        <boxGeometry args={[3.4, 0.9, 2.2]} />
        <meshStandardMaterial color="#594a30" metalness={0.6} roughness={0.5} />
      </mesh>
      {[-39.8, 39.8].map((lx, idx) => (
        <mesh key={idx} position={[lx, -8.2, 0]} castShadow>
          <boxGeometry args={[1.2, 16.4, 1.4]} />
          <meshStandardMaterial color="#383c42" metalness={0.72} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

export function CompoundProps() {
  return (
    <group>
      {/* Parked Armored Cargo Trucks in Base Corners */}
      <MilitaryTruck position={[-31.5, 0, -33]} rotationY={-0.38} tint="#4b503e" />
      <MilitaryTruck position={[31.5, 0, 33]} rotationY={Math.PI - 0.38} tint="#635c49" />

      {/* Tactical Sandbag Emplacements */}
      <SandbagStack position={[-5.9, 0, -23.1]} rotationY={0.25} />
      <SandbagStack position={[5.9, 0, -23.1]} rotationY={-0.25} />
      <SandbagStack position={[-5.9, 0, 23.1]} rotationY={-0.25} />
      <SandbagStack position={[5.9, 0, 23.1]} rotationY={0.25} />

      {/* Concrete Jersey Barriers */}
      <JerseyBarrier position={[-36.5, 0, -7]} rotationY={Math.PI / 2} />
      <JerseyBarrier position={[-36.5, 0, 7]} rotationY={Math.PI / 2} />
      <JerseyBarrier position={[36.5, 0, -7]} rotationY={Math.PI / 2} />
      <JerseyBarrier position={[36.5, 0, 7]} rotationY={Math.PI / 2} />

      {/* Weathered Steel Oil Drums */}
      <OilDrumCluster position={[-17.7, 0, -4.4]} />
      <OilDrumCluster position={[17.7, 0, 4.4]} />
      <OilDrumCluster position={[-36.4, 0, -24]} />
      <OilDrumCluster position={[36.4, 0, 24]} />

      {/* Stacked Pallets */}
      <WoodPallet position={[-25.5, 0, -35.5]} rotationY={0.25} />
      <WoodPallet position={[25.5, 0, 35.5]} rotationY={-0.25} />

      {/* Muted Tactical Base Flags */}
      <TeamFlag position={[-15.5, 0, -36.5]} color="#2f4a6d" />
      <TeamFlag position={[15.5, 0, 36.5]} color="#7a342e" />

      {/* Overhead Steel Crane Gantry */}
      <OverheadCraneGantry />

      {/* Central Steel Bridge Handrails */}
      {[
        [-6.6, -5.7],
        [6.6, -5.7],
        [-6.6, 5.7],
        [6.6, 5.7],
      ].map(([px, pz], idx) => (
        <mesh key={`post-${idx}`} position={[px, 3.0, pz]} castShadow>
          <boxGeometry args={[0.16, 1.2, 0.16]} />
          <meshStandardMaterial color="#34383d" metalness={0.75} roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0, 3.55, -5.7]}>
        <boxGeometry args={[13.3, 0.08, 0.1]} />
        <meshStandardMaterial color="#484d54" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 3.55, 5.7]}>
        <boxGeometry args={[13.3, 0.08, 0.1]} />
        <meshStandardMaterial color="#484d54" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Perimeter Wall Concrete Pilasters & Floodlight Poles */}
      {[-24, 0, 24].map((x) => (
        <group key={`pil-ns-${x}`}>
          <mesh position={[x, 4.1, -37.9]} castShadow>
            <boxGeometry args={[1.4, 8.2, 0.6]} />
            <meshStandardMaterial color="#757068" roughness={0.9} />
          </mesh>
          <mesh position={[x, 4.1, 37.9]} castShadow>
            <boxGeometry args={[1.4, 8.2, 0.6]} />
            <meshStandardMaterial color="#757068" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {[-24, 0, 24].map((z) => (
        <group key={`pil-ew-${z}`}>
          <mesh position={[-37.9, 4.1, z]} castShadow>
            <boxGeometry args={[0.6, 8.2, 1.4]} />
            <meshStandardMaterial color="#757068" roughness={0.9} />
          </mesh>
          <mesh position={[37.9, 4.1, z]} castShadow>
            <boxGeometry args={[0.6, 8.2, 1.4]} />
            <meshStandardMaterial color="#757068" roughness={0.9} />
          </mesh>
        </group>
      ))}

      <FloodLightPole position={[-37.2, 0, -24]} rotationY={Math.PI / 2} />
      <FloodLightPole position={[37.2, 0, -24]} rotationY={-Math.PI / 2} />
      <FloodLightPole position={[-37.2, 0, 24]} rotationY={Math.PI / 2} />
      <FloodLightPole position={[37.2, 0, 24]} rotationY={-Math.PI / 2} />
    </group>
  );
}

export function SurroundingEnvironment() {
  return (
    <group>
      {/* Distant Industrial Warehouses */}
      <group position={[-62, 0, -14]}>
        <mesh position={[0, 7, 0]} castShadow receiveShadow>
          <boxGeometry args={[18, 14, 28]} />
          <meshStandardMaterial color="#696660" roughness={0.9} />
        </mesh>
        <mesh position={[0, 14.6, 0]}>
          <boxGeometry args={[19, 1.2, 29]} />
          <meshStandardMaterial color="#3c3d40" roughness={0.75} />
        </mesh>
      </group>

      <group position={[64, 0, 12]}>
        <mesh position={[0, 6.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[16, 13, 24]} />
          <meshStandardMaterial color="#6e6a62" roughness={0.9} />
        </mesh>
        <mesh position={[0, 13.5, 0]}>
          <boxGeometry args={[17, 1.0, 25]} />
          <meshStandardMaterial color="#3c3d40" roughness={0.75} />
        </mesh>
      </group>

      {/* Industrial Storage Silos */}
      {[
        [56, 0, -50],
        [66, 0, -50],
        [-58, 0, 52],
        [-68, 0, 52],
      ].map(([sx, sy, sz], idx) => (
        <group key={`silo-${idx}`} position={[sx, sy, sz]}>
          <mesh position={[0, 6, 0]} castShadow>
            <cylinderGeometry args={[3.6, 3.6, 12, 20]} />
            <meshStandardMaterial color="#7d7b76" metalness={0.35} roughness={0.65} />
          </mesh>
          <mesh position={[0, 12.2, 0]}>
            <sphereGeometry args={[3.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#8f8c86" metalness={0.4} roughness={0.55} />
          </mesh>
        </group>
      ))}

      {/* Communications Mast & Rotating Radar Dish */}
      <group position={[-44, 13.5, -42]}>
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.1, 0.24, 9, 10]} />
          <meshStandardMaterial color="#6b6f75" metalness={0.7} roughness={0.45} />
        </mesh>
      </group>
      <RotatingRadarDish position={[44, 13.5, 42]} />

      {/* Exterior Armored Recon Truck */}
      <MilitaryTruck position={[52, 0, -28]} rotationY={0.6} tint="#575343" />

      {/* Distant Rolling Ridge Silhouette */}
      {[
        [0, -135, 110, 26, 40, "#636055"],
        [-115, -90, 80, 30, 45, "#5c594f"],
        [120, -85, 85, 24, 42, "#676358"],
        [0, 135, 115, 28, 42, "#636055"],
        [-120, 88, 88, 25, 44, "#676358"],
        [118, 92, 82, 28, 40, "#5c594f"],
      ].map(([hx, hz, w, h, d, col], idx) => (
        <mesh
          key={`ridge-${idx}`}
          position={[hx as number, (h as number) * 0.3, hz as number]}
          scale={[w as number, h as number, d as number]}
        >
          <coneGeometry args={[0.75, 1.1, 7]} />
          <meshStandardMaterial color={col as string} roughness={0.98} />
        </mesh>
      ))}
    </group>
  );
}
