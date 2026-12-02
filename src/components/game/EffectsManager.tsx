"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { worldRuntime } from "@/game/state/useGameStore";

const MAX_TRACERS = 40;
const MAX_IMPACTS = 40;
const _up = new THREE.Vector3(0, 1, 0);
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * Pooled imperative 3D tracer beams & impact sparks updated directly inside useFrame.
 */
export function EffectsManager() {
  const tracerMeshesRef = useRef<(THREE.Mesh | null)[]>([]);
  const impactMeshesRef = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(() => {
    const now = performance.now();

    // Expire old effects
    while (
      worldRuntime.tracers.length > 0 &&
      now - worldRuntime.tracers[0].createdAt > 110
    ) {
      worldRuntime.tracers.shift();
    }
    while (
      worldRuntime.impacts.length > 0 &&
      now - worldRuntime.impacts[0].createdAt > 240
    ) {
      worldRuntime.impacts.shift();
    }

    // Update tracer pool
    for (let i = 0; i < MAX_TRACERS; i++) {
      const mesh = tracerMeshesRef.current[i];
      if (!mesh) continue;
      const tr = worldRuntime.tracers[i];
      if (!tr) {
        mesh.visible = false;
        continue;
      }

      _from.set(tr.from[0], tr.from[1], tr.from[2]);
      _to.set(tr.to[0], tr.to[1], tr.to[2]);
      const dist = _from.distanceTo(_to);
      if (dist < 0.05) {
        mesh.visible = false;
        continue;
      }

      _mid.addVectors(_from, _to).multiplyScalar(0.5);
      _dir.subVectors(_to, _from).normalize();
      _quat.setFromUnitVectors(_up, _dir);

      const age = (now - tr.createdAt) / 110;
      const radiusScale = Math.max(0.15, 1 - age);

      mesh.visible = true;
      mesh.position.copy(_mid);
      mesh.quaternion.copy(_quat);
      mesh.scale.set(
        tr.width * 18 * radiusScale,
        dist,
        tr.width * 18 * radiusScale
      );
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(tr.color);
      mat.opacity = 0.85 * (1 - age);
    }

    // Update impact pool
    for (let i = 0; i < MAX_IMPACTS; i++) {
      const mesh = impactMeshesRef.current[i];
      if (!mesh) continue;
      const imp = worldRuntime.impacts[i];
      if (!imp) {
        mesh.visible = false;
        continue;
      }

      const age = (now - imp.createdAt) / 240;
      const scale = imp.isHit ? (imp.headshot ? 0.34 : 0.24) : 0.16;

      mesh.visible = true;
      mesh.position.set(imp.position[0], imp.position[1], imp.position[2]);
      mesh.scale.setScalar(scale * (1 + age * 0.9));
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(imp.headshot ? "#facc15" : imp.color);
      mat.opacity = Math.max(0, 1 - age);
    }
  });

  return (
    <group>
      {Array.from({ length: MAX_TRACERS }).map((_, idx) => (
        <mesh
          key={`tr-${idx}`}
          ref={(el) => {
            tracerMeshesRef.current[idx] = el;
          }}
          visible={false}
        >
          <cylinderGeometry args={[0.04, 0.04, 1, 6]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
        </mesh>
      ))}
      {Array.from({ length: MAX_IMPACTS }).map((_, idx) => (
        <mesh
          key={`imp-${idx}`}
          ref={(el) => {
            impactMeshesRef.current[idx] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  );
}
