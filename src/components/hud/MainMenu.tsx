"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Crosshair,
  Globe,
  Play,
  Settings,
  Shield,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { WEAPON_LIST } from "@/game/config/weapons";
import { networkManager } from "@/game/net/NetworkManager";
import { useGameStore } from "@/game/state/useGameStore";
import type { BotDifficulty, WeaponId } from "@/game/types";

function WeaponSilhouette({ id, color }: { id: WeaponId; color: string }) {
  if (id === "smg") {
    return (
      <svg viewBox="0 0 120 36" className="h-7 w-24" fill="none">
        <path
          d="M14 14h58l8 4h22v4H78l-6 4H54l-4 8H40l3-8H24l-5 6H10l4-18z"
          fill="currentColor"
        />
        <rect x="34" y="10" width="24" height="3" fill={color} />
      </svg>
    );
  }
  if (id === "shotgun") {
    return (
      <svg viewBox="0 0 120 36" className="h-7 w-24" fill="none">
        <path
          d="M8 17l18-3h82v5H62l-8 5H34l-8 8H12l6-9-10-6z"
          fill="currentColor"
        />
        <rect x="44" y="20" width="32" height="3" fill={color} />
      </svg>
    );
  }
  if (id === "railgun") {
    return (
      <svg viewBox="0 0 120 36" className="h-7 w-24" fill="none">
        <path
          d="M6 15h34l6-5h28l4 5h36v4H76l-5 5H42l-6 8H24l4-8H6v-9z"
          fill="currentColor"
        />
        <rect x="48" y="15" width="58" height="3" fill={color} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 36" className="h-7 w-24" fill="none">
      <path
        d="M8 15h24l8-4h30l4 4h32v4H74l-6 5H52l-3 9H38l2-9H26l-6 7H8V15z"
        fill="currentColor"
      />
      <rect x="42" y="11" width="24" height="3" fill={color} />
    </svg>
  );
}

export function MainMenu() {
  const [tab, setTab] = useState<"bots" | "multiplayer">("bots");
  const [roomInput, setRoomInput] = useState("");
  const [botBackfill, setBotBackfill] = useState(true);

  const playerName = useGameStore((s) => s.playerName);
  const localId = useGameStore((s) => s.localId);
  const localTeam = useGameStore((s) => s.localTeam);
  const selectedWeapon = useGameStore((s) => s.selectedWeapon);
  const botTeamSize = useGameStore((s) => s.botTeamSize);
  const botDifficulty = useGameStore((s) => s.botDifficulty);
  const targetKills = useGameStore((s) => s.targetKills);
  const mouseSensitivity = useGameStore((s) => s.mouseSensitivity);
  const wsConnected = useGameStore((s) => s.wsConnected);
  const wsError = useGameStore((s) => s.wsError);
  const roomState = useGameStore((s) => s.roomState);

  const setPlayerName = useGameStore((s) => s.setPlayerName);
  const setLocalTeam = useGameStore((s) => s.setLocalTeam);
  const setSelectedWeapon = useGameStore((s) => s.setSelectedWeapon);
  const setBotConfig = useGameStore((s) => s.setBotConfig);
  const setMouseSensitivity = useGameStore((s) => s.setMouseSensitivity);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const startBotMatch = useGameStore((s) => s.startBotMatch);

  useEffect(() => {
    if (tab === "multiplayer") {
      networkManager.connect();
    }
  }, [tab]);

  const isRoomHost = roomState?.hostId === localId;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none">
      {/* Subtle cinematic edge vignette leaving the live 3D arena clear in the middle */}
      <div
        className="fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 65% 42%, rgba(15,23,42,0.06) 0%, rgba(12,17,28,0.52) 65%, rgba(9,13,22,0.82) 100%)",
        }}
      />

      {/* TOP BAR: Game Title + Operator Plate */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-slate-950/70 px-6 py-3.5 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="clip-chamfer-sm flex h-10 w-10 items-center justify-center bg-sky-500 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.45)]">
            <Crosshair className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black italic tracking-tight text-white">
                IRON<span className="text-amber-400">SECTOR</span>
              </h1>
              <span className="clip-chamfer-sm bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300">
                COMPOUND 07 • DAY
              </span>
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Team Deathmatch • Three.js • Rapier Physics • Yuka AI
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Operator Nameplate */}
          <div className="flex items-center gap-2 border border-white/15 bg-slate-900/80 px-3 py-1.5 clip-chamfer-sm">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              CALLSIGN
            </span>
            <input
              type="text"
              maxLength={16}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-32 bg-transparent font-mono text-sm font-bold text-white outline-none focus:text-sky-300"
            />
          </div>

          {/* Sensitivity Quick Tune */}
          <div className="flex items-center gap-2 border border-white/15 bg-slate-900/80 px-3 py-1.5 clip-chamfer-sm">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              SENS
            </span>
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
              onChange={(e) => setMouseSensitivity(parseFloat(e.target.value))}
              className="w-20 h-1.5 cursor-pointer accent-amber-400"
            />
            <span className="font-mono text-xs font-bold text-amber-300 w-9 text-right">
              {mouseSensitivity.toFixed(1)}x
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="clip-chamfer-sm flex items-center gap-1.5 border border-white/15 bg-slate-900/80 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-slate-200 hover:border-amber-400 hover:text-amber-300"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </button>

          {/* Squad Allegiance */}
          <div className="flex items-center gap-1 bg-slate-900/80 p-1 border border-white/15 clip-chamfer-sm">
            <button
              type="button"
              onClick={() => {
                setLocalTeam("alpha");
                if (roomState) networkManager.switchTeam("alpha");
              }}
              className={`px-3.5 py-1 text-xs font-black uppercase tracking-wider transition clip-chamfer-sm ${
                localTeam === "alpha"
                  ? "bg-sky-500 text-slate-950 shadow-[0_0_14px_rgba(56,189,248,0.5)]"
                  : "text-sky-300/75 hover:text-white"
              }`}
            >
              Alpha Vanguard
            </button>
            <button
              type="button"
              onClick={() => {
                setLocalTeam("omega");
                if (roomState) networkManager.switchTeam("omega");
              }}
              className={`px-3.5 py-1 text-xs font-black uppercase tracking-wider transition clip-chamfer-sm ${
                localTeam === "omega"
                  ? "bg-rose-500 text-white shadow-[0_0_14px_rgba(244,63,94,0.5)]"
                  : "text-rose-300/75 hover:text-white"
              }`}
            >
              Omega Syndicate
            </button>
          </div>
        </div>
      </header>

      {/* MIDDLE AREA: Left Tactical Command Panel + Open 3D Arena View on Right */}
      <div className="flex flex-1 items-center px-6 py-4 overflow-y-auto">
        <div className="pointer-events-auto w-full max-w-[440px] space-y-3">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab("bots")}
              className={`clip-chamfer-sm flex items-center justify-center gap-2 border py-2.5 text-xs font-black uppercase tracking-widest transition ${
                tab === "bots"
                  ? "border-sky-400 bg-sky-500/20 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                  : "border-white/10 bg-slate-950/75 text-slate-400 hover:border-white/30 hover:text-white"
              }`}
            >
              <Bot className="h-4 w-4" />
              Bot Skirmish
            </button>
            <button
              type="button"
              onClick={() => setTab("multiplayer")}
              className={`clip-chamfer-sm flex items-center justify-center gap-2 border py-2.5 text-xs font-black uppercase tracking-widest transition ${
                tab === "multiplayer"
                  ? "border-sky-400 bg-sky-500/20 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                  : "border-white/10 bg-slate-950/75 text-slate-400 hover:border-white/30 hover:text-white"
              }`}
            >
              <Globe className="h-4 w-4" />
              Multiplayer TDM
            </button>
          </div>

          {/* Command Panel */}
          <div className="clip-chamfer hud-scanline border border-white/15 bg-slate-950/85 p-5 backdrop-blur-xl shadow-2xl">
            {tab === "bots" ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-xs font-black uppercase tracking-widest text-sky-400">
                    Skirmish Parameters
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    MAP: COMPOUND 07 (DAY)
                  </span>
                </div>

                {/* Squad Size */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Match Format
                  </label>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {[2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setBotConfig({ botTeamSize: n })}
                        className={`clip-chamfer-sm border py-1.5 font-mono text-xs font-black transition ${
                          botTeamSize === n
                            ? "border-sky-400 bg-sky-500 text-slate-950"
                            : "border-white/10 bg-slate-900/90 text-slate-300 hover:border-white/30"
                        }`}
                      >
                        {n}v{n}
                      </button>
                    ))}
                  </div>
                </div>

                {/* AI Tier + Score Limit */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Yuka AI Tier
                    </label>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {(
                        ["recruit", "tactical", "veteran"] as BotDifficulty[]
                      ).map((diff) => (
                        <button
                          key={diff}
                          type="button"
                          onClick={() => setBotConfig({ botDifficulty: diff })}
                          className={`clip-chamfer-sm border px-3 py-1 text-left text-[11px] font-black uppercase tracking-wider transition ${
                            botDifficulty === diff
                              ? "border-amber-400 bg-amber-500/20 text-amber-300"
                              : "border-white/10 bg-slate-900/80 text-slate-400 hover:border-white/25"
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Target Kills
                    </label>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {[15, 30, 50].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setBotConfig({ targetKills: k })}
                          className={`clip-chamfer-sm border px-3 py-1 text-left font-mono text-[11px] font-black uppercase transition ${
                            targetKills === k
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                              : "border-white/10 bg-slate-900/80 text-slate-400 hover:border-white/25"
                          }`}
                        >
                          {k} KILLS
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startBotMatch}
                  className="clip-chamfer group flex w-full items-center justify-center gap-2.5 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 py-3.5 text-sm font-black uppercase tracking-[0.16em] text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 fill-current transition-transform group-hover:translate-x-0.5" />
                  Deploy To Compound
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {wsConnected ? (
                      <>
                        <Wifi className="h-4 w-4 text-emerald-400" />
                        <span className="uppercase tracking-wider text-emerald-400">
                          Relay Online
                        </span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-4 w-4 text-amber-400" />
                        <span className="uppercase tracking-wider text-amber-300">
                          Connecting /ws...
                        </span>
                      </>
                    )}
                  </div>
                  {roomState && (
                    <span className="clip-chamfer-sm bg-sky-500/20 px-2.5 py-0.5 font-mono text-xs font-black text-sky-300 border border-sky-400/40">
                      CODE: {roomState.id}
                    </span>
                  )}
                </div>

                {wsError && (
                  <p className="border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                    {wsError}
                  </p>
                )}

                {!roomState ? (
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={botBackfill}
                        onChange={(e) => setBotBackfill(e.target.checked)}
                        className="accent-sky-400"
                      />
                      Backfill empty squad slots with Yuka AI bots ({botTeamSize}v
                      {botTeamSize})
                    </label>

                    <button
                      type="button"
                      disabled={!wsConnected}
                      onClick={() =>
                        networkManager.createRoom({
                          name: playerName,
                          team: localTeam,
                          weaponId: selectedWeapon,
                          targetKills,
                          teamSize: botTeamSize,
                          botBackfill,
                        })
                      }
                      className="clip-chamfer flex w-full items-center justify-center gap-2 bg-sky-500 py-3 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:bg-sky-400 disabled:opacity-40"
                    >
                      <Users className="h-4 w-4" />
                      Host Tactical Lobby
                    </button>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="ROOM CODE"
                        maxLength={6}
                        value={roomInput}
                        onChange={(e) =>
                          setRoomInput(e.target.value.toUpperCase())
                        }
                        className="clip-chamfer-sm w-full border border-white/15 bg-slate-900 px-3 py-2 font-mono text-sm uppercase text-white outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        disabled={!wsConnected || roomInput.trim().length < 3}
                        onClick={() =>
                          networkManager.joinRoom({
                            roomId: roomInput,
                            name: playerName,
                            team: localTeam,
                            weaponId: selectedWeapon,
                          })
                        }
                        className="clip-chamfer-sm border border-sky-400/50 bg-sky-500/20 px-5 text-xs font-black uppercase tracking-wider text-sky-300 hover:bg-sky-500/30 disabled:opacity-40"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["alpha", "omega"] as const).map((team) => (
                        <div
                          key={team}
                          className={`clip-chamfer-sm border p-2.5 ${
                            team === "alpha"
                              ? "border-sky-500/35 bg-sky-950/30"
                              : "border-rose-500/35 bg-rose-950/30"
                          }`}
                        >
                          <div className="mb-1.5 flex items-center justify-between text-[10px] font-black uppercase">
                            <span
                              className={
                                team === "alpha"
                                  ? "text-sky-400"
                                  : "text-rose-400"
                              }
                            >
                              {team}
                            </span>
                            <button
                              type="button"
                              onClick={() => networkManager.switchTeam(team)}
                              className="text-slate-300 underline hover:text-white"
                            >
                              Switch
                            </button>
                          </div>
                          <ul className="space-y-1 text-xs">
                            {roomState.players
                              .filter((p) => p.team === team)
                              .map((p) => (
                                <li
                                  key={p.id}
                                  className="truncate font-semibold text-slate-200"
                                >
                                  {p.name}
                                  {p.id === roomState.hostId && (
                                    <span className="ml-1 text-[9px] text-amber-400">
                                      ★
                                    </span>
                                  )}
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      {isRoomHost ? (
                        <button
                          type="button"
                          onClick={() => networkManager.startMatch()}
                          className="clip-chamfer flex flex-1 items-center justify-center gap-2 bg-emerald-400 py-3 text-xs font-black uppercase tracking-widest text-slate-950 hover:bg-emerald-300"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          Start Match
                        </button>
                      ) : (
                        <div className="clip-chamfer-sm flex flex-1 items-center justify-center border border-white/10 bg-slate-900 py-2.5 text-xs font-semibold text-slate-300">
                          Awaiting Host Launch...
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => networkManager.leaveRoom()}
                        className="clip-chamfer-sm border border-white/15 px-4 text-xs font-bold uppercase text-slate-300 hover:bg-white/10"
                      >
                        Leave
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Keybind strip */}
          <div className="flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
            <span className="border border-white/10 bg-slate-950/70 px-2 py-1">
              <strong className="text-sky-300">LMB</strong> FIRE
            </span>
            <span className="border border-white/10 bg-slate-950/70 px-2 py-1">
              <strong className="text-sky-300">RMB</strong> ADS ZOOM
            </span>
            <span className="border border-white/10 bg-slate-950/70 px-2 py-1">
              <strong className="text-sky-300">WASD/SHIFT</strong> MOVE
            </span>
            <span className="border border-white/10 bg-slate-950/70 px-2 py-1">
              <strong className="text-sky-300">1-4 / R</strong> WEAPON
            </span>
            <span className="border border-white/10 bg-slate-950/70 px-2 py-1">
              <strong className="text-amber-300">G</strong> FRAG GRENADE
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR: Horizontal Armory Loadout Strip */}
      <footer className="pointer-events-auto border-t border-white/10 bg-slate-950/80 px-6 py-3 backdrop-blur-md">
        <div className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          <Shield className="h-3.5 w-3.5 text-sky-400" />
          Primary Weapon Loadout
        </div>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {WEAPON_LIST.map((w) => {
            const active = selectedWeapon === w.id;
            const dmgPct = Math.min(100, Math.round((w.damage * w.pellets) / 1.2));
            const rofPct = Math.min(100, Math.round(7000 / w.fireRateMs));
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  setSelectedWeapon(w.id);
                  if (roomState) networkManager.setWeapon(w.id);
                }}
                className={`clip-chamfer-sm relative flex flex-col justify-between border px-3.5 py-2.5 text-left transition ${
                  active
                    ? "border-sky-400 bg-sky-500/15 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                    : "border-white/10 bg-slate-900/70 hover:border-white/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      SLOT 0{w.slot}
                    </span>
                    <div className="text-xs font-black uppercase tracking-wide text-white">
                      {w.shortName}
                    </div>
                  </div>
                  <div className="text-slate-300">
                    <WeaponSilhouette id={w.id} color={w.tracerColor} />
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-[9px] font-mono text-slate-400">
                  <div>
                    DMG
                    <div className="mt-0.5 h-1 bg-slate-800">
                      <div
                        className="h-full"
                        style={{
                          width: `${dmgPct}%`,
                          backgroundColor: w.tracerColor,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    ROF
                    <div className="mt-0.5 h-1 bg-slate-800">
                      <div
                        className="h-full bg-slate-300"
                        style={{ width: `${rofPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
