"use client";

import { useCallback, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
  type RapierRigidBody,
} from "@react-three/rapier";
import * as THREE from "three";
import { soundEngine } from "@/game/audio/SoundEngine";
import { ARENA_PICKUPS, SPAWN_POINTS } from "@/game/config/arena";
import { WEAPON_LIST, WEAPONS } from "@/game/config/weapons";
import { networkManager } from "@/game/net/NetworkManager";
import { castCombatRay } from "@/game/physics/CombatPhysics";
import {
  pushImpact,
  pushShellCasing,
  pushTracer,
  queueGrenadeThrow,
  useGameStore,
  worldRuntime,
} from "@/game/state/useGameStore";
import type { DamageWeaponId, TeamId, Vec3Tuple, WeaponId } from "@/game/types";
import { WeaponViewmodel } from "./WeaponViewmodel";

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, "YXZ");

export interface LocalHitBotPayload {
  targetId: string;
  damage: number;
  headshot: boolean;
  weaponId: DamageWeaponId;
}

export function LocalPlayerController({
  onLocalHitBot,
}: {
  onLocalHitBot: (payload: LocalHitBotPayload) => {
    killed: boolean;
    hpLeft: number;
  };
}) {
  const { gl } = useThree();
  const { world, rapier } = useRapier();

  const bodyRef = useRef<RapierRigidBody>(null);
  const weaponRootRef = useRef<THREE.Group>(null);
  const yawRef = useRef(Math.PI);
  const pitchRef = useRef(0);
  const recoilPitchRef = useRef(0);
  const recoilKickRef = useRef(0);
  const moveSpeedRef = useRef(0);

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseDownRef = useRef(false);
  const rightMouseDownRef = useRef(false);
  const semiFiredRef = useRef(false);
  const lastFireAtRef = useRef(0);
  const lastGrenadeAtRef = useRef(0);
  const reloadStartRef = useRef(0);
  const lastNetSyncRef = useRef(0);
  const respawnAtRef = useRef(0);

  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const localId = useGameStore((s) => s.localId);
  const localTeam = useGameStore((s) => s.localTeam);
  const playerName = useGameStore((s) => s.playerName);
  const localAlive = useGameStore((s) => s.localAlive);

  // Spawn helper
  const pickSpawn = (team: TeamId) => {
    const pool = SPAWN_POINTS.filter((s) => s.team === team);
    return pool[Math.floor(Math.random() * pool.length)] || SPAWN_POINTS[0];
  };

  // Register local entity in worldRuntime & place at team spawn on match start
  useEffect(() => {
    if (phase !== "playing") return;
    const sp = pickSpawn(localTeam);
    yawRef.current = sp.yaw;
    pitchRef.current = 0;
    recoilPitchRef.current = 0;

    if (bodyRef.current) {
      bodyRef.current.setTranslation(
        { x: sp.position[0], y: sp.position[1], z: sp.position[2] },
        true
      );
      bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    worldRuntime.entities.set(localId, {
      id: localId,
      name: playerName,
      team: localTeam,
      isBot: false,
      position: [...sp.position],
      yaw: sp.yaw,
      pitch: 0,
      velocity: [0, 0, 0],
      hp: 100,
      maxHp: 100,
      alive: true,
      weaponId: useGameStore.getState().selectedWeapon,
      crouched: false,
      firing: false,
      lastFireAt: 0,
      lastDamagedAt: 0,
    });
  }, [phase, localId, localTeam, playerName]);

  const switchWeapon = useCallback((weaponId: WeaponId) => {
    const store = useGameStore.getState();
    if (store.selectedWeapon === weaponId) return;
    store.setSelectedWeapon(weaponId);
    reloadStartRef.current = 0;
    if (store.mode === "multiplayer") {
      networkManager.setWeapon(weaponId);
    }
  }, []);

  const triggerReload = useCallback(() => {
    const store = useGameStore.getState();
    if (store.isReloading) return;
    const w = store.selectedWeapon;
    if (
      store.ammo[w] >= WEAPONS[w].magSize ||
      store.reserveAmmo[w] <= 0
    ) {
      return;
    }
    reloadStartRef.current = performance.now();
    store.setReloadState(true, 0);
    soundEngine.playReload();
  }, []);

  const throwGrenade = useCallback(() => {
    const store = useGameStore.getState();
    const now = performance.now();
    if (now - lastGrenadeAtRef.current < 550) return;
    if (!store.localAlive || store.pauseOpen) return;
    if (!store.consumeGrenade()) return;

    lastGrenadeAtRef.current = now;
    soundEngine.playGrenadeThrow();

    const dir = new THREE.Vector3(0, 0, -1)
      .applyEuler(new THREE.Euler(pitchRef.current, yawRef.current, 0, "YXZ"))
      .normalize();
    const pos = bodyRef.current?.translation();
    const ox = (pos?.x ?? worldRuntime.localPosition[0]) + dir.x * 0.75;
    const oy = (pos?.y ?? worldRuntime.localPosition[1]) + 1.45 + dir.y * 0.55;
    const oz = (pos?.z ?? worldRuntime.localPosition[2]) + dir.z * 0.75;

    const vel: Vec3Tuple = [
      dir.x * 19,
      dir.y * 19 + 4.4,
      dir.z * 19,
    ];

    queueGrenadeThrow({
      id: Math.random().toString(36).slice(2, 10),
      throwerId: store.localId,
      throwerName: store.playerName,
      throwerTeam: store.localTeam,
      origin: [ox, oy, oz],
      velocity: vel,
      isLocal: true,
    });

    if (store.mode === "multiplayer") {
      networkManager.sendGrenadeThrow([ox, oy, oz], vel);
    }
  }, []);

  // Input & Pointer Lock listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState();
      if (store.phase !== "playing") return;

      keysRef.current[e.code] = true;

      if (e.code === "Tab") {
        e.preventDefault();
        store.setTabScoreboardOpen(true);
      }

      if (!store.localAlive || store.pauseOpen) return;

      // Weapon slot switching (1..4)
      if (e.code === "Digit1") switchWeapon("carbine");
      if (e.code === "Digit2") switchWeapon("smg");
      if (e.code === "Digit3") switchWeapon("shotgun");
      if (e.code === "Digit4") switchWeapon("railgun");

      // Reload
      if (e.code === "KeyR") {
        triggerReload();
      }

      // Throw Frag Grenade
      if (e.code === "KeyG") {
        throwGrenade();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === "Tab") {
        useGameStore.getState().setTabScoreboardOpen(false);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      const store = useGameStore.getState();
      if (store.phase !== "playing" || !store.localAlive || store.pauseOpen)
        return;

      const adsMul = worldRuntime.localAds ? store.adsSensitivityMultiplier : 1;
      const sens = 0.0021 * store.mouseSensitivity * adsMul;
      const ySign = store.invertY ? -1 : 1;
      yawRef.current -= e.movementX * sens;
      pitchRef.current = Math.max(
        -1.42,
        Math.min(1.42, pitchRef.current - e.movementY * sens * ySign)
      );
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.target !== gl.domElement) return;
      if (e.button === 2) {
        rightMouseDownRef.current = true;
        return;
      }
      if (e.button !== 0) return;
      const store = useGameStore.getState();
      if (store.phase !== "playing") return;
      if (document.pointerLockElement !== gl.domElement && !store.pauseOpen) {
        gl.domElement.requestPointerLock?.();
        return;
      }
      mouseDownRef.current = true;
      semiFiredRef.current = false;
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) {
        rightMouseDownRef.current = false;
      }
      if (e.button === 0) {
        mouseDownRef.current = false;
        semiFiredRef.current = false;
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (useGameStore.getState().phase === "playing") {
        e.preventDefault();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      const store = useGameStore.getState();
      if (store.phase !== "playing" || !store.localAlive) return;
      const idx = WEAPON_LIST.findIndex((w) => w.id === store.selectedWeapon);
      const nextIdx =
        (idx + (e.deltaY > 0 ? 1 : -1) + WEAPON_LIST.length) %
        WEAPON_LIST.length;
      switchWeapon(WEAPON_LIST[nextIdx].id);
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === gl.domElement;
      const store = useGameStore.getState();
      store.setPointerLocked(locked);
      if (!locked && store.phase === "playing") {
        mouseDownRef.current = false;
        rightMouseDownRef.current = false;
        worldRuntime.localAds = false;
        store.setPauseOpen(true);
      } else if (locked) {
        store.setPauseOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("wheel", onWheel, { passive: true });
    document.addEventListener("pointerlockchange", onPointerLockChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
    };
  }, [gl.domElement, switchWeapon, triggerReload, throwGrenade]);

  // Track death -> start 3s respawn countdown in bot mode
  useEffect(() => {
    if (!localAlive && phase === "playing") {
      respawnAtRef.current = performance.now() + 3000;
      mouseDownRef.current = false;
    }
  }, [localAlive, phase]);

  useFrame((state, rawDelta) => {
    const camera = state.camera;
    const store = useGameStore.getState();
    if (store.phase !== "playing" || !bodyRef.current) return;

    const delta = Math.min(rawDelta, 0.05);
    const now = performance.now();
    const rb = bodyRef.current;

    // 1. Handle Death / Respawn
    if (!store.localAlive) {
      if (store.mode === "bots") {
        const rem = Math.max(0, (respawnAtRef.current - now) / 1000);
        store.setRespawnCountdown(Math.ceil(rem));
        if (now >= respawnAtRef.current) {
          worldRuntime.pendingRespawnRequest = true;
        }
      } else {
        const rem = Math.max(0, (respawnAtRef.current - now) / 1000);
        store.setRespawnCountdown(Math.ceil(rem));
      }

      if (worldRuntime.pendingRespawnRequest) {
        worldRuntime.pendingRespawnRequest = false;
        const sp = pickSpawn(store.localTeam);
        rb.setTranslation(
          { x: sp.position[0], y: sp.position[1], z: sp.position[2] },
          true
        );
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        yawRef.current = sp.yaw;
        pitchRef.current = 0;
        store.setLocalHp(100, false);
        store.setLocalAlive(true, null);
        store.refillAllAmmo();
        const ent = worldRuntime.entities.get(store.localId);
        if (ent) {
          ent.hp = 100;
          ent.alive = true;
        }
      }
      return;
    }

    // 2. Movement & Physics
    const pos = rb.translation();
    const curVel = rb.linvel();
    const keys = keysRef.current;
    const paused = store.pauseOpen;

    let moveF = 0;
    let moveR = 0;
    if (!paused) {
      if (keys["KeyW"] || keys["ArrowUp"]) moveF += 1;
      if (keys["KeyS"] || keys["ArrowDown"]) moveF -= 1;
      if (keys["KeyD"] || keys["ArrowRight"]) moveR += 1;
      if (keys["KeyA"] || keys["ArrowLeft"]) moveR -= 1;
    }

    const crouched = !paused && (keys["KeyC"] || keys["ControlLeft"]);
    const sprinting =
      !paused &&
      !crouched &&
      (keys["ShiftLeft"] || keys["ShiftRight"]) &&
      moveF > 0;
    const baseSpeed = crouched ? 4.4 : sprinting ? 10.6 : 7.6;

    _forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
    _right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));

    let wishX = _forward.x * moveF + _right.x * moveR;
    let wishZ = _forward.z * moveF + _right.z * moveR;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.001) {
      wishX = (wishX / wishLen) * baseSpeed;
      wishZ = (wishZ / wishLen) * baseSpeed;
    }

    // Grounded check via Rapier raycast
    const groundRay = new rapier.Ray(
      { x: pos.x, y: pos.y + 0.15, z: pos.z },
      { x: 0, y: -1, z: 0 }
    );
    const groundHit = world.castRay(
      groundRay,
      0.34,
      true,
      undefined,
      undefined,
      undefined,
      rb
    );
    const grounded = groundHit !== null;

    let nextVy = curVel.y;
    if (!paused && grounded && keys["Space"]) {
      nextVy = 9.2;
    }

    // Smooth acceleration/friction
    const accel = grounded ? 16 : 6;
    const vx = curVel.x + (wishX - curVel.x) * Math.min(1, delta * accel);
    const vz = curVel.z + (wishZ - curVel.z) * Math.min(1, delta * accel);
    rb.setLinvel({ x: vx, y: nextVy, z: vz }, true);

    const horizSpeed = Math.hypot(vx, vz);
    moveSpeedRef.current = horizSpeed;
    const isAds =
      rightMouseDownRef.current &&
      !paused &&
      !store.isReloading &&
      document.pointerLockElement === gl.domElement;
    worldRuntime.localAds = isAds;
    worldRuntime.localSpread = Math.min(
      0.045,
      horizSpeed * 0.0022 + recoilKickRef.current * 0.16
    ) * (isAds ? 0.5 : 1);

    // Smooth ADS FOV zoom
    if (camera instanceof THREE.PerspectiveCamera) {
      const baseFov = store.fov;
      const targetFov = isAds
        ? Math.max(42, baseFov * 0.72)
        : sprinting
          ? Math.min(115, baseFov + 5)
          : baseFov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, delta * 12);
        camera.updateProjectionMatrix();
      }
    }

    // 3. Camera & Recoil Recovery
    recoilPitchRef.current = Math.max(
      0,
      recoilPitchRef.current - delta * 0.24
    );
    recoilKickRef.current = Math.max(0, recoilKickRef.current - delta * 0.35);

    const eyeY = pos.y + (crouched ? 1.05 : 1.56);

    // Distance-attenuated explosion trauma shake
    let shakeX = 0;
    let shakeY = 0;
    let shakeRoll = 0;
    if (worldRuntime.explosionShakeIntensity > 0.005) {
      const ageShake = (now - worldRuntime.explosionShakeAt) / 450;
      if (ageShake >= 1) {
        worldRuntime.explosionShakeIntensity = 0;
      } else {
        const amp = worldRuntime.explosionShakeIntensity * (1 - ageShake);
        shakeX = Math.sin(now * 0.075) * 0.08 * amp;
        shakeY = Math.cos(now * 0.095) * 0.09 * amp;
        shakeRoll = Math.sin(now * 0.065) * 0.045 * amp;
      }
    }

    camera.position.set(pos.x + shakeX, eyeY + shakeY, pos.z);
    _euler.set(
      Math.max(
        -1.45,
        Math.min(1.45, pitchRef.current + recoilPitchRef.current + shakeY * 0.4)
      ),
      yawRef.current + shakeX * 0.35,
      shakeRoll,
      "YXZ"
    );
    camera.quaternion.setFromEuler(_euler);

    // Sync weapon viewmodel in the exact same frame as camera update to prevent sprint flicker
    if (weaponRootRef.current) {
      weaponRootRef.current.position.copy(camera.position);
      weaponRootRef.current.quaternion.copy(camera.quaternion);
      weaponRootRef.current.updateMatrixWorld(true);
    }

    worldRuntime.localPosition = [pos.x, pos.y, pos.z];
    worldRuntime.localYaw = yawRef.current;
    worldRuntime.localPitch = pitchRef.current;

    // 4. Reload Progress
    const weaponId = store.selectedWeapon;
    const weapon = WEAPONS[weaponId];
    if (store.isReloading) {
      const elapsed = now - reloadStartRef.current;
      const prog = Math.min(1, elapsed / weapon.reloadTimeMs);
      store.setReloadState(true, prog);
      if (prog >= 1) {
        store.finishReload(weaponId);
      }
    }

    // 5. Firing (Hitscan via Rapier)
    let firedThisFrame = false;
    const locked = document.pointerLockElement === gl.domElement;
    if (
      locked &&
      !paused &&
      !store.isReloading &&
      mouseDownRef.current &&
      (weapon.automatic || !semiFiredRef.current)
    ) {
      if (now - lastFireAtRef.current >= weapon.fireRateMs) {
        if (store.ammo[weaponId] > 0) {
          lastFireAtRef.current = now;
          semiFiredRef.current = true;
          firedThisFrame = true;
          store.consumeAmmo(weaponId);
          soundEngine.playShot(weaponId, 1);

          recoilPitchRef.current = Math.min(
            0.22,
            recoilPitchRef.current + weapon.recoilKick
          );
          recoilKickRef.current = Math.min(0.12, recoilKickRef.current + 0.06);

          _lookDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
          const eyeOrigin: Vec3Tuple = [
            camera.position.x,
            camera.position.y,
            camera.position.z,
          ];
          const muzzleOrigin: Vec3Tuple = [
            eyeOrigin[0] + _right.x * 0.18 + _lookDir.x * 0.45,
            eyeOrigin[1] - 0.14 + _lookDir.y * 0.45,
            eyeOrigin[2] + _right.z * 0.18 + _lookDir.z * 0.45,
          ];

          // Eject spinning brass shell casing from receiver right port
          pushShellCasing(
            [
              eyeOrigin[0] + _right.x * 0.24 + _lookDir.x * 0.28,
              eyeOrigin[1] - 0.14 + _lookDir.y * 0.28,
              eyeOrigin[2] + _right.z * 0.24 + _lookDir.z * 0.28,
            ],
            [
              _right.x * (2.6 + Math.random() * 1.1) + vx * 0.3,
              2.2 + Math.random() * 0.8,
              _right.z * (2.6 + Math.random() * 1.1) + vz * 0.3,
            ]
          );

          let anyHit = false;
          let anyHeadshot = false;
          let anyKill = false;

          for (let p = 0; p < weapon.pellets; p++) {
            const totalSpread =
              (weapon.spread +
                (horizSpeed > 1 ? weapon.moveSpreadBonus : 0)) *
              (isAds ? 0.45 : 1);
            const shotDir: Vec3Tuple = [
              _lookDir.x + (Math.random() - 0.5) * totalSpread * 2,
              _lookDir.y + (Math.random() - 0.5) * totalSpread * 2,
              _lookDir.z + (Math.random() - 0.5) * totalSpread * 2,
            ];

            const hit = castCombatRay(
              world,
              rapier.Ray,
              eyeOrigin,
              shotDir,
              weapon.range,
              store.localId,
              store.localTeam,
              rb
            );

            const endPt: Vec3Tuple = hit
              ? hit.hitPoint
              : [
                  eyeOrigin[0] + shotDir[0] * weapon.range,
                  eyeOrigin[1] + shotDir[1] * weapon.range,
                  eyeOrigin[2] + shotDir[2] * weapon.range,
                ];

            pushTracer({
              from: muzzleOrigin,
              to: endPt,
              color: weapon.tracerColor,
              width: weapon.tracerWidth,
            });

            if (store.mode === "multiplayer") {
              networkManager.sendShot(weaponId, muzzleOrigin, endPt);
            }

            if (hit) {
              pushImpact({
                position: hit.hitPoint,
                normal: hit.normal,
                color: hit.targetKind === "combatant" ? "#ef4444" : "#cbd5e1",
                isHit: hit.targetKind === "combatant",
                headshot: hit.headshot,
              });

              if (hit.targetKind === "combatant" && hit.targetId) {
                anyHit = true;
                if (hit.headshot) anyHeadshot = true;
                const dmg = Math.round(
                  weapon.damage *
                    (hit.headshot ? weapon.headshotMultiplier : 1)
                );

                if (hit.targetIsBot) {
                  const isHost =
                    store.mode === "bots" ||
                    store.roomState?.hostId === store.localId;
                  if (isHost) {
                    const res = onLocalHitBot({
                      targetId: hit.targetId,
                      damage: dmg,
                      headshot: hit.headshot,
                      weaponId,
                    });
                    if (res.killed) anyKill = true;
                  } else {
                    networkManager.reportHit({
                      targetId: hit.targetId,
                      targetIsBot: true,
                      damage: dmg,
                      headshot: hit.headshot,
                      weaponId,
                    });
                  }
                } else if (store.mode === "multiplayer") {
                  networkManager.reportHit({
                    targetId: hit.targetId,
                    targetIsBot: false,
                    damage: dmg,
                    headshot: hit.headshot,
                    weaponId,
                  });
                }
              }
            }
          }

          if (anyHit) {
            store.triggerHitmarker(anyHeadshot, anyKill);
            soundEngine.playHitmarker(anyHeadshot);
            if (anyKill) soundEngine.playKillConfirm();
          }

          if (store.ammo[weaponId] - 1 <= 0) {
            triggerReload();
          }
        } else {
          triggerReload();
        }
      }
    }

    // 6. Pickups check
    for (const pickup of ARENA_PICKUPS) {
      const readyAt = worldRuntime.pickupCooldowns.get(pickup.id) ?? 0;
      if (now < readyAt) continue;
      const dist = Math.hypot(
        pos.x - pickup.position[0],
        pos.z - pickup.position[2]
      );
      if (dist < 1.8 && Math.abs(pos.y - pickup.position[1]) < 2.2) {
        if (pickup.type === "health" && store.localHp < 100) {
          const nextHp = Math.min(100, store.localHp + pickup.amount);
          store.setLocalHp(nextHp, false);
          worldRuntime.pickupCooldowns.set(pickup.id, now + 10000);
          soundEngine.playPickup();
          if (store.mode === "multiplayer") {
            networkManager.sendHealPickup(pickup.amount);
          }
        } else if (pickup.type === "ammo") {
          store.refillAllAmmo();
          worldRuntime.pickupCooldowns.set(pickup.id, now + 12000);
          soundEngine.playPickup();
        }
      }
    }

    // 7. Update worldRuntime entity & relay MP state
    const localEnt = worldRuntime.entities.get(store.localId);
    if (localEnt) {
      localEnt.position = [pos.x, pos.y, pos.z];
      localEnt.yaw = yawRef.current;
      localEnt.pitch = pitchRef.current;
      localEnt.velocity = [vx, nextVy, vz];
      localEnt.hp = store.localHp;
      localEnt.alive = store.localAlive;
      localEnt.weaponId = weaponId;
      localEnt.crouched = crouched;
      localEnt.firing = firedThisFrame;
    }

    if (mode === "multiplayer" && now - lastNetSyncRef.current >= 45) {
      lastNetSyncRef.current = now;
      networkManager.sendPlayerState({
        position: [pos.x, pos.y, pos.z],
        yaw: yawRef.current,
        pitch: pitchRef.current,
        velocity: [vx, nextVy, vz],
        crouched,
        weaponId,
        firing: firedThisFrame,
      });
    }
  });

  return (
    <>
      <RigidBody
        ref={bodyRef}
        type="dynamic"
        position={[0, 1.5, -31]}
        enabledRotations={[false, false, false]}
        linearDamping={0.35}
        mass={1}
        userData={{
          kind: "combatant",
          id: localId,
          team: localTeam,
          isBot: false,
          name: playerName,
        }}
      >
        <CapsuleCollider args={[0.52, 0.38]} position={[0, 0.9, 0]} />
      </RigidBody>
      <WeaponViewmodel
        recoilKickRef={recoilKickRef}
        moveSpeedRef={moveSpeedRef}
        externalRootRef={weaponRootRef}
      />
    </>
  );
}
