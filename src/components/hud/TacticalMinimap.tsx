"use client";

import { useEffect, useRef } from "react";
import { ARENA_BOXES, ARENA_HALF_SIZE } from "@/game/config/arena";
import { useGameStore, worldRuntime } from "@/game/state/useGameStore";

export function TacticalMinimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localTeam = useGameStore((s) => s.localTeam);
  const localId = useGameStore((s) => s.localId);

  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const size = canvas.width;
          const half = size / 2;
          const scale = (size - 14) / (ARENA_HALF_SIZE * 2);
          const now = performance.now();

          ctx.clearRect(0, 0, size, size);
          ctx.fillStyle = "rgba(5, 9, 20, 0.9)";
          ctx.fillRect(0, 0, size, size);

          // Tactical concentric range rings
          ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(half, half, size * 0.22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(half, half, size * 0.42, 0, Math.PI * 2);
          ctx.stroke();

          // Cross axes
          ctx.beginPath();
          ctx.moveTo(half, 6);
          ctx.lineTo(half, size - 6);
          ctx.moveTo(6, half);
          ctx.lineTo(size - 6, half);
          ctx.stroke();

          // Arena cover blocks
          ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
          for (const b of ARENA_BOXES) {
            if (b.isWall) continue;
            const x = half + (b.position[0] - b.size[0] / 2) * scale;
            const y = half + (b.position[2] - b.size[2] / 2) * scale;
            ctx.fillRect(x, y, b.size[0] * scale, b.size[2] * scale);
          }

          // Combatants
          for (const ent of worldRuntime.entities.values()) {
            if (!ent.alive || ent.id === localId) continue;
            const isAlly = ent.team === localTeam;
            const dist = Math.hypot(
              ent.position[0] - worldRuntime.localPosition[0],
              ent.position[2] - worldRuntime.localPosition[2]
            );
            const recentlyFired = now - ent.lastFireAt < 1800 || ent.firing;
            if (!isAlly && !recentlyFired && dist > 18) continue;

            const px = half + ent.position[0] * scale;
            const py = half + ent.position[2] * scale;
            ctx.beginPath();
            ctx.arc(px, py, isAlly ? 3.2 : 3.6, 0, Math.PI * 2);
            ctx.fillStyle = isAlly ? "#38bdf8" : "#fb7185";
            ctx.fill();
          }

          // Local player FOV cone + arrow
          const lx = half + worldRuntime.localPosition[0] * scale;
          const ly = half + worldRuntime.localPosition[2] * scale;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(-worldRuntime.localYaw);

          // Vision cone
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 22, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
          ctx.closePath();
          ctx.fillStyle = "rgba(250, 204, 21, 0.14)";
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(4.5, 4.5);
          ctx.lineTo(0, 2);
          ctx.lineTo(-4.5, 4.5);
          ctx.closePath();
          ctx.fillStyle = "#facc15";
          ctx.fill();
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [localId, localTeam]);

  return (
    <div className="clip-chamfer-sm relative w-fit border border-sky-400/25 bg-slate-950/85 p-1.5 backdrop-blur-md shadow-[0_0_24px_rgba(0,0,0,0.65)]">
      <div className="mb-1 flex items-center justify-between px-1 text-[9px] font-mono font-bold uppercase tracking-widest text-amber-300/90">
        <span>TAC-MAP // C-07</span>
        <span>N</span>
      </div>
      <canvas
        ref={canvasRef}
        width={136}
        height={136}
        className="block border border-white/10"
      />
    </div>
  );
}
