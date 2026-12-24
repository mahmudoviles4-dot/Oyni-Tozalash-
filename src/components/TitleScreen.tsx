import React from 'react';
import { Play, Wrench, ShoppingBag, Users, Settings, Smile } from 'lucide-react';
import { ActiveMenuTab } from '../game/types';

interface TitleScreenProps {
  playerName: string;
  level: number;
  credits: number;
  onPlay: () => void;
  onOpenTab: (tab: ActiveMenuTab) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  level,
  credits,
  onPlay,
  onOpenTab,
}) => {
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Top quiet header */}
      <div className="flex items-center justify-between text-xs text-slate-300 tracking-wide">
        <div className="flex items-center gap-3 pointer-events-auto">
          <span className="font-display font-bold text-amber-400">ARTEMIS-IX</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{playerName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">Daraja {level}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num text-emerald-400">${credits.toLocaleString()}</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-slate-400">
          <span>Ochiq Dunyo 3D Simulyator</span>
          <span aria-hidden="true">·</span>
          <span>16 O‘yinchi Multiplayer</span>
        </div>
      </div>

      {/* Left-aligned Hero Lockup leaving center-right calm negative space for the orbiting 3D Moon Base */}
      <div className="max-w-xl my-auto pointer-events-auto">
        <div className="inline-flex items-center gap-3 mb-4">
          <svg
            width="48"
            height="48"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="24" cy="24" r="21" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
            <path
              d="M12 31C16.5 23 23 19 35 19"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="19" cy="18" r="3" fill="#94a3b8" />
            <circle cx="29" cy="28" r="4.5" fill="#475569" />
            <circle cx="34" cy="14" r="2.2" fill="#f59e0b" />
          </svg>
          <div>
            <p className="text-xs font-medium tracking-widest text-amber-400">
              ULTRA REALISTIC LUNAR SIMULATOR
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-none">
              MOON TYCOON 3D
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-7 max-w-md">
          Oddiy tish cho‘tkasidan boshlab ulkan Oy tozalash traktorlarigacha rivojlaning.
          Regolit changini yig‘ing, NASA bazasida soting, kraterlarni tozalang va do‘stlar bilan
          bitta Oyda ishlang.
        </p>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <button
            onClick={onPlay}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base tracking-wide transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            PLAY · O‘YINNI BOSHLASH
          </button>

          <button
            onClick={() => onOpenTab('multiplayer')}
            className="inline-flex items-center gap-2 px-4 py-3.5 rounded-lg bg-[#0d1422]/90 hover:bg-[#162033] border border-slate-700/80 text-slate-100 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4 h-4 text-sky-400" />
            MULTIPLAYER
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenTab('character')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0b101b]/90 hover:bg-slate-800 border border-amber-500/40 text-xs font-medium text-amber-300 cursor-pointer whitespace-nowrap"
          >
            <Smile className="w-3.5 h-3.5 text-amber-400" />
            PERSONAJ
          </button>
          <button
            onClick={() => onOpenTab('shop')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0b101b]/90 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
            SHOP
          </button>
          <button
            onClick={() => onOpenTab('garage')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0b101b]/90 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5 text-sky-400" />
            GARAGE
          </button>
          <button
            onClick={() => onOpenTab('settings')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0b101b]/90 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            SETTINGS
          </button>
        </div>
      </div>

      {/* Bottom single control-hint line */}
      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>WASD Harakat</span>
        <span aria-hidden="true">·</span>
        <span>Sichqoncha / C 360° Kamera</span>
        <span aria-hidden="true">·</span>
        <span>Space / Bosish Tozalash</span>
        <span aria-hidden="true">·</span>
        <span>G Sakrash</span>
        <span aria-hidden="true">·</span>
        <span>E Interaksiya</span>
        <span aria-hidden="true">·</span>
        <span>Shift Yugurish</span>
      </div>
    </div>
  );
};
