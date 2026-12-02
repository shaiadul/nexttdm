"use client";

import { Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import * as THREE from "three";
import { useGameStore } from "@/game/state/useGameStore";
import { GameWorld } from "./GameWorld";

function LobbyCameraRig() {
  const phase = useGameStore((s) => s.phase);

  useFrame((state) => {
    if (phase === "playing") return;
    const t = state.clock.elapsedTime * 0.14;
    const radius = 32;
    const cam = state.camera;
    cam.position.set(
      Math.cos(t) * radius,
      14.5 + Math.sin(t * 1.4) * 2.5,
      Math.sin(t) * radius
    );
    cam.lookAt(0, 3.2, 0);
    if (cam instanceof THREE.PerspectiveCamera && cam.fov !== 68) {
      cam.fov = 68;
      cam.updateProjectionMatrix();
    }
  });

  return null;
}

export function GameCanvas() {
  const phase = useGameStore((s) => s.phase);
  const renderScale = useGameStore((s) => s.renderScale);
  const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);

  return (
    <div className="fixed inset-0 bg-[#b6d2eb]">
      <Canvas
        shadows={shadowsEnabled}
        dpr={renderScale}
        camera={{ fov: 68, near: 0.03, far: 260, position: [24, 15, 28] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <Suspense fallback={null}>
          <LobbyCameraRig />
          <Physics gravity={[0, -24, 0]} paused={phase !== "playing"}>
            <GameWorld />
          </Physics>
        </Suspense>
      </Canvas>
    </div>
  );
}
