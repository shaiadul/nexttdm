"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { worldRuntime } from "@/game/state/useGameStore";

const MAX_TRACERS = 40;
const MAX_IMPACTS = 40;
const MAX_SHELLS = 24;
const MAX_EXPLOSIONS = 6;
const PUFFS_PER_EXP = 5;
const DEBRIS_PER_EXP = 14;
const EXPLOSION_DURATION_MS = 1050;
const SHELL_DURATION_MS = 950;

const _up = new THREE.Vector3(0, 1, 0);
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _cStart = new THREE.Color("#fff7ed");
const _cFire = new THREE.Color("#f97316");
const _cSmoke = new THREE.Color("#3f3f46");

function hash01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Pooled imperative 3D tracer beams, impact sparks, and multi-stage grenade explosions.
 */
export function EffectsManager() {
  const tracerMeshesRef = useRef<(THREE.Mesh | null)[]>([]);
  const impactMeshesRef = useRef<(THREE.Mesh | null)[]>([]);
  const shellMeshesRef = useRef<(THREE.Mesh | null)[]>([]);

  const expFlashRef = useRef<(THREE.Mesh | null)[]>([]);
  const expLightRef = useRef<(THREE.PointLight | null)[]>([]);
  const expRingRef = useRef<(THREE.Mesh | null)[]>([]);
  const expScorchRef = useRef<(THREE.Mesh | null)[]>([]);
  const expPuffsRef = useRef<(THREE.Mesh | null)[]>([]);
  const expDebrisRef = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(() => {
    const now = performance.now();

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
    while (
      worldRuntime.explosions.length > 0 &&
      now - worldRuntime.explosions[0].createdAt > EXPLOSION_DURATION_MS
    ) {
      worldRuntime.explosions.shift();
    }
    while (
      worldRuntime.shells.length > 0 &&
      now - worldRuntime.shells[0].createdAt > SHELL_DURATION_MS
    ) {
      worldRuntime.shells.shift();
    }

    // 1. Bullet Tracers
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

    // 2. Impact Dust Puffs & Hit Sparks
    for (let i = 0; i < MAX_IMPACTS; i++) {
      const mesh = impactMeshesRef.current[i];
      if (!mesh) continue;
      const imp = worldRuntime.impacts[i];
      if (!imp) {
        mesh.visible = false;
        continue;
      }

      const age = (now - imp.createdAt) / 240;
      const scale = imp.isHit ? (imp.headshot ? 0.34 : 0.24) : 0.24;

      mesh.visible = true;
      mesh.position.set(
        imp.position[0],
        imp.position[1] + (imp.isHit ? 0 : age * 0.25),
        imp.position[2]
      );
      mesh.scale.setScalar(scale * (1 + age * 1.4));
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(
        imp.headshot ? "#facc15" : imp.isHit ? "#dc2626" : "#d6d3d1"
      );
      mat.opacity = Math.max(0, (1 - age) * (imp.isHit ? 0.9 : 0.65));
    }

    // 2b. Spinning Ejected Brass Shell Casings
    for (let i = 0; i < MAX_SHELLS; i++) {
      const mesh = shellMeshesRef.current[i];
      if (!mesh) continue;
      const sh = worldRuntime.shells[i];
      if (!sh) {
        mesh.visible = false;
        continue;
      }

      const age = (now - sh.createdAt) / SHELL_DURATION_MS;
      const tSec = (now - sh.createdAt) / 1000;
      const sx = sh.position[0] + sh.velocity[0] * tSec;
      const sy = Math.max(
        0.04,
        sh.position[1] + sh.velocity[1] * tSec - 0.5 * 14 * tSec * tSec
      );
      const sz = sh.position[2] + sh.velocity[2] * tSec;

      mesh.visible = true;
      mesh.position.set(sx, sy, sz);
      mesh.rotation.set(tSec * 24, tSec * 18, tSec * 14);
      (mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(
        0,
        1 - Math.pow(age, 2)
      );
    }

    // 3. Multi-Stage Grenade Explosions
    for (let i = 0; i < MAX_EXPLOSIONS; i++) {
      const exp = worldRuntime.explosions[i];
      const flash = expFlashRef.current[i];
      const light = expLightRef.current[i];
      const ring = expRingRef.current[i];
      const scorch = expScorchRef.current[i];

      if (!exp) {
        if (flash) flash.visible = false;
        if (light) light.intensity = 0;
        if (ring) ring.visible = false;
        if (scorch) scorch.visible = false;
        for (let p = 0; p < PUFFS_PER_EXP; p++) {
          const puff = expPuffsRef.current[i * PUFFS_PER_EXP + p];
          if (puff) puff.visible = false;
        }
        for (let d = 0; d < DEBRIS_PER_EXP; d++) {
          const deb = expDebrisRef.current[i * DEBRIS_PER_EXP + d];
          if (deb) deb.visible = false;
        }
        continue;
      }

      const elapsedMs = now - exp.createdAt;
      const t = Math.min(1, elapsedMs / EXPLOSION_DURATION_MS);
      const tSec = elapsedMs / 1000;
      const [ex, ey, ez] = exp.position;

      // Blinding Initial Flash Core (0..180ms)
      if (flash) {
        const flashAge = Math.min(1, elapsedMs / 180);
        flash.visible = flashAge < 1;
        if (flash.visible) {
          flash.position.set(ex, ey + 0.35, ez);
          flash.scale.setScalar(0.8 + flashAge * 2.8);
          (flash.material as THREE.MeshBasicMaterial).opacity =
            (1 - flashAge) * 0.95;
        }
      }

      // Dynamic Blast Illumination Pulse
      if (light) {
        const lightAge = Math.min(1, elapsedMs / 260);
        light.position.set(ex, ey + 1.1, ez);
        light.intensity = lightAge < 1 ? 65 * (1 - lightAge) : 0;
      }

      // Rapid Pressure Shockwave Ring (0..380ms)
      if (ring) {
        const ringAge = Math.min(1, elapsedMs / 380);
        ring.visible = ringAge < 1;
        if (ring.visible) {
          ring.position.set(ex, Math.max(0.06, ey + 0.08), ez);
          ring.scale.setScalar(0.7 + ringAge * exp.radius * 1.1);
          (ring.material as THREE.MeshBasicMaterial).opacity =
            (1 - ringAge) * 0.65;
        }
      }

      // Ground Blast Scorch Mark (0..1050ms)
      if (scorch) {
        scorch.visible = true;
        scorch.position.set(ex, Math.max(0.03, ey + 0.03), ez);
        const sScale = 1.6 + Math.min(1, t * 4) * 1.5;
        scorch.scale.setScalar(sScale);
        (scorch.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, 0.72 * (1 - Math.pow(t, 1.8)));
      }

      // Rising Turbulent Fireball & Dark Smoke Plume (5 puffs)
      for (let p = 0; p < PUFFS_PER_EXP; p++) {
        const puff = expPuffsRef.current[i * PUFFS_PER_EXP + p];
        if (!puff) continue;

        const r1 = hash01(exp.seed + p * 3.1);
        const r2 = hash01(exp.seed + p * 7.7);
        const ang = r1 * Math.PI * 2;
        const radial = p === 0 ? 0 : (0.35 + r2 * 0.9) * Math.min(1, t * 2.2);
        const rise = (0.4 + p * 0.55) * (0.3 + t * 3.4);

        puff.visible = true;
        puff.position.set(
          ex + Math.cos(ang) * radial,
          ey + rise,
          ez + Math.sin(ang) * radial
        );
        const puffScale = (0.65 + r1 * 0.5) * (0.7 + Math.sin(t * Math.PI * 0.75) * 1.9);
        puff.scale.setScalar(puffScale);
        puff.rotation.set(tSec * 1.5 + p, tSec * 1.2, 0);

        const mat = puff.material as THREE.MeshBasicMaterial;
        if (t < 0.2) {
          mat.color.copy(_cStart).lerp(_cFire, t / 0.2);
        } else if (t < 0.48) {
          mat.color.copy(_cFire).lerp(_cSmoke, (t - 0.2) / 0.28);
        } else {
          mat.color.copy(_cSmoke);
        }
        mat.opacity = Math.max(0, (1 - Math.pow(t, 1.35)) * 0.85);
      }

      // Ballistic Flying Debris & Glowing Shrapnel (14 chunks)
      for (let d = 0; d < DEBRIS_PER_EXP; d++) {
        const deb = expDebrisRef.current[i * DEBRIS_PER_EXP + d];
        if (!deb) continue;

        const a = hash01(exp.seed + d * 11.3) * Math.PI * 2;
        const speedH = 5 + hash01(exp.seed + d * 19.7) * 9.5;
        const speedV = 4.5 + hash01(exp.seed + d * 23.1) * 7.5;
        const vx = Math.cos(a) * speedH;
        const vz = Math.sin(a) * speedH;

        const px = ex + vx * tSec;
        const py = Math.max(0.05, ey + 0.35 + speedV * tSec - 0.5 * 18 * tSec * tSec);
        const pz = ez + vz * tSec;

        deb.visible = t < 0.92;
        deb.position.set(px, py, pz);
        deb.rotation.set(tSec * 12 + d, tSec * 9, tSec * 7);
        const isSpark = d % 2 === 0;
        const s = isSpark ? 0.11 * (1 - t * 0.6) : 0.16 * (1 - t * 0.4);
        deb.scale.set(s * (isSpark ? 1.8 : 1), s, s);

        const mat = deb.material as THREE.MeshBasicMaterial;
        if (isSpark) {
          mat.color.set(t < 0.35 ? "#fef08a" : "#f97316");
        } else {
          mat.color.set("#1f2937");
        }
        mat.opacity = Math.max(0, 1 - t);
      }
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
          <meshBasicMaterial color="#fcd34d" transparent opacity={0.85} />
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
      {Array.from({ length: MAX_SHELLS }).map((_, idx) => (
        <mesh
          key={`sh-${idx}`}
          ref={(el) => {
            shellMeshesRef.current[idx] = el;
          }}
          visible={false}
        >
          <cylinderGeometry args={[0.011, 0.011, 0.042, 6]} />
          <meshStandardMaterial
            color="#d4a017"
            metalness={0.85}
            roughness={0.25}
            transparent
            opacity={1}
          />
        </mesh>
      ))}
      {Array.from({ length: MAX_EXPLOSIONS }).map((_, expIdx) => (
        <group key={`exp-${expIdx}`}>
          <pointLight
            ref={(el) => {
              expLightRef.current[expIdx] = el;
            }}
            color="#ffedd5"
            intensity={0}
            distance={18}
          />
          <mesh
            ref={(el) => {
              expFlashRef.current[expIdx] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color="#fff7ed" transparent opacity={0.95} />
          </mesh>
          <mesh
            ref={(el) => {
              expRingRef.current[expIdx] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          >
            <ringGeometry args={[0.78, 1, 32]} />
            <meshBasicMaterial
              color="#fed7aa"
              transparent
              opacity={0.65}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            ref={(el) => {
              expScorchRef.current[expIdx] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          >
            <circleGeometry args={[1, 20]} />
            <meshBasicMaterial color="#171717" transparent opacity={0.7} />
          </mesh>
          {Array.from({ length: PUFFS_PER_EXP }).map((__, pIdx) => (
            <mesh
              key={`puff-${expIdx}-${pIdx}`}
              ref={(el) => {
                expPuffsRef.current[expIdx * PUFFS_PER_EXP + pIdx] = el;
              }}
              visible={false}
            >
              <dodecahedronGeometry args={[1, 1]} />
              <meshBasicMaterial color="#f97316" transparent opacity={0.85} />
            </mesh>
          ))}
          {Array.from({ length: DEBRIS_PER_EXP }).map((__, dIdx) => (
            <mesh
              key={`deb-${expIdx}-${dIdx}`}
              ref={(el) => {
                expDebrisRef.current[expIdx * DEBRIS_PER_EXP + dIdx] = el;
              }}
              visible={false}
            >
              <boxGeometry args={[1, 1, 1]} />
              <meshBasicMaterial color="#f97316" transparent opacity={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
