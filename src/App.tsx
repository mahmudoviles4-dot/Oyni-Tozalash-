import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CHARACTER_PRESETS,
  CHARACTER_UPGRADES,
  HELMET_STYLES,
  INITIAL_SAVE,
  MISSIONS,
  OUTFIT_STYLES,
  SECTORS,
  TOOLS,
  UPGRADES,
  VEHICLES,
  getMaxBagCapacity,
  getUpgradePrice,
  getXpForLevel,
  loadSaveData,
  persistSaveData,
} from './game/catalog';
import { MoonTycoonEngine } from './game/engine';
import { LunarMultiplayerClient } from './game/multiplayer';
import {
  ActiveMenuTab,
  CharacterPresetId,
  CharacterReactionState,
  ChatEntry,
  FaceStyleId,
  GameSettings,
  HelmetStyleId,
  HudSnapshot,
  OutfitStyleId,
  PlayerSaveData,
  RemotePlayerSnapshot,
  SectorId,
  ToolId,
  VehicleId,
} from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { TouchControls } from './components/TouchControls';
import { StationModals } from './components/StationModals';

interface ToastItem {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warn';
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MoonTycoonEngine | null>(null);
  const mpRef = useRef<LunarMultiplayerClient | null>(null);
  const saveRef = useRef<PlayerSaveData>(loadSaveData());

  const [screenMode, setScreenMode] = useState<'title' | 'playing'>('title');
  const [activeTab, setActiveTab] = useState<ActiveMenuTab>(null);
  const [pausedMenu, setPausedMenu] = useState(false);
  const [saveTick, setSaveTick] = useState(0); // trigger React modal refresh cleanly
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Multiplayer UI state
  const [mpConnected, setMpConnected] = useState(false);
  const [mpRoomId, setMpRoomId] = useState('lunar-alpha');
  const [mpMaxPlayers, setMpMaxPlayers] = useState(16);
  const [mpPlayers, setMpPlayers] = useState<RemotePlayerSnapshot[]>([]);
  const [mpChat, setMpChat] = useState<ChatEntry[]>([]);
  const [botsEnabled, setBotsEnabled] = useState(false);

  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const s = saveRef.current;
    return {
      credits: s.credits,
      xp: s.xp,
      level: s.level,
      xpToNext: getXpForLevel(s.level),
      dustInBag: s.dustInBag,
      maxCapacity: getMaxBagCapacity(s),
      isBagFull: false,
      currentSector: SECTORS[0],
      equippedTool: TOOLS.find((t) => t.id === s.equippedTool) || TOOLS[0],
      activeVehicle: s.activeVehicle ? VEHICLES.find((v) => v.id === s.activeVehicle) || null : null,
      inVehicle: false,
      vehicleSpeedKmh: 0,
      nearInteract: null,
      totalAreaCleaned: Math.round(s.totalAreaCleaned),
      totalDustCollected: Math.round(s.totalDustCollected),
      totalDustSold: Math.round(s.totalDustSold),
      robotsRepaired: s.robotsRepaired,
      debrisCollected: s.debrisCollected,
      craterCleanProgress: s.craterCleanProgress,
      playerPos: { x: 0, z: 14, rotY: 0 },
      minimapMarkers: [],
      fps: 60,
    };
  });

  const lastToastTextRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const pushToast = useCallback((text: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    const now = performance.now();
    if (lastToastTextRef.current.text === text && now - lastToastTextRef.current.time < 2200) {
      return;
    }
    lastToastTextRef.current = { text, time: now };
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new MoonTycoonEngine(
      mount,
      saveRef.current,
      (nextHud) => setHud(nextHud),
      pushToast,
    );
    engineRef.current = engine;

    const mp = new LunarMultiplayerClient({
      onStatusChange: (connected, roomId, maxPlayers) => {
        setMpConnected(connected);
        setMpRoomId(roomId);
        setMpMaxPlayers(maxPlayers);
      },
      onPlayersChange: (players, selfId) => {
        setMpPlayers(players);
        engine.syncRemotePlayers(players, selfId);
      },
      onRemoteCleanPatch: (patch) => {
        engine.applyRemoteCleanPatch(patch);
      },
      onChatHistory: (messages) => setMpChat(messages),
      onChatMessage: (message) => setMpChat((prev) => [...prev.slice(-49), message]),
      onError: (msg) => pushToast(msg, 'warn'),
    });
    mpRef.current = mp;
    engine.attachMultiplayer(mp);

    // Auto-save every 4 seconds
    const saveTimer = window.setInterval(() => {
      persistSaveData(saveRef.current);
    }, 4000);

    return () => {
      window.clearInterval(saveTimer);
      mp.disconnect();
      engine.dispose();
      engineRef.current = null;
      mpRef.current = null;
    };
  }, [pushToast]);

  // Sync engine mode when screenMode or modals change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (screenMode === 'title') {
      eng.setMode('title');
    } else if (activeTab || pausedMenu) {
      eng.setMode('paused');
    } else {
      eng.setMode('playing');
    }
  }, [screenMode, activeTab, pausedMenu]);

  // Global keyboard shortcuts (Enter/Space on Title, Esc Pause, M Menu)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (screenMode === 'title' && !activeTab && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        engineRef.current?.audio.initOnGesture();
        setScreenMode('playing');
        return;
      }

      if (e.code === 'Escape') {
        if (activeTab) {
          setActiveTab(null);
          setPausedMenu(false);
        } else if (screenMode === 'playing') {
          setPausedMenu((prev) => !prev);
        }
      } else if (e.code === 'KeyM' && screenMode === 'playing') {
        setActiveTab((prev) => (prev ? null : 'missions'));
        setPausedMenu(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screenMode, activeTab]);

  const commitSave = (mutator: (s: PlayerSaveData) => void) => {
    mutator(saveRef.current);
    persistSaveData(saveRef.current);
    engineRef.current?.updateSave(saveRef.current);
    setSaveTick((t) => t + 1);
    setHud((prev) => ({
      ...prev,
      credits: saveRef.current.credits,
      level: saveRef.current.level,
      xp: saveRef.current.xp,
      maxCapacity: getMaxBagCapacity(saveRef.current),
      equippedTool: TOOLS.find((t) => t.id === saveRef.current.equippedTool) || TOOLS[0],
      activeVehicle: saveRef.current.activeVehicle
        ? VEHICLES.find((v) => v.id === saveRef.current.activeVehicle) || null
        : null,
    }));
  };

  const handlePlay = () => {
    engineRef.current?.audio.initOnGesture();
    setActiveTab(null);
    setPausedMenu(false);
    setScreenMode('playing');
  };

  const handleBuyOrEquipTool = (id: ToolId) => {
    const tool = TOOLS.find((t) => t.id === id);
    if (!tool) return;
    if (saveRef.current.ownedTools.includes(id)) {
      commitSave((s) => {
        s.equippedTool = id;
      });
      pushToast(`${tool.name} jihozlandi!`, 'info');
      return;
    }
    if (saveRef.current.credits < tool.price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= tool.price;
      s.ownedTools.push(id);
      s.equippedTool = id;
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${tool.name} sotib olindi!`, 'success');
  };

  const handleBuyOrEquipVehicle = (id: VehicleId) => {
    const v = VEHICLES.find((x) => x.id === id);
    if (!v) return;
    if (saveRef.current.ownedVehicles.includes(id)) {
      commitSave((s) => {
        s.activeVehicle = id;
      });
      pushToast(`${v.name} tanlandi!`, 'info');
      return;
    }
    if (saveRef.current.credits < v.price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= v.price;
      s.ownedVehicles.push(id);
      s.activeVehicle = id;
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${v.name} Garajga qo‘shildi!`, 'success');
  };

  const handleBuyUpgrade = (id: 'capacity' | 'speed' | 'power' | 'magnet') => {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const lvl = saveRef.current.upgrades[id];
    if (lvl >= def.maxLevel) return;
    const price = getUpgradePrice(def, lvl);
    if (saveRef.current.credits < price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= price;
      s.upgrades[id] += 1;
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${def.name} ${lvl + 1}-darajaga ko‘tarildi!`, 'success');
  };

  const handleUnlockSector = (id: SectorId) => {
    const sec = SECTORS.find((s) => s.id === id);
    if (!sec || saveRef.current.unlockedSectors.includes(id)) return;
    if (saveRef.current.credits < sec.unlockPrice) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= sec.unlockPrice;
      s.unlockedSectors.push(id);
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${sec.name} ochildi!`, 'success');
  };

  const handleClaimMission = (missionId: string) => {
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m || saveRef.current.claimedMissions.includes(missionId)) return;
    commitSave((s) => {
      s.claimedMissions.push(missionId);
      s.credits += m.rewardCredits;
      s.xp += m.rewardXp;
      let needed = getXpForLevel(s.level);
      while (s.xp >= needed) {
        s.xp -= needed;
        s.level += 1;
        needed = getXpForLevel(s.level);
      }
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`Topshiriq bajarildi! +$${m.rewardCredits}`, 'success');
  };

  const handleUpdateSettings = (next: Partial<GameSettings>) => {
    commitSave((s) => {
      s.settings = { ...s.settings, ...next };
    });
  };

  const handleResetSave = () => {
    const fresh = structuredClone(INITIAL_SAVE);
    saveRef.current = fresh;
    persistSaveData(fresh);
    engineRef.current?.updateSave(fresh);
    setSaveTick((t) => t + 1);
    pushToast('O‘yin progressi noldan boshlandi.', 'info');
  };

  const handleSelectCharacterPreset = (id: CharacterPresetId) => {
    const preset = CHARACTER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    if (saveRef.current.unlockedPresets.includes(id)) {
      commitSave((s) => {
        s.character = { ...s.character, preset: id };
      });
      pushToast(`${preset.name} tanlandi!`, 'info');
      return;
    }
    if (saveRef.current.credits < preset.price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= preset.price;
      s.unlockedPresets.push(id);
      s.character = { ...s.character, preset: id };
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${preset.name} ochildi!`, 'success');
  };

  const handleChangeSuitColor = (hex: string) => {
    commitSave((s) => {
      s.character = { ...s.character, suitColor: hex };
    });
  };

  const handleSelectHelmet = (id: HelmetStyleId) => {
    const helmet = HELMET_STYLES.find((h) => h.id === id);
    if (!helmet) return;
    if (saveRef.current.unlockedHelmets.includes(id)) {
      commitSave((s) => {
        s.character = { ...s.character, helmet: id };
      });
      return;
    }
    if (saveRef.current.credits < helmet.price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= helmet.price;
      s.unlockedHelmets.push(id);
      s.character = { ...s.character, helmet: id };
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${helmet.name} sotib olindi!`, 'success');
  };

  const handleSelectFace = (id: FaceStyleId) => {
    commitSave((s) => {
      s.character = { ...s.character, face: id };
    });
  };

  const handleSelectOutfit = (id: OutfitStyleId) => {
    const outfit = OUTFIT_STYLES.find((o) => o.id === id);
    if (!outfit) return;
    if (saveRef.current.unlockedOutfits.includes(id)) {
      commitSave((s) => {
        s.character = { ...s.character, outfit: id };
      });
      return;
    }
    if (saveRef.current.credits < outfit.price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= outfit.price;
      s.unlockedOutfits.push(id);
      s.character = { ...s.character, outfit: id };
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${outfit.name} sotib olindi!`, 'success');
  };

  const handleBuyCharacterUpgrade = (id: 'bounce' | 'charisma' | 'sprint') => {
    const def = CHARACTER_UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const lvl = saveRef.current.characterUpgrades[id];
    if (lvl >= def.maxLevel) return;
    const price = getUpgradePrice(def, lvl);
    if (saveRef.current.credits < price) {
      pushToast('Mablag‘ yetarli emas!', 'warn');
      return;
    }
    commitSave((s) => {
      s.credits -= price;
      s.characterUpgrades[id] += 1;
    });
    engineRef.current?.audio.playCashChime();
    pushToast(`${def.name} ${lvl + 1}-darajaga ko‘tarildi!`, 'success');
  };

  const handleTriggerEmote = (state: CharacterReactionState) => {
    engineRef.current?.triggerEmote(state, 1.55);
  };

  // Determine touch HUD visibility
  const showTouchControls =
    screenMode === 'playing' &&
    !activeTab &&
    !pausedMenu &&
    (saveRef.current.settings.controlMode === 'touch' ||
      (saveRef.current.settings.controlMode === 'auto' && isTouchDevice));

  // Suppress unused warning for saveTick
  void saveTick;

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#05070b]"
      onPointerDown={() => engineRef.current?.audio.initOnGesture()}
      onTouchStart={() => engineRef.current?.audio.initOnGesture()}
    >
      {/* Dedicated isolated WebGL mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {screenMode === 'title' && !activeTab && (
        <TitleScreen
          playerName={saveRef.current.playerName}
          level={saveRef.current.level}
          credits={saveRef.current.credits}
          onPlay={handlePlay}
          onOpenTab={(tab) => {
            engineRef.current?.audio.initOnGesture();
            setActiveTab(tab);
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {screenMode === 'playing' && (
        <GameHud
          hud={hud}
          muted={saveRef.current.settings.muted}
          onlineCount={mpPlayers.length}
          mpConnected={mpConnected}
          onOpenTab={(tab) => {
            setPausedMenu(false);
            setActiveTab(tab);
          }}
          onToggleMute={() =>
            handleUpdateSettings({ muted: !saveRef.current.settings.muted })
          }
          onPause={() => {
            setActiveTab(null);
            setPausedMenu(true);
          }}
          onInteract={() => engineRef.current?.triggerInteract()}
          onToggleVehicle={() => engineRef.current?.toggleVehicleMount()}
        />
      )}

      {/* Touch Controls for Android Landscape / Mobile */}
      {showTouchControls && (
        <TouchControls
          onMove={(x, y) =>
            engineRef.current?.setTouchInput({ moveX: x, moveY: y })
          }
          onCameraDelta={(dx, dy) => engineRef.current?.addCameraDelta(dx, dy)}
          onCleanChange={(active) =>
            engineRef.current?.setTouchInput({ clean: active })
          }
          onBoostChange={(active) =>
            engineRef.current?.setTouchInput({ boost: active })
          }
          onInteract={() => engineRef.current?.triggerInteract()}
          onJump={() => engineRef.current?.triggerJump()}
          onToggleVehicle={() => engineRef.current?.toggleVehicleMount()}
          inVehicle={hud.inVehicle}
          hasVehicle={Boolean(hud.activeVehicle)}
        />
      )}

      {/* Station Modals */}
      <StationModals
        activeTab={activeTab}
        isPausedMenu={pausedMenu}
        save={saveRef.current}
        mpConnected={mpConnected}
        mpRoomId={mpRoomId}
        mpMaxPlayers={mpMaxPlayers}
        mpPlayers={mpPlayers}
        mpChat={mpChat}
        botsEnabled={botsEnabled}
        onClose={() => {
          setActiveTab(null);
          setPausedMenu(false);
        }}
        onSwitchTab={(tab) => {
          setPausedMenu(false);
          setActiveTab(tab);
        }}
        onResumePlay={handlePlay}
        onBuyOrEquipTool={handleBuyOrEquipTool}
        onBuyOrEquipVehicle={handleBuyOrEquipVehicle}
        onMountVehicle={() => engineRef.current?.toggleVehicleMount()}
        onBuyUpgrade={handleBuyUpgrade}
        onUnlockSector={handleUnlockSector}
        onClaimMission={handleClaimMission}
        onUpdateSettings={handleUpdateSettings}
        onUpdateName={(name) => {
          commitSave((s) => {
            s.playerName = name;
          });
        }}
        onSelectCharacterPreset={handleSelectCharacterPreset}
        onChangeSuitColor={handleChangeSuitColor}
        onSelectHelmet={handleSelectHelmet}
        onSelectFace={handleSelectFace}
        onSelectOutfit={handleSelectOutfit}
        onBuyCharacterUpgrade={handleBuyCharacterUpgrade}
        onTriggerEmote={handleTriggerEmote}
        onJoinMultiplayer={(roomId, name) => {
          commitSave((s) => {
            s.playerName = name || 'Astronavt';
          });
          mpRef.current?.connect(roomId, name || 'Astronavt');
        }}
        onLeaveMultiplayer={() => mpRef.current?.disconnect()}
        onSendChat={(text) => mpRef.current?.sendChat(text)}
        onToggleBots={(enabled) => {
          setBotsEnabled(enabled);
          engineRef.current?.setLocalBotsEnabled(enabled);
        }}
        onResetSave={handleResetSave}
      />

      {/* Toast Notifications */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded-lg text-xs font-semibold border shadow-lg ${
              t.tone === 'success'
                ? 'bg-[#091814]/95 border-emerald-500/70 text-emerald-300'
                : t.tone === 'warn'
                  ? 'bg-[#1a1109]/95 border-amber-500/70 text-amber-300'
                  : 'bg-[#0a101d]/95 border-slate-700 text-slate-200'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
