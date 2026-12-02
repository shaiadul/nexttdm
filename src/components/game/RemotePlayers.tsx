"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import * as THREE from "three";
import { useGameStore, worldRuntime } from "@/game/state/useGameStore";
import type { LobbyPlayer, TeamId } from "@/game/types";
import { CombatantModel } from "./CombatantModel";

const _targetVec = new THREE.Vector3();

function RemotePlayerUnit({
  player,
  localTeam,
}: {
  player: LobbyPlayer;
  localTeam: TeamId;
}) {
  const rbRef = useRef<RapierRigidBody>(null);
  const groupRef = useRef<THREE.Group>(null);
  const smoothPos = useRef(new THREE.Vector3(0, 1.5, 0));
  const smoothYaw = useRef(0);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const live = worldRuntime.entities.get(player.id);
    if (!live || !rbRef.current || !groupRef.current) return;

    _targetVec.set(live.position[0], live.position[1], live.position[2]);
    smoothPos.current.lerp(_targetVec, Math.min(1, delta * 18));

    let diff = live.yaw - smoothYaw.current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    smoothYaw.current += diff * Math.min(1, delta * 18);

    const y = live.alive ? smoothPos.current.y : -40;
    rbRef.current.setNextKinematicTranslation({
      x: smoothPos.current.x,
      y,
      z: smoothPos.current.z,
    });

    groupRef.current.position.set(
      smoothPos.current.x,
      smoothPos.current.y,
      smoothPos.current.z
    );
    groupRef.current.rotation.y = smoothYaw.current;
  });

  return (
    <>
      <RigidBody
        ref={rbRef}
        type="kinematicPosition"
        position={[0, 1.5, 0]}
        userData={{
          kind: "combatant",
          id: player.id,
          team: player.team,
          isBot: false,
          name: player.name,
        }}
      >
        <CapsuleCollider args={[0.52, 0.38]} position={[0, 0.9, 0]} />
      </RigidBody>
      <group ref={groupRef}>
        <CombatantModel
          entityId={player.id}
          team={player.team}
          initialWeaponId={player.weaponId}
          isEnemy={player.team !== localTeam}
        />
      </group>
    </>
  );
}

export function RemotePlayers() {
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const roomState = useGameStore((s) => s.roomState);
  const localId = useGameStore((s) => s.localId);
  const localTeam = useGameStore((s) => s.localTeam);

  if (mode !== "multiplayer" || phase !== "playing" || !roomState) {
    return null;
  }

  const remoteHumans = roomState.players.filter((p) => p.id !== localId);

  return (
    <group>
      {remoteHumans.map((p) => (
        <RemotePlayerUnit key={p.id} player={p} localTeam={localTeam} />
      ))}
    </group>
  );
}
