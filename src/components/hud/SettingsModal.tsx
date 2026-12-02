"use client";

import { useState } from "react";
import {
  Crosshair,
  Monitor,
  Mouse,
  RotateCcw,
  Sliders,
  Volume2,
  X,
} from "lucide-react";
import { useGameStore } from "@/game/state/useGameStore";

type SettingsTab = "controls" | "graphics" | "audio" | "hud";

const CROSSHAIR_COLORS = [
  { label: "White", value: "#ffffff" },
  { label: "Red", value: "#ef4444" },
  { label: "Emerald", value: "#10b981" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Cyan", value: "#38bdf8" },
];

const KEYBIND_LIST = [
  ["Move", "W A S D"],
  ["Sprint / Crouch", "Shift / C or Ctrl"],
  ["Jump", "Space"],
  ["Fire / ADS", "LMB / RMB"],
  ["Reload", "R"],
  ["Throw Frag Grenade", "G"],
  ["Switch Weapon", "1 – 4 or Mouse Wheel"],
  ["Scoreboard / Pause", "Tab / Esc"],
];

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border border-white/10 bg-slate-900/75 px-4 py-3 clip-chamfer-sm">
      <div>
        <div className="text-xs font-black uppercase tracking-wider text-white">
          {label}
        </div>
        {description && (
          <div className="mt-0.5 text-[11px] text-slate-400">{description}</div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onToggle(!checked)}
        className={`clip-chamfer-sm min-w-[74px] border px-3 py-1.5 font-mono text-xs font-black uppercase transition ${
          checked
            ? "border-amber-400 bg-amber-500 text-slate-950"
            : "border-white/15 bg-slate-950 text-slate-400 hover:border-white/30"
        }`}
      >
        {checked ? "ON" : "OFF"}
      </button>
    </div>
  );
}

export function SettingsModal() {
  const [tab, setTab] = useState<SettingsTab>("controls");

  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const adsSensitivityMultiplier = useGameStore(
    (s) => s.adsSensitivityMultiplier
  );
  const invertY = useGameStore((s) => s.invertY);
  const fov = useGameStore((s) => s.fov);
  const renderScale = useGameStore((s) => s.renderScale);
  const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const masterVolume = useGameStore((s) => s.masterVolume);
  const crosshairColor = useGameStore((s) => s.crosshairColor);
  const crosshairDynamic = useGameStore((s) => s.crosshairDynamic);
  const showMinimap = useGameStore((s) => s.showMinimap);
  const showKillFeed = useGameStore((s) => s.showKillFeed);
  const showFps = useGameStore((s) => s.showFps);

  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setMouseSensitivity = useGameStore((s) => s.setMouseSensitivity);
  const setAdsSensitivityMultiplier = useGameStore(
    (s) => s.setAdsSensitivityMultiplier
  );
  const setInvertY = useGameStore((s) => s.setInvertY);
  const setFov = useGameStore((s) => s.setFov);
  const setRenderScale = useGameStore((s) => s.setRenderScale);
  const setShadowsEnabled = useGameStore((s) => s.setShadowsEnabled);
  const setSoundEnabled = useGameStore((s) => s.setSoundEnabled);
  const setMasterVolume = useGameStore((s) => s.setMasterVolume);
  const setCrosshairColor = useGameStore((s) => s.setCrosshairColor);
  const setCrosshairDynamic = useGameStore((s) => s.setCrosshairDynamic);
  const setShowMinimap = useGameStore((s) => s.setShowMinimap);
  const setShowKillFeed = useGameStore((s) => s.setShowKillFeed);
  const setShowFps = useGameStore((s) => s.setShowFps);
  const resetSettings = useGameStore((s) => s.resetSettings);

  if (!settingsOpen) return null;

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
    >
      <div className="clip-chamfer hud-scanline flex max-h-[90vh] w-full max-w-3xl flex-col border border-amber-400/35 bg-slate-950/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="clip-chamfer-sm flex h-9 w-9 items-center justify-center bg-amber-500 text-slate-950">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-black italic uppercase tracking-wider text-white">
                System Settings
              </h2>
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                Changes save automatically to local profile
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="clip-chamfer-sm flex h-8 w-8 items-center justify-center border border-white/15 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-white"
            aria-label="Close Settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-white/10 bg-slate-900/60 px-6 py-2.5">
          {(
            [
              { id: "controls", label: "Controls", icon: Mouse },
              { id: "graphics", label: "Graphics", icon: Monitor },
              { id: "audio", label: "Audio", icon: Volume2 },
              { id: "hud", label: "Crosshair & HUD", icon: Crosshair },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`clip-chamfer-sm flex items-center justify-center gap-2 border py-2 text-[11px] font-black uppercase tracking-wider transition ${
                tab === id
                  ? "border-amber-400 bg-amber-500/20 text-amber-300"
                  : "border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/25 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {tab === "controls" && (
            <>
              <div className="border border-white/10 bg-slate-900/75 p-4 clip-chamfer-sm">
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span className="uppercase text-white">
                    Mouse Look Sensitivity
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMouseSensitivity(
                          Math.max(0.2, +(mouseSensitivity - 0.1).toFixed(2))
                        )
                      }
                      className="h-6 w-6 rounded border border-white/15 bg-slate-950 text-xs font-black hover:border-amber-400"
                    >
                      -
                    </button>
                    <span className="w-14 text-center text-amber-300">
                      {mouseSensitivity.toFixed(2)}x
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMouseSensitivity(
                          Math.min(3.0, +(mouseSensitivity + 0.1).toFixed(2))
                        )
                      }
                      className="h-6 w-6 rounded border border-white/15 bg-slate-950 text-xs font-black hover:border-amber-400"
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
                  className="mt-2.5 h-2 w-full appearance-none rounded-lg bg-slate-800 accent-amber-400"
                />
                <div className="mt-2 flex gap-2 font-mono text-[10px]">
                  {[0.5, 1.0, 1.5, 2.0].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setMouseSensitivity(p)}
                      className={`rounded border px-2 py-0.5 ${
                        Math.abs(mouseSensitivity - p) < 0.03
                          ? "border-amber-400 bg-amber-500/20 text-amber-300"
                          : "border-white/10 text-slate-400 hover:border-white/30"
                      }`}
                    >
                      {p.toFixed(1)}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-white/10 bg-slate-900/75 p-4 clip-chamfer-sm">
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span className="uppercase text-white">
                    ADS Sensitivity Multiplier
                  </span>
                  <span className="text-amber-300">
                    {adsSensitivityMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={1.2}
                  step={0.05}
                  value={adsSensitivityMultiplier}
                  onInput={(e) =>
                    setAdsSensitivityMultiplier(
                      parseFloat((e.target as HTMLInputElement).value)
                    )
                  }
                  onChange={(e) =>
                    setAdsSensitivityMultiplier(parseFloat(e.target.value))
                  }
                  className="mt-2.5 h-2 w-full appearance-none rounded-lg bg-slate-800 accent-amber-400"
                />
              </div>

              <ToggleRow
                label="Invert Mouse Y-Axis"
                description="Reverses vertical camera pitch direction."
                checked={invertY}
                onToggle={setInvertY}
              />

              {/* Keybind Reference */}
              <div className="border border-white/10 bg-slate-900/55 p-4 clip-chamfer-sm">
                <div className="mb-2.5 text-[11px] font-black uppercase tracking-widest text-slate-300">
                  Combat Keybindings
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {KEYBIND_LIST.map(([action, key]) => (
                    <div
                      key={action}
                      className="flex items-center justify-between border-b border-white/5 pb-1.5 text-xs"
                    >
                      <span className="text-slate-400">{action}</span>
                      <span className="rounded bg-slate-950 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300 border border-white/10">
                        {key}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "graphics" && (
            <>
              <div className="border border-white/10 bg-slate-900/75 p-4 clip-chamfer-sm">
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span className="uppercase text-white">
                    Field of View (FOV)
                  </span>
                  <span className="text-amber-300">{fov}°</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={105}
                  step={1}
                  value={fov}
                  onInput={(e) =>
                    setFov(parseInt((e.target as HTMLInputElement).value, 10))
                  }
                  onChange={(e) => setFov(parseInt(e.target.value, 10))}
                  className="mt-2.5 h-2 w-full appearance-none rounded-lg bg-slate-800 accent-amber-400"
                />
              </div>

              <div className="border border-white/10 bg-slate-900/75 p-4 clip-chamfer-sm">
                <div className="text-xs font-black uppercase tracking-wider text-white">
                  Render Resolution Scale (DPR)
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Lower values boost FPS on integrated GPUs.
                </p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {[
                    { label: "Performance", val: 0.75 },
                    { label: "Standard", val: 1.0 },
                    { label: "High", val: 1.5 },
                    { label: "Ultra", val: 2.0 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setRenderScale(opt.val)}
                      className={`clip-chamfer-sm border py-2 font-mono text-[11px] font-black uppercase transition ${
                        Math.abs(renderScale - opt.val) < 0.05
                          ? "border-amber-400 bg-amber-500 text-slate-950"
                          : "border-white/10 bg-slate-950 text-slate-300 hover:border-white/30"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <ToggleRow
                label="Dynamic Sunlight Shadows"
                description="High-resolution real-time shadow casting across Compound 07."
                checked={shadowsEnabled}
                onToggle={setShadowsEnabled}
              />

              <ToggleRow
                label="Show Live FPS Counter"
                description="Displays real-time frame rate in the top-left HUD."
                checked={showFps}
                onToggle={setShowFps}
              />
            </>
          )}

          {tab === "audio" && (
            <>
              <ToggleRow
                label="Combat Audio Synthesizer"
                description="Enables weapon fire, explosions, reloads, and hitmarker audio."
                checked={soundEnabled}
                onToggle={setSoundEnabled}
              />

              <div className="border border-white/10 bg-slate-900/75 p-4 clip-chamfer-sm">
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span className="uppercase text-white">Master Volume</span>
                  <span className="text-amber-300">
                    {Math.round(masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={masterVolume}
                  onInput={(e) =>
                    setMasterVolume(
                      parseFloat((e.target as HTMLInputElement).value)
                    )
                  }
                  onChange={(e) =>
                    setMasterVolume(parseFloat(e.target.value))
                  }
                  className="mt-2.5 h-2 w-full appearance-none rounded-lg bg-slate-800 accent-amber-400"
                />
              </div>
            </>
          )}

          {tab === "hud" && (
            <>
              <div className="border border-white/10 bg-slate-900/75 p-4 clip-chamfer-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-black uppercase tracking-wider text-white">
                      Crosshair Color
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Select high-contrast reticle color for daylight visibility.
                    </div>
                  </div>
                  {/* Live Crosshair Preview */}
                  <div className="relative flex h-12 w-12 items-center justify-center rounded border border-white/15 bg-slate-700/70">
                    <span
                      className="absolute h-2 w-[2px] -translate-y-2.5"
                      style={{ backgroundColor: crosshairColor }}
                    />
                    <span
                      className="absolute h-2 w-[2px] translate-y-2.5"
                      style={{ backgroundColor: crosshairColor }}
                    />
                    <span
                      className="absolute h-[2px] w-2 -translate-x-2.5"
                      style={{ backgroundColor: crosshairColor }}
                    />
                    <span
                      className="absolute h-[2px] w-2 translate-x-2.5"
                      style={{ backgroundColor: crosshairColor }}
                    />
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {CROSSHAIR_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setCrosshairColor(c.value)}
                      className={`clip-chamfer-sm flex items-center gap-2 border px-3 py-1.5 text-xs font-bold transition ${
                        crosshairColor === c.value
                          ? "border-amber-400 bg-amber-500/20 text-white"
                          : "border-white/10 bg-slate-950 text-slate-400 hover:border-white/30"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/40"
                        style={{ backgroundColor: c.value }}
                      />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <ToggleRow
                label="Dynamic Crosshair Spread"
                description="Expands crosshair ticks while moving or firing."
                checked={crosshairDynamic}
                onToggle={setCrosshairDynamic}
              />

              <ToggleRow
                label="Show Tactical Minimap"
                description="Displays compound layout, allies, and nearby firing enemies."
                checked={showMinimap}
                onToggle={setShowMinimap}
              />

              <ToggleRow
                label="Show Live Kill Feed"
                description="Displays recent eliminations and headshots in the top-right."
                checked={showKillFeed}
                onToggle={setShowKillFeed}
              />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-900/60 px-6 py-3.5">
          <button
            type="button"
            onClick={resetSettings}
            className="clip-chamfer-sm flex items-center gap-1.5 border border-white/15 bg-slate-950 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:border-rose-400 hover:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="clip-chamfer-sm bg-amber-500 px-6 py-2 text-xs font-black uppercase tracking-widest text-slate-950 hover:bg-amber-400"
          >
            Apply &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
}
