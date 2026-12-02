"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Crosshair,
  Flame,
  LogOut,
  RotateCcw,
  Settings,
  Shield,
  Skull,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { WEAPON_LIST, WEAPONS } from "@/game/config/weapons";
import { networkManager } from "@/game/net/NetworkManager";
import { useGameStore, worldRuntime } from "@/game/state/useGameStore";
import type { ScoreboardEntry, TeamId } from "@/game/types";
import { TacticalMinimap } from "./TacticalMinimap";

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ScoreboardTable({
  team,
  entries,
}: {
  team: TeamId;
  entries: ScoreboardEntry[];
}) {
  const isAlpha = team === "alpha";
  const rows = entries.filter((e) => e.team === team);

  return (
    <div
      className={`clip-chamfer border p-4 ${
        isAlpha
          ? "border-sky-500/35 bg-slate-950/90"
          : "border-rose-500/35 bg-slate-950/90"
      }`}
    >
      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2 text-xs font-black uppercase tracking-widest">
        <span className={isAlpha ? "text-sky-400" : "text-rose-400"}>
          {team} Squad
        </span>
        <span className="font-mono text-[10px] text-slate-400">
          {rows.length} OPERATORS
        </span>
      </div>
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="text-[10px] font-mono uppercase text-slate-500">
            <th className="py-1.5">Callsign</th>
            <th className="py-1.5 text-center">K</th>
            <th className="py-1.5 text-center">D</th>
            <th className="py-1.5 text-right">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((r) => (
            <tr key={r.id} className="text-slate-200">
              <td className="py-1.5 font-bold flex items-center gap-1.5">
                {r.isBot && <Bot className="h-3.5 w-3.5 text-slate-400" />}
                <span>{r.name}</span>
              </td>
              <td className="py-1.5 text-center font-mono font-black text-emerald-300">
                {r.kills}
              </td>
              <td className="py-1.5 text-center font-mono text-slate-400">
                {r.deaths}
              </td>
              <td className="py-1.5 text-right font-mono text-[10px] font-bold">
                {r.alive ? (
                  <span className="text-emerald-400">ONLINE</span>
                ) : (
                  <span className="text-rose-400">KIA</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GameHUD() {
  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const localTeam = useGameStore((s) => s.localTeam);
  const scores = useGameStore((s) => s.scores);
  const targetKills = useGameStore((s) => s.targetKills);
  const timeRemaining = useGameStore((s) => s.timeRemaining);
  const localHp = useGameStore((s) => s.localHp);
  const localAlive = useGameStore((s) => s.localAlive);
  const respawnCountdown = useGameStore((s) => s.respawnCountdown);
  const lastKillerName = useGameStore((s) => s.lastKillerName);
  const selectedWeapon = useGameStore((s) => s.selectedWeapon);
  const ammo = useGameStore((s) => s.ammo);
  const reserveAmmo = useGameStore((s) => s.reserveAmmo);
  const grenades = useGameStore((s) => s.grenades);
  const isReloading = useGameStore((s) => s.isReloading);
  const reloadProgress = useGameStore((s) => s.reloadProgress);
  const hitmarker = useGameStore((s) => s.hitmarker);
  const killBanner = useGameStore((s) => s.killBanner);
  const damageFlashAt = useGameStore((s) => s.damageFlashAt);
  const killFeed = useGameStore((s) => s.killFeed);
  const scoreboard = useGameStore((s) => s.scoreboard);
  const pauseOpen = useGameStore((s) => s.pauseOpen);
  const pointerLocked = useGameStore((s) => s.pointerLocked);
  const tabScoreboardOpen = useGameStore((s) => s.tabScoreboardOpen);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const crosshairColor = useGameStore((s) => s.crosshairColor);
  const crosshairDynamic = useGameStore((s) => s.crosshairDynamic);
  const showMinimap = useGameStore((s) => s.showMinimap);
  const showKillFeed = useGameStore((s) => s.showKillFeed);
  const showFps = useGameStore((s) => s.showFps);
  const winner = useGameStore((s) => s.winner);

  const setMouseSensitivity = useGameStore((s) => s.setMouseSensitivity);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const startBotMatch = useGameStore((s) => s.startBotMatch);
  const returnToLobby = useGameStore((s) => s.returnToLobby);

  const [fps, setFps] = useState(60);
  const [hudSample, setHudSample] = useState({
    now: 0,
    spreadPx: 8,
    ads: false,
  });

  useEffect(() => {
    let frames = 0;
    let lastFpsSample = performance.now();
    let rafId = 0;

    const tickFps = () => {
      frames++;
      const now = performance.now();
      if (now - lastFpsSample >= 500) {
        setFps(Math.round((frames * 1000) / (now - lastFpsSample)));
        frames = 0;
        lastFpsSample = now;
      }
      rafId = requestAnimationFrame(tickFps);
    };
    rafId = requestAnimationFrame(tickFps);

    const id = setInterval(() => {
      const dynamic = useGameStore.getState().crosshairDynamic;
      setHudSample({
        now: performance.now(),
        spreadPx: dynamic ? Math.round(6 + worldRuntime.localSpread * 420) : 8,
        ads: worldRuntime.localAds,
      });
    }, 35);
    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(id);
    };
  }, []);

  if (phase === "lobby") return null;

  const weapon = WEAPONS[selectedWeapon];
  const showHitmarker = hitmarker && hudSample.now - hitmarker.at < 150;
  const showKillBanner = killBanner && hudSample.now - killBanner.at < 1700;
  const showDamageVignette =
    damageFlashAt > 0 && hudSample.now - damageFlashAt < 360;

  const alphaPct = Math.min(100, (scores.alpha / targetKills) * 100);
  const omegaPct = Math.min(100, (scores.omega / targetKills) * 100);
  const activeHpSegments = Math.ceil(localHp / 10);

  const resumeLock = () => {
    const canvas = document.querySelector("canvas");
    canvas?.requestPointerLock?.();
  };

  if (phase === "ended") {
    const isVictory = winner === localTeam;
    const isDraw = winner === "draw";
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-6 backdrop-blur-md">
        <div className="clip-chamfer hud-scanline w-full max-w-4xl border border-white/15 bg-slate-950/95 p-8 shadow-2xl text-white">
          <div className="flex flex-col items-center text-center">
            <Trophy
              className={`h-12 w-12 ${
                isDraw
                  ? "text-slate-300"
                  : isVictory
                    ? "text-amber-400"
                    : "text-rose-400"
              }`}
            />
            <h2 className="mt-2 text-5xl font-black italic uppercase tracking-tight">
              {isDraw ? "STALEMATE" : isVictory ? "VICTORY" : "DEFEAT"}
            </h2>
            <p className="mt-1 font-mono text-sm uppercase tracking-widest text-slate-400">
              ALPHA{" "}
              <span className="font-black text-sky-400">{scores.alpha}</span> —{" "}
              <span className="font-black text-rose-400">{scores.omega}</span>{" "}
              OMEGA
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <ScoreboardTable team="alpha" entries={scoreboard} />
            <ScoreboardTable team="omega" entries={scoreboard} />
          </div>

          <div className="mt-6 flex justify-center gap-4">
            {mode === "bots" && (
              <button
                type="button"
                onClick={startBotMatch}
                className="clip-chamfer-sm flex items-center gap-2 bg-sky-500 px-6 py-3 text-xs font-black uppercase tracking-widest text-slate-950 hover:bg-sky-400"
              >
                <RotateCcw className="h-4 w-4" />
                Redeploy
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (mode === "multiplayer") networkManager.leaveRoom();
                returnToLobby();
              }}
              className="clip-chamfer-sm flex items-center gap-2 border border-white/15 bg-slate-900 px-6 py-3 text-xs font-bold uppercase tracking-widest text-white hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" />
              Command Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none text-white">
      {/* Damage Vignette */}
      {showDamageVignette && (
        <div
          className="fixed inset-0"
          style={{
            boxShadow: "inset 0 0 130px rgba(244, 63, 94, 0.78)",
          }}
        />
      )}

      {/* TOP WINGED SCOREBOARD */}
      <div className="flex justify-center pt-3">
        <div className="flex items-start gap-1">
          {/* Alpha Wing */}
          <div className="clip-wing-left w-40 border-t-2 border-sky-400 bg-slate-950/85 px-4 py-1.5 backdrop-blur-md">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-sky-400">
                ALPHA
              </span>
              <span className="font-mono text-2xl font-black text-white">
                {scores.alpha}
              </span>
            </div>
            <div className="mt-1 h-1 bg-slate-800">
              <div
                className="h-full bg-sky-400 transition-all duration-300"
                style={{ width: `${alphaPct}%` }}
              />
            </div>
          </div>

          {/* Center Match Clock */}
          <div className="clip-chamfer-sm border border-white/15 bg-slate-950/90 px-5 py-1.5 text-center backdrop-blur-md">
            <div className="font-mono text-xl font-black tracking-wider text-white">
              {formatClock(timeRemaining)}
            </div>
            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
              TDM • {targetKills}
            </div>
          </div>

          {/* Omega Wing */}
          <div className="clip-wing-right w-40 border-t-2 border-rose-500 bg-slate-950/85 px-4 py-1.5 backdrop-blur-md">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-2xl font-black text-white">
                {scores.omega}
              </span>
              <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">
                OMEGA
              </span>
            </div>
            <div className="mt-1 h-1 bg-slate-800">
              <div
                className="ml-auto h-full bg-rose-500 transition-all duration-300"
                style={{ width: `${omegaPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Elimination Banner */}
      {showKillBanner && killBanner && (
        <div className="fixed left-1/2 top-24 -translate-x-1/2">
          <div className="clip-chamfer-sm flex items-center gap-2 border border-amber-400/50 bg-slate-950/90 px-5 py-1.5 shadow-[0_0_24px_rgba(251,191,36,0.3)] backdrop-blur-md">
            <Skull className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-black uppercase tracking-widest text-white">
              ELIMINATED{" "}
              <span className="text-amber-300">{killBanner.victimName}</span>
            </span>
            {killBanner.headshot && (
              <span className="bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-950">
                HEADSHOT
              </span>
            )}
          </div>
        </div>
      )}

      {/* Top-Left Live FPS Telemetry */}
      {showFps && (
        <div className="fixed left-4 top-4 clip-chamfer-sm border border-white/15 bg-slate-950/80 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300 backdrop-blur-md">
          FPS <span className="text-white">{fps}</span>
        </div>
      )}

      {/* Top-Right Kill Feed */}
      {showKillFeed && (
        <div className="fixed right-4 top-4 flex flex-col items-end gap-1">
          {killFeed.map((item) => (
          <div
            key={item.id}
            className="clip-chamfer-sm flex items-center gap-2 border-r-2 border-white/25 bg-slate-950/80 px-3 py-1 text-xs backdrop-blur-md"
          >
            <span
              className={`font-black ${
                item.attackerTeam === "alpha"
                  ? "text-sky-400"
                  : "text-rose-400"
              }`}
            >
              {item.attackerName}
            </span>
            <span className="bg-white/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-200">
              {item.weaponId === "grenade"
                ? "FRAG"
                : WEAPONS[item.weaponId].shortName}
              {item.headshot ? " ⌖" : ""}
            </span>
            <span
              className={`font-black ${
                item.victimTeam === "alpha" ? "text-sky-400" : "text-rose-400"
              }`}
            >
              {item.victimName}
            </span>
          </div>
        ))}
        </div>
      )}

      {/* Dynamic Spread Crosshair + Hitmarker + Circular Reload */}
      {localAlive && pointerLocked && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative flex items-center justify-center">
            {(!hudSample.ads || !crosshairDynamic) && (
              <>
                <span
                  className="absolute h-2.5 w-[2px] shadow-[0_0_2px_rgba(0,0,0,0.95)]"
                  style={{
                    backgroundColor: crosshairColor,
                    transform: `translateY(-${hudSample.spreadPx}px)`,
                  }}
                />
                <span
                  className="absolute h-2.5 w-[2px] shadow-[0_0_2px_rgba(0,0,0,0.95)]"
                  style={{
                    backgroundColor: crosshairColor,
                    transform: `translateY(${hudSample.spreadPx}px)`,
                  }}
                />
                <span
                  className="absolute h-[2px] w-2.5 shadow-[0_0_2px_rgba(0,0,0,0.95)]"
                  style={{
                    backgroundColor: crosshairColor,
                    transform: `translateX(-${hudSample.spreadPx}px)`,
                  }}
                />
                <span
                  className="absolute h-[2px] w-2.5 shadow-[0_0_2px_rgba(0,0,0,0.95)]"
                  style={{
                    backgroundColor: crosshairColor,
                    transform: `translateX(${hudSample.spreadPx}px)`,
                  }}
                />
              </>
            )}

            <span className="h-1.5 w-1.5 rounded-full bg-red-500 shadow-[0_0_3px_rgba(0,0,0,0.9)]" />

            {isReloading && (
              <svg className="absolute h-10 w-10 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="rgba(255,255,255,0.15)"
                  strokeWidth="2.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2.5"
                  strokeDasharray="88"
                  strokeDashoffset={88 * (1 - reloadProgress)}
                />
              </svg>
            )}

            {showHitmarker && hitmarker && (
              <div
                className="absolute flex items-center justify-center"
                style={{
                  color: hitmarker.headshot
                    ? "#facc15"
                    : hitmarker.killed
                      ? "#fb7185"
                      : "#ffffff",
                }}
              >
                <span className="absolute h-5 w-0.5 rotate-45 bg-current" />
                <span className="absolute h-5 w-0.5 -rotate-45 bg-current" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Respawn Screen */}
      {!localAlive && (
        <div className="fixed inset-0 flex items-center justify-center bg-rose-950/35 backdrop-blur-[2px]">
          <div className="clip-chamfer border border-rose-500/50 bg-slate-950/90 px-10 py-6 text-center shadow-2xl">
            <Skull className="mx-auto h-10 w-10 text-rose-400" />
            <div className="mt-2 text-2xl font-black italic uppercase tracking-wider text-rose-300">
              Eliminated by {lastKillerName || "Enemy"}
            </div>
            <div className="mt-1 font-mono text-xs uppercase tracking-widest text-slate-300">
              Redeploying in{" "}
              <span className="font-black text-white">
                {respawnCountdown}s
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Left: Minimap + Segmented Armor/HP */}
      <div className="fixed bottom-4 left-4 flex flex-col gap-2.5">
        {showMinimap && <TacticalMinimap />}
        <div className="clip-chamfer-sm w-64 border border-white/15 bg-slate-950/85 p-3 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-300">
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              EXO-VITALS
            </span>
            <span className="font-mono text-xl font-black text-white">
              {localHp}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-10 gap-1">
            {Array.from({ length: 10 }).map((_, idx) => {
              const filled = idx < activeHpSegments;
              const barColor =
                localHp > 45
                  ? "bg-emerald-400"
                  : localHp > 22
                    ? "bg-amber-400"
                    : "bg-rose-500";
              return (
                <div
                  key={idx}
                  className={`h-2.5 transition-colors ${
                    filled ? barColor : "bg-slate-800"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom-Right: Weapon Telemetry & Hotbar */}
      <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2">
        <div className="clip-chamfer-sm border border-white/15 bg-slate-950/85 px-5 py-3 text-right backdrop-blur-md">
          <div className="flex items-center justify-end gap-2">
            {hudSample.ads && (
              <span className="bg-sky-500/20 px-1.5 py-0.5 font-mono text-[9px] font-black text-sky-300">
                ADS
              </span>
            )}
            <span
              className="text-[11px] font-black uppercase tracking-widest"
              style={{ color: weapon.tracerColor }}
            >
              {weapon.name}
            </span>
          </div>
          <div className="mt-0.5 flex items-baseline justify-end gap-1.5 font-mono">
            <span className="text-4xl font-black tracking-tight text-white">
              {ammo[selectedWeapon]}
            </span>
            <span className="text-sm font-bold text-slate-400">
              / {reserveAmmo[selectedWeapon]}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-end gap-2">
            <div
              className={`clip-chamfer-sm flex items-center gap-1 border px-2 py-0.5 font-mono text-[10px] font-black ${
                grenades > 0
                  ? "border-amber-400/40 bg-amber-500/20 text-amber-300"
                  : "border-white/10 bg-white/5 text-slate-500"
              }`}
            >
              <Flame className="h-3 w-3" />
              G:FRAG ×{grenades}
            </div>
            <div className="flex gap-1">
              {WEAPON_LIST.map((w) => (
                <div
                  key={w.id}
                  className={`clip-chamfer-sm px-2.5 py-0.5 font-mono text-[10px] font-black ${
                    w.id === selectedWeapon
                      ? "bg-sky-500 text-slate-950"
                      : "bg-white/10 text-slate-400"
                  }`}
                >
                  {w.slot}:{w.shortName}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tab Scoreboard */}
      {tabScoreboardOpen && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950/65 p-6 backdrop-blur-sm">
          <div className="grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
            <ScoreboardTable team="alpha" entries={scoreboard} />
            <ScoreboardTable team="omega" entries={scoreboard} />
          </div>
        </div>
      )}

      {/* Pause / Pointer-Lock Overlay */}
      {(pauseOpen || !pointerLocked) && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="clip-chamfer hud-scanline w-full max-w-md border border-sky-400/30 bg-slate-950/95 p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-sky-400">
              <Crosshair className="h-3.5 w-3.5" />
              Tactical Standby
            </div>
            <h3 className="mt-1 text-2xl font-black italic uppercase">
              COMPOUND 07 TDM
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Deploy cursor lock to engage combat controls. Hold RMB for ADS.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between font-mono text-xs font-bold text-slate-300">
                  <span>MOUSE SENSITIVITY</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMouseSensitivity(
                          Math.max(0.2, +(mouseSensitivity - 0.1).toFixed(2))
                        )
                      }
                      className="h-6 w-6 rounded border border-white/15 bg-slate-900 text-xs font-black text-slate-200 hover:border-sky-400"
                    >
                      -
                    </button>
                    <span className="w-12 text-center text-sky-300">
                      {mouseSensitivity.toFixed(2)}x
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMouseSensitivity(
                          Math.min(3.0, +(mouseSensitivity + 0.1).toFixed(2))
                        )
                      }
                      className="h-6 w-6 rounded border border-white/15 bg-slate-900 text-xs font-black text-slate-200 hover:border-sky-400"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  value={mouseSensitivity}
                  onInput={(e) =>
                    setMouseSensitivity(
                      parseFloat((e.target as HTMLInputElement).value)
                    )
                  }
                  onChange={(e) =>
                    setMouseSensitivity(parseFloat(e.target.value))
                  }
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-sky-400"
                />
                <div className="mt-1.5 flex justify-between text-[10px] font-mono text-slate-400">
                  {[0.5, 1.0, 1.5, 2.0].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMouseSensitivity(preset)}
                      className={`px-1.5 py-0.5 rounded border ${
                        Math.abs(mouseSensitivity - preset) < 0.03
                          ? "border-sky-400 bg-sky-500/20 text-sky-300"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      {preset.toFixed(1)}x
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="clip-chamfer-sm flex w-full items-center justify-between border border-white/10 bg-slate-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-200 hover:border-white/30"
              >
                <span>Combat Audio</span>
                {soundEnabled ? (
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Volume2 className="h-4 w-4" /> ACTIVE
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-slate-400">
                    <VolumeX className="h-4 w-4" /> MUTED
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="clip-chamfer-sm flex w-full items-center justify-center gap-2 border border-amber-400/40 bg-amber-500/15 py-2.5 text-xs font-black uppercase tracking-widest text-amber-300 hover:bg-amber-500/25"
              >
                <Settings className="h-4 w-4" />
                Open Full Settings
              </button>

              <button
                type="button"
                onClick={resumeLock}
                className="clip-chamfer w-full bg-gradient-to-r from-sky-500 to-cyan-400 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.35)] hover:brightness-110"
              >
                Click To Resume Combat
              </button>

              <button
                type="button"
                onClick={() => {
                  if (mode === "multiplayer") networkManager.leaveRoom();
                  returnToLobby();
                }}
                className="clip-chamfer-sm w-full border border-rose-500/35 bg-rose-500/10 py-2.5 text-xs font-bold uppercase tracking-widest text-rose-300 hover:bg-rose-500/20"
              >
                Abort To Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
