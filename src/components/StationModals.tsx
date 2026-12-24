import React, { useState } from 'react';
import {
  X,
  Check,
  Lock,
  Play,
  RotateCcw,
  Send,
  Car,
  Sparkles,
  MapPin,
  Bot,
} from 'lucide-react';
import {
  CHARACTER_PRESETS,
  CHARACTER_UPGRADES,
  FACE_STYLES,
  HELMET_STYLES,
  MISSIONS,
  OUTFIT_STYLES,
  SECTORS,
  SUIT_COLORS,
  TOOLS,
  UPGRADES,
  VEHICLES,
  getUpgradePrice,
} from '../game/catalog';
import {
  ActiveMenuTab,
  CharacterPresetId,
  CharacterReactionState,
  ChatEntry,
  FaceStyleId,
  GameSettings,
  HelmetStyleId,
  OutfitStyleId,
  PlayerSaveData,
  RemotePlayerSnapshot,
  SectorId,
  ToolId,
  VehicleId,
} from '../game/types';

interface StationModalsProps {
  activeTab: ActiveMenuTab;
  isPausedMenu: boolean;
  save: PlayerSaveData;
  mpConnected: boolean;
  mpRoomId: string;
  mpMaxPlayers: number;
  mpPlayers: RemotePlayerSnapshot[];
  mpChat: ChatEntry[];
  botsEnabled: boolean;
  onClose: () => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
  onResumePlay: () => void;
  onBuyOrEquipTool: (id: ToolId) => void;
  onBuyOrEquipVehicle: (id: VehicleId) => void;
  onMountVehicle: () => void;
  onBuyUpgrade: (id: 'capacity' | 'speed' | 'power' | 'magnet') => void;
  onUnlockSector: (id: SectorId) => void;
  onClaimMission: (missionId: string) => void;
  onUpdateSettings: (next: Partial<GameSettings>) => void;
  onUpdateName: (name: string) => void;
  onSelectCharacterPreset: (id: CharacterPresetId) => void;
  onChangeSuitColor: (hex: string) => void;
  onSelectHelmet: (id: HelmetStyleId) => void;
  onSelectFace: (id: FaceStyleId) => void;
  onSelectOutfit: (id: OutfitStyleId) => void;
  onBuyCharacterUpgrade: (id: 'bounce' | 'charisma' | 'sprint') => void;
  onTriggerEmote: (state: CharacterReactionState) => void;
  onJoinMultiplayer: (roomId: string, name: string) => void;
  onLeaveMultiplayer: () => void;
  onSendChat: (text: string) => void;
  onToggleBots: (enabled: boolean) => void;
  onResetSave: () => void;
}

export const StationModals: React.FC<StationModalsProps> = ({
  activeTab,
  isPausedMenu,
  save,
  mpConnected,
  mpRoomId,
  mpMaxPlayers,
  mpPlayers,
  mpChat,
  botsEnabled,
  onClose,
  onSwitchTab,
  onResumePlay,
  onBuyOrEquipTool,
  onBuyOrEquipVehicle,
  onMountVehicle,
  onBuyUpgrade,
  onUnlockSector,
  onClaimMission,
  onUpdateSettings,
  onUpdateName,
  onSelectCharacterPreset,
  onChangeSuitColor,
  onSelectHelmet,
  onSelectFace,
  onSelectOutfit,
  onBuyCharacterUpgrade,
  onTriggerEmote,
  onJoinMultiplayer,
  onLeaveMultiplayer,
  onSendChat,
  onToggleBots,
  onResetSave,
}) => {
  const [roomInput, setRoomInput] = useState(mpRoomId || 'lunar-alpha');
  const [nameInput, setNameInput] = useState(save.playerName);
  const [chatInput, setChatInput] = useState('');
  const [rebindingKey, setRebindingKey] = useState<keyof GameSettings | null>(null);

  if (!activeTab && !isPausedMenu) return null;

  const getMissionProgress = (type: string) => {
    switch (type) {
      case 'collect_kg':
        return Math.floor(save.totalDustCollected);
      case 'deliver_base':
        return Math.floor(save.totalDustSold);
      case 'collect_debris':
        return save.debrisCollected;
      case 'repair_robots':
        return save.robotsRepaired;
      case 'clean_crater':
        return save.craterCleanProgress;
      case 'unlock_sector':
        return save.unlockedSectors.length;
      case 'clean_area':
        return Math.floor(save.totalAreaCleaned);
      default:
        return 0;
    }
  };

  const handleKeyCapture = (e: React.KeyboardEvent, field: keyof GameSettings) => {
    e.preventDefault();
    onUpdateSettings({ [field]: e.code });
    setRebindingKey(null);
  };

  const tabs: { id: ActiveMenuTab; label: string }[] = [
    { id: 'character', label: 'PERSONAJ' },
    { id: 'garage', label: 'GARAGE' },
    { id: 'shop', label: 'SHOP' },
    { id: 'upgrades', label: 'UPGRADES' },
    { id: 'missions', label: 'MISSIONS' },
    { id: 'multiplayer', label: 'MULTIPLAYER' },
    { id: 'settings', label: 'SETTINGS' },
  ];

  return (
    <div className="absolute inset-0 z-30 bg-black/72 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#0c121e] border border-slate-700/80 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top Modal Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-800 bg-[#090d16]">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={onResumePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              PLAY
            </button>
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => onSwitchTab(t.id)}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === t.id
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono-num text-sm font-bold text-emerald-400">
              ${save.credits.toLocaleString()}
            </span>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-md bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* Pause root quick navigation when opened via Esc */}
          {!activeTab && isPausedMenu && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl mx-auto py-4">
              <button
                onClick={onResumePlay}
                className="col-span-full py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base cursor-pointer"
              >
                O‘YINNI DAVOM ETTIRISH
              </button>
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSwitchTab(t.id)}
                  className="py-3 rounded-lg bg-[#101726] hover:bg-slate-800 border border-slate-700 text-slate-100 font-display font-bold text-xs cursor-pointer"
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* CHARACTER: Cartoon Presets, Suit Colors, Helmets, Faces, Outfits, Upgrades */}
          {activeTab === 'character' && (
            <div className="space-y-6">
              {/* Emote Preview Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div>
                  <h2 className="font-display font-bold text-sm tracking-wider text-amber-400">
                    MULTFILM PERSONAJ VA SOZLAMALAR
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Barcha o‘zgarishlar darhol 3D personajingizda va multiplayerda ko‘rinadi.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      onResumePlay();
                      onTriggerEmote('celebrate');
                    }}
                    className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Xursand (V)
                  </button>
                  <button
                    onClick={() => {
                      onResumePlay();
                      onTriggerEmote('surprised');
                    }}
                    className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Hayron qolish
                  </button>
                  <button
                    onClick={() => {
                      onResumePlay();
                      onTriggerEmote('fall');
                    }}
                    className="px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Yiqilish (T)
                  </button>
                </div>
              </div>

              {/* 1. Character Presets */}
              <div>
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                  Personaj tanlash
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {CHARACTER_PRESETS.map((p) => {
                    const owned = save.unlockedPresets.includes(p.id);
                    const active = save.character.preset === p.id;
                    const canAfford = save.credits >= p.price;
                    return (
                      <div
                        key={p.id}
                        className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                          active
                            ? 'bg-amber-950/30 border-amber-500/80'
                            : 'bg-[#101726] border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="w-7 h-7 rounded-full border-2 border-white/50 shrink-0"
                              style={{ backgroundColor: p.skinTint }}
                            />
                            <span className="font-mono-num text-xs font-bold text-emerald-400">
                              {p.price === 0 ? 'BEPUL' : owned ? 'BOR' : `$${p.price}`}
                            </span>
                          </div>
                          <h4 className="font-display font-bold text-sm text-white mt-2">
                            {p.name}
                          </h4>
                          <p className="text-[11px] text-amber-300">{p.subtitle}</p>
                          <p className="text-[11px] text-slate-400 mt-1">{p.description}</p>
                        </div>
                        <button
                          onClick={() => onSelectCharacterPreset(p.id)}
                          disabled={!owned && !canAfford}
                          className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : owned
                                ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                : canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {active ? 'TANLANGAN' : owned ? 'TANLASH' : `OCHISH ($${p.price})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Suit Colors & Faces */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                    Skafandr rangi
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    {SUIT_COLORS.map((c) => {
                      const active = save.character.suitColor === c.hex;
                      return (
                        <button
                          key={c.id}
                          onClick={() => onChangeSuitColor(c.hex)}
                          title={c.name}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-slate-800 text-white'
                              : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/40"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                    Ko‘z va yuz ko‘rinishi
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {FACE_STYLES.map((f) => {
                      const active = save.character.face === f.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() => onSelectFace(f.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-semibold cursor-pointer ${
                            active
                              ? 'border-sky-400 bg-sky-950/50 text-white'
                              : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: f.eyeColor }}
                          />
                          <span className="truncate">{f.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Helmets & Funny Outfits */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Shlem turlari
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {HELMET_STYLES.map((h) => {
                      const owned = save.unlockedHelmets.includes(h.id);
                      const active = save.character.helmet === h.id;
                      const canAfford = save.credits >= h.price;
                      return (
                        <button
                          key={h.id}
                          onClick={() => onSelectHelmet(h.id)}
                          disabled={!owned && !canAfford}
                          className={`p-2.5 rounded-md border text-left text-xs cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-950/35 text-white'
                              : owned
                                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                                : canAfford
                                  ? 'border-amber-600/50 bg-slate-900 text-amber-300 hover:bg-slate-800'
                                  : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <div className="font-bold">{h.name}</div>
                          <div className="text-[11px] font-mono-num mt-0.5 opacity-85">
                            {active ? 'TANLANGAN' : owned ? 'TANLASH' : `$${h.price}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Kulgili kiyimlar va aksessuarlar
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OUTFIT_STYLES.map((o) => {
                      const owned = save.unlockedOutfits.includes(o.id);
                      const active = save.character.outfit === o.id;
                      const canAfford = save.credits >= o.price;
                      return (
                        <button
                          key={o.id}
                          onClick={() => onSelectOutfit(o.id)}
                          disabled={!owned && !canAfford}
                          className={`p-2.5 rounded-md border text-left text-xs cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-950/35 text-white'
                              : owned
                                ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                                : canAfford
                                  ? 'border-amber-600/50 bg-slate-900 text-amber-300 hover:bg-slate-800'
                                  : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <div className="font-bold">{o.name}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                            {o.description}
                          </div>
                          <div className="text-[11px] font-mono-num mt-1 opacity-90">
                            {active ? 'TANLANGAN' : owned ? 'TANLASH' : `$${o.price}`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4. Character Upgrades */}
              <div>
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5">
                  Personajni kuchaytirish
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {CHARACTER_UPGRADES.map((up) => {
                    const lvl = save.characterUpgrades[up.id];
                    const isMax = lvl >= up.maxLevel;
                    const price = getUpgradePrice(up, lvl);
                    const canAfford = save.credits >= price;
                    return (
                      <div
                        key={up.id}
                        className="rounded-lg border border-slate-800 bg-[#101726] p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display font-bold text-sm text-white">{up.name}</h4>
                            <span className="font-mono-num text-[11px] text-sky-400">
                              {lvl}/{up.maxLevel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1">{up.description}</p>
                          <div className="mt-2.5 h-1.5 w-full rounded bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-amber-400"
                              style={{ width: `${(lvl / up.maxLevel) * 100}%` }}
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => onBuyCharacterUpgrade(up.id)}
                          disabled={isMax || !canAfford}
                          className={`w-full py-2 rounded text-xs font-bold cursor-pointer ${
                            isMax
                              ? 'bg-emerald-900/50 text-emerald-300'
                              : canAfford
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isMax ? 'MAKSIMAL' : `KUCHAYTIRISH ($${price})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* GARAGE: 5 Vehicles */}
          {activeTab === 'garage' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <p className="text-xs sm:text-sm text-slate-300">
                  Transportlar tez harakatlanish va keng maydonni avtomatik tozalash imkonini beradi.
                </p>
                {save.activeVehicle && (
                  <button
                    onClick={() => {
                      onMountVehicle();
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Car className="w-4 h-4" />
                    TRANSPORTGA MINISH / CHAQIRISH
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {VEHICLES.map((v) => {
                  const owned = save.ownedVehicles.includes(v.id);
                  const active = save.activeVehicle === v.id;
                  const canAfford = save.credits >= v.price;

                  return (
                    <div
                      key={v.id}
                      className={`rounded-lg border p-4 flex flex-col justify-between gap-3 ${
                        active
                          ? 'bg-sky-950/35 border-sky-500/70'
                          : 'bg-[#101726] border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display font-bold text-base text-white">{v.name}</h3>
                            <p className="text-xs text-slate-400">{v.subtitle}</p>
                          </div>
                          <span className="font-mono-num text-sm font-bold text-amber-400">
                            {owned ? 'EGALIK' : `$${v.price.toLocaleString()}`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-2">{v.description}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 font-mono-num">
                          <span>Tezlik: {Math.round(v.maxSpeed * 3.6)} km/h</span>
                          <span>·</span>
                          <span>Kenglik: {v.cleanRadius}m</span>
                          <span>·</span>
                          <span>+{v.capacityBonus} kg</span>
                          <span>·</span>
                          <span>{v.wheels} g‘ildirak</span>
                        </div>
                      </div>

                      <button
                        onClick={() => onBuyOrEquipVehicle(v.id)}
                        disabled={!owned && !canAfford}
                        className={`w-full py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : owned
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              : canAfford
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {active
                          ? 'TANLANGAN'
                          : owned
                            ? 'TANLASH'
                            : `SOTIB OLISH ($${v.price.toLocaleString()})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SHOP: 8 Tools + 4 Sectors */}
          {activeTab === 'shop' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display font-bold text-sm tracking-wider text-amber-400 mb-3">
                  TOZALASH USKUNALARI (8 XIL)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {TOOLS.map((t) => {
                    const owned = save.ownedTools.includes(t.id);
                    const equipped = save.equippedTool === t.id;
                    const canAfford = save.credits >= t.price;

                    return (
                      <div
                        key={t.id}
                        className={`rounded-lg border p-4 flex flex-col justify-between gap-3 ${
                          equipped
                            ? 'bg-amber-950/25 border-amber-500/70'
                            : 'bg-[#101726] border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-display font-bold text-base text-white flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4" style={{ color: t.accentColor }} />
                                {t.name}
                              </h3>
                              <p className="text-xs text-slate-400">{t.subtitle}</p>
                            </div>
                            <span className="font-mono-num text-sm font-bold text-emerald-400">
                              {t.price === 0 ? 'BEPUL' : owned ? 'BOR' : `$${t.price.toLocaleString()}`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-2">{t.description}</p>
                          <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-400 font-mono-num">
                            <span>Tezlik: {t.cleanSpeed} kg/s</span>
                            <span>·</span>
                            <span>Radius: {t.radius}m</span>
                            <span>·</span>
                            <span>+{t.capacityBonus} kg</span>
                          </div>
                        </div>

                        <button
                          onClick={() => onBuyOrEquipTool(t.id)}
                          disabled={!owned && !canAfford}
                          className={`w-full py-2 rounded-md text-xs font-bold cursor-pointer ${
                            equipped
                              ? 'bg-emerald-600 text-white'
                              : owned
                                ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                : canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'ISHLATILMOQDA'
                            : owned
                              ? 'JIHOZLASH'
                              : `SOTIB OLISH ($${t.price.toLocaleString()})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <h2 className="font-display font-bold text-sm tracking-wider text-sky-400 mb-3">
                  YANGI OY HUDUDLARI (SEKTORLAR)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {SECTORS.map((sec) => {
                    const unlocked = save.unlockedSectors.includes(sec.id);
                    const canAfford = save.credits >= sec.unlockPrice;
                    return (
                      <div
                        key={sec.id}
                        className="rounded-lg border border-slate-800 bg-[#101726] p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display font-bold text-base text-white flex items-center gap-1.5">
                              <MapPin className="w-4 h-4" style={{ color: sec.color }} />
                              {sec.name}
                            </h3>
                            <span className="font-mono-num text-xs font-bold text-amber-400">
                              {sec.valueMultiplier}x Narx
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1.5">{sec.description}</p>
                        </div>

                        <button
                          onClick={() => onUnlockSector(sec.id)}
                          disabled={unlocked || !canAfford}
                          className={`w-full py-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                            unlocked
                              ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/50'
                              : canAfford
                                ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> OCHILGAN
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" /> OCHISH (${sec.unlockPrice.toLocaleString()})
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* UPGRADES */}
          {activeTab === 'upgrades' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {UPGRADES.map((up) => {
                const lvl = save.upgrades[up.id];
                const isMax = lvl >= up.maxLevel;
                const price = getUpgradePrice(up, lvl);
                const canAfford = save.credits >= price;

                return (
                  <div
                    key={up.id}
                    className="rounded-lg border border-slate-800 bg-[#101726] p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-display font-bold text-base text-white">{up.name}</h3>
                        <span className="font-mono-num text-xs text-sky-400">
                          Daraja {lvl} / {up.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5">{up.description}</p>
                      <div className="mt-3 h-2 w-full rounded bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${(lvl / up.maxLevel) * 100}%` }}
                        />
                      </div>
                      <div className="mt-2 text-[11px] font-mono-num text-slate-400">
                        Joriy bonus: +{lvl * up.perLevelBonus} {up.unitLabel}
                      </div>
                    </div>

                    <button
                      onClick={() => onBuyUpgrade(up.id)}
                      disabled={isMax || !canAfford}
                      className={`w-full py-2.5 rounded-md text-xs font-bold cursor-pointer ${
                        isMax
                          ? 'bg-emerald-900/50 text-emerald-300'
                          : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'MAKSIMAL DARAJA' : `KUCHAYTIRISH ($${price.toLocaleString()})`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* MISSIONS */}
          {activeTab === 'missions' && (
            <div className="space-y-3">
              {MISSIONS.map((m) => {
                const current = Math.min(m.target, getMissionProgress(m.type));
                const done = current >= m.target;
                const claimed = save.claimedMissions.includes(m.id);
                const pct = Math.min(100, (current / m.target) * 100);

                return (
                  <div
                    key={m.id}
                    className="rounded-lg border border-slate-800 bg-[#101726] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-display font-bold text-base text-white">{m.title}</h3>
                        <span className="font-mono-num text-xs text-amber-400">
                          +${m.rewardCredits.toLocaleString()} · +{m.rewardXp} XP
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-2 rounded bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${done ? 'bg-emerald-400' : 'bg-amber-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-xs text-slate-300 min-w-[70px] text-right">
                          {current} / {m.target}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onClaimMission(m.id)}
                      disabled={!done || claimed}
                      className={`px-4 py-2.5 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer ${
                        claimed
                          ? 'bg-emerald-900/50 text-emerald-300'
                          : done
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? 'OLINGAN' : done ? 'MUKOFOT OLISH' : 'JARAYONDA'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* MULTIPLAYER */}
          {activeTab === 'multiplayer' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-white">
                      ONLINE WEBSOCKET SERVER (16 O‘YINCHI)
                    </h3>
                    <span
                      className={`text-xs font-bold ${
                        mpConnected ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {mpConnected ? `ULANGAN (${mpPlayers.length}/${mpMaxPlayers})` : 'OFFLAYN'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">O‘yinchi nomi</label>
                      <input
                        value={nameInput}
                        onChange={(e) => {
                          setNameInput(e.target.value);
                          onUpdateName(e.target.value);
                        }}
                        className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                        placeholder="Astronavt"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Xona kodi</label>
                      <input
                        value={roomInput}
                        onChange={(e) => setRoomInput(e.target.value)}
                        className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                        placeholder="lunar-alpha"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!mpConnected ? (
                      <button
                        onClick={() => onJoinMultiplayer(roomInput, nameInput)}
                        className="flex-1 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        XONAGA QO‘SHILISH
                      </button>
                    ) : (
                      <button
                        onClick={onLeaveMultiplayer}
                        className="flex-1 py-2 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer"
                      >
                        UZILISH
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Boshqa brauzer oynasidan ham shu xona kodini kiritsangiz, o‘yinchilar bitta Oyda
                    bir-birini ko‘radi va jamoaviy +10% bonus oladi.
                  </p>
                </div>

                {/* Honest Local AI Bot Helper Toggle */}
                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-display font-bold text-xs text-white flex items-center gap-1.5">
                      <Bot className="w-4 h-4 text-violet-400" />
                      Lokal AI Botlar (Test rejimi)
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Yolg‘iz o‘ynaganda Oyda yordamchi [BOT] astronavtlarni sinab ko‘rish uchun.
                    </p>
                  </div>
                  <button
                    onClick={() => onToggleBots(!botsEnabled)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
                      botsEnabled
                        ? 'bg-violet-500 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {botsEnabled ? 'YOQILGAN' : 'O‘CHIQ'}
                  </button>
                </div>

                {/* Active Players List */}
                <div className="rounded-lg border border-slate-800 bg-[#101726] p-4">
                  <h4 className="text-xs font-bold text-slate-300 mb-2">
                    XONADAGI O‘YINCHILAR ({mpPlayers.length})
                  </h4>
                  {mpPlayers.length === 0 ? (
                    <p className="text-xs text-slate-500">Hozircha serverga ulanilmagan.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {mpPlayers.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-xs py-1 border-b border-slate-800/70"
                        >
                          <span className="font-semibold" style={{ color: p.color }}>
                            {p.name}
                          </span>
                          <span className="font-mono-num text-slate-400">Daraja {p.level}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Multiplayer Chat */}
              <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 flex flex-col h-80 lg:h-auto">
                <h4 className="text-xs font-bold text-slate-300 mb-2">KOSMIK CHAT</h4>
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
                  {mpChat.length === 0 ? (
                    <p className="text-slate-500">Hozircha xabarlar yo‘q.</p>
                  ) : (
                    mpChat.map((c) => (
                      <div key={c.id} className="leading-snug">
                        <span className="font-bold mr-1.5" style={{ color: c.color }}>
                          {c.senderName}:
                        </span>
                        <span className="text-slate-200">{c.text}</span>
                      </div>
                    ))
                  )}
                </div>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    onSendChat(chatInput);
                    setChatInput('');
                  }}
                >
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={!mpConnected}
                    placeholder={mpConnected ? 'Xabar yozing...' : 'Avval xonaga ulaning'}
                    className="flex-1 px-3 py-2 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={!mpConnected}
                    className="px-3 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 space-y-4">
                <h3 className="font-display font-bold text-sm text-white">OVOZ VA GRAFIKA</h3>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Umumiy ovoz</span>
                    <span className="font-mono-num">{Math.round(save.settings.masterVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={save.settings.masterVolume}
                    onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Kosmik musiqa</span>
                    <span className="font-mono-num">{Math.round(save.settings.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={save.settings.musicVolume}
                    onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Kamera sezgirligi</span>
                    <span className="font-mono-num">{save.settings.cameraSensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.4"
                    max="2.2"
                    step="0.1"
                    value={save.settings.cameraSensitivity}
                    onChange={(e) => onUpdateSettings({ cameraSensitivity: Number(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1.5">Boshqaruv rejimi</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['auto', 'pc', 'touch'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => onUpdateSettings({ controlMode: m })}
                        className={`py-1.5 rounded text-xs font-bold cursor-pointer ${
                          save.settings.controlMode === m
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {m === 'auto' ? 'AVTO' : m === 'pc' ? 'KOMPYUTER' : 'TELEFON'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#101726] p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-white">TUGMALARNI SOZLASH</h3>
                {(
                  [
                    ['keyForward', 'Oldinga'],
                    ['keyBackward', 'Orqaga'],
                    ['keyLeft', 'Chapga'],
                    ['keyRight', 'O‘ngga'],
                    ['keyClean', 'Tozalash'],
                    ['keyInteract', 'Interaksiya'],
                    ['keySprint', 'Tezlash'],
                  ] as [keyof GameSettings, string][]
                ).map(([field, label]) => (
                  <div key={field} className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{label}</span>
                    <button
                      onKeyDown={(e) => rebindingKey === field && handleKeyCapture(e, field)}
                      onClick={() => setRebindingKey(field)}
                      className={`px-3 py-1 rounded font-mono-num font-bold cursor-pointer ${
                        rebindingKey === field
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {rebindingKey === field ? 'Tugma bosing...' : String(save.settings[field])}
                    </button>
                  </div>
                ))}

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Progress avtomatik saqlanadi</span>
                  <button
                    onClick={onResetSave}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-900/60 hover:bg-rose-700 text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    NOLGA TUSHIRISH
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
