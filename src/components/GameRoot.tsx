"use client";

import dynamic from "next/dynamic";
import { useGameStore } from "@/game/state/useGameStore";
import { GameHUD } from "./hud/GameHUD";
import { MainMenu } from "./hud/MainMenu";

const GameCanvas = dynamic(
  () => import("./game/GameCanvas").then((mod) => mod.GameCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 flex items-center justify-center bg-[#070b14] text-sm font-semibold uppercase tracking-widest text-sky-400">
        Initializing 3D Engine &amp; Rapier WASM...
      </div>
    ),
  }
);

export function GameRoot() {
  const phase = useGameStore((s) => s.phase);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070b14]">
      <GameCanvas />
      {phase === "lobby" && <MainMenu />}
      <GameHUD />
    </main>
  );
}
