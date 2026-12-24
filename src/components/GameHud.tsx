import React from 'react';
import {
  Wrench,
  ShoppingBag,
  ArrowUpCircle,
  Target,
  Users,
  Settings,
  Volume2,
  VolumeX,
  Pause,
  Car,
  Smile,
} from 'lucide-react';
import { ActiveMenuTab, HudSnapshot } from '../game/types';
import { WORLD_PLAYABLE_RADIUS } from '../game/terrain';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onlineCount: number;
  mpConnected: boolean;
  onOpenTab: (tab: ActiveMenuTab) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onInteract: () => void;
  onToggleVehicle: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onlineCount,
  mpConnected,
  onOpenTab,
  onToggleMute,
  onPause,
  onInteract,
  onToggleVehicle,
}) => {
  const bagPct = Math.min(100, (hud.dustInBag / Math.max(1, hud.maxCapacity)) * 100);
  const xpPct = Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100);

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left Stats + Center Menu Strip + Right Radar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Player Economy & Dust Bag */}
        <div className="pointer-events-auto bg-[#0a0f1a]/88 border border-slate-700/70 rounded-lg px-3.5 py-2.5 min-w-[210px] sm:min-w-[245px]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-display font-extrabold text-xl text-emerald-400 font-mono-num">
              ${hud.credits.toLocaleString()}
            </span>
            <span className="text-xs text-slate-300 font-mono-num">
              Daraja {hud.level}
            </span>
          </div>

          {/* XP bar */}
          <div className="mt-1 h-1.5 w-full rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${xpPct}%` }}
            />
          </div>

          {/* Dust Bag */}
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-300">Chang idishi</span>
            <span
              className={`font-mono-num font-bold ${
                hud.isBagFull ? 'text-rose-400' : 'text-amber-400'
              }`}
            >
              {hud.dustInBag.toFixed(1)} / {hud.maxCapacity} kg
            </span>
          </div>
          <div className="mt-1 h-2 w-full rounded bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                hud.isBagFull ? 'bg-rose-500' : 'bg-amber-400'
              }`}
              style={{ width: `${bagPct}%` }}
            />
          </div>

          {/* Sector & Active Equipment */}
          <div className="mt-2 pt-1.5 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="truncate max-w-[140px]" style={{ color: hud.currentSector.color }}>
              {hud.currentSector.name}
            </span>
            <span className="font-mono-num text-slate-300">
              {hud.currentSector.valueMultiplier}x narx
            </span>
          </div>
        </div>

        {/* Top-Center Station Tabs */}
        <div className="hidden lg:flex items-center gap-1.5 pointer-events-auto bg-[#0a0f1a]/88 border border-slate-700/70 rounded-lg p-1.5">
          <button
            onClick={() => onOpenTab('character')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smile className="w-3.5 h-3.5 text-amber-400" />
            PERSONAJ
          </button>
          <button
            onClick={() => onOpenTab('garage')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3.5 h-3.5 text-sky-400" />
            GARAGE
          </button>
          <button
            onClick={() => onOpenTab('shop')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
            SHOP
          </button>
          <button
            onClick={() => onOpenTab('upgrades')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-400" />
            UPGRADES
          </button>
          <button
            onClick={() => onOpenTab('missions')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Target className="w-3.5 h-3.5 text-rose-400" />
            MISSIONS
          </button>
          <button
            onClick={() => onOpenTab('multiplayer')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            MULTIPLAYER
            {mpConnected && (
              <span className="font-mono-num text-cyan-300">({onlineCount})</span>
            )}
          </button>
          <button
            onClick={() => onOpenTab('settings')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            SETTINGS
          </button>
        </div>

        {/* Top-Right Compact Radar & Quick Audio/Pause */}
        <div className="flex items-start gap-2 pointer-events-auto">
          <div className="flex flex-col gap-1.5">
            <button
              onClick={onPause}
              title="Menyu (Esc)"
              className="w-9 h-9 rounded-lg bg-[#0a0f1a]/88 hover:bg-slate-800 border border-slate-700/70 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleMute}
              title="Ovozni o‘chirish / yoqish"
              className="w-9 h-9 rounded-lg bg-[#0a0f1a]/88 hover:bg-slate-800 border border-slate-700/70 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
            </button>
            {hud.activeVehicle && (
              <button
                onClick={onToggleVehicle}
                title="Transportga minish / tushish"
                className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${
                  hud.inVehicle
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-[#0a0f1a]/88 hover:bg-slate-800 text-amber-400 border-slate-700/70'
                }`}
              >
                <Car className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Minimap Radar */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#090e18]/90 border border-slate-700/80 overflow-hidden">
            <svg viewBox="-100 -100 200 200" className="w-full h-full">
              <circle cx="0" cy="0" r="95" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
              <circle cx="0" cy="0" r="50" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
              <line x1="-95" y1="0" x2="95" y2="0" stroke="rgba(148,163,184,0.1)" strokeWidth="1" />
              <line x1="0" y1="-95" x2="0" y2="95" stroke="rgba(148,163,184,0.1)" strokeWidth="1" />

              {hud.minimapMarkers.map((m, idx) => {
                const mx = (m.x / WORLD_PLAYABLE_RADIUS) * 88;
                const mz = (m.z / WORLD_PLAYABLE_RADIUS) * 88;
                const r = m.kind === 'base' ? 5.5 : m.kind === 'crater' ? 7 : 3.5;
                return (
                  <circle
                    key={idx}
                    cx={mx}
                    cy={mz}
                    r={r}
                    fill={m.kind === 'crater' ? 'none' : m.color || '#fff'}
                    stroke={m.color || '#fff'}
                    strokeWidth={m.kind === 'crater' ? 1.8 : 0}
                  />
                );
              })}

              {/* Player arrow */}
              <circle
                cx={(hud.playerPos.x / WORLD_PLAYABLE_RADIUS) * 88}
                cy={(hud.playerPos.z / WORLD_PLAYABLE_RADIUS) * 88}
                r="4.5"
                fill="#ffffff"
              />
            </svg>
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] text-slate-400 font-mono-num">
              RADAR
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Center Interact Prompt & Active Equipment Status */}
      <div className="flex flex-col items-center gap-2 mb-1">
        {hud.nearInteract && (
          <button
            onClick={onInteract}
            className="pointer-events-auto bg-[#0b1220]/95 hover:bg-slate-800 border border-emerald-500/70 rounded-lg px-4 py-2 flex items-center gap-3 cursor-pointer"
          >
            <span className="w-7 h-7 rounded bg-emerald-500 text-slate-950 font-display font-bold text-sm flex items-center justify-center">
              E
            </span>
            <div className="text-left">
              <div className="text-xs sm:text-sm font-semibold text-white">
                {hud.nearInteract.label}
              </div>
              {hud.nearInteract.sublabel && (
                <div className="text-[11px] text-emerald-400">{hud.nearInteract.sublabel}</div>
              )}
            </div>
          </button>
        )}

        <div className="hidden sm:flex items-center gap-3 bg-[#0a0f1a]/82 border border-slate-800 rounded-md px-3 py-1 text-[11px] text-slate-300">
          <span className="font-semibold text-amber-400">
            {hud.inVehicle && hud.activeVehicle ? hud.activeVehicle.name : hud.equippedTool.name}
          </span>
          {hud.inVehicle && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-sky-400">{hud.vehicleSpeedKmh} km/h</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{hud.totalAreaCleaned.toLocaleString()} m² tozalangan</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-400">G Sakrash · C 360° Kamera · V Shodlik · T Yiqilish</span>
        </div>
      </div>
    </div>
  );
};
