export type ToolId =
  | 'toothbrush'
  | 'big_brush'
  | 'electric_cleaner'
  | 'vacuum'
  | 'space_vacuum'
  | 'robot_cleaner'
  | 'moon_sweeper'
  | 'mega_harvester';

export type VehicleId =
  | 'buggy'
  | 'rover'
  | 'collector_truck'
  | 'robo_crawler'
  | 'mega_tractor';

export type SectorId =
  | 'tranquility'
  | 'apollo_ridge'
  | 'mare_imbrium'
  | 'shackleton';

export interface ToolDef {
  id: ToolId;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  cleanSpeed: number; // kg per second base
  radius: number; // meters
  capacityBonus: number; // extra kg
  animStyle: 'scrub' | 'sweep' | 'spin' | 'suction' | 'plasma' | 'drone' | 'push' | 'orbital';
  accentColor: string;
}

export interface VehicleDef {
  id: VehicleId;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  maxSpeed: number;
  turnSpeed: number;
  cleanRadius: number;
  cleanSpeed: number;
  capacityBonus: number;
  wheels: number;
  accentColor: string;
}

export interface UpgradeDef {
  id: 'capacity' | 'speed' | 'power' | 'magnet';
  name: string;
  description: string;
  basePrice: number;
  priceMultiplier: number;
  maxLevel: number;
  unitLabel: string;
  perLevelBonus: number;
}

export interface SectorDef {
  id: SectorId;
  name: string;
  description: string;
  unlockPrice: number;
  valueMultiplier: number;
  dustDensity: number;
  centerX: number;
  centerZ: number;
  radius: number;
  color: string;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  type: 'collect_kg' | 'clean_crater' | 'repair_robots' | 'collect_debris' | 'deliver_base' | 'unlock_sector' | 'clean_area';
  target: number;
  rewardCredits: number;
  rewardXp: number;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  cameraSensitivity: number;
  graphicsQuality: 'ultra' | 'high' | 'medium';
  controlMode: 'auto' | 'pc' | 'touch';
  keyForward: string;
  keyBackward: string;
  keyLeft: string;
  keyRight: string;
  keyInteract: string;
  keySprint: string;
  keyClean: string;
}

export type CharacterPresetId = 'bobo' | 'luni_cat' | 'puff_bot' | 'kiki_alien';
export type HelmetStyleId = 'bubble' | 'open' | 'antenna' | 'gold_visor';
export type FaceStyleId = 'cheerful' | 'starry' | 'cheeky' | 'glasses';
export type OutfitStyleId = 'standard' | 'cape' | 'bowtie' | 'floaty';

export type CharacterReactionState =
  | 'none'
  | 'collect'
  | 'celebrate'
  | 'surprised'
  | 'fall'
  | 'mount';

export interface CharacterCustomization {
  preset: CharacterPresetId;
  suitColor: string;
  helmet: HelmetStyleId;
  face: FaceStyleId;
  outfit: OutfitStyleId;
}

export interface PlayerSaveData {
  playerName: string;
  credits: number;
  xp: number;
  level: number;
  dustInBag: number;
  totalDustCollected: number;
  totalDustSold: number;
  totalAreaCleaned: number;
  robotsRepaired: number;
  debrisCollected: number;
  craterCleanProgress: number;
  ownedTools: ToolId[];
  equippedTool: ToolId;
  ownedVehicles: VehicleId[];
  activeVehicle: VehicleId | null;
  unlockedSectors: SectorId[];
  upgrades: {
    capacity: number;
    speed: number;
    power: number;
    magnet: number;
  };
  character: CharacterCustomization;
  unlockedPresets: CharacterPresetId[];
  unlockedHelmets: HelmetStyleId[];
  unlockedOutfits: OutfitStyleId[];
  characterUpgrades: {
    bounce: number;
    charisma: number;
    sprint: number;
  };
  claimedMissions: string[];
  settings: GameSettings;
}

export interface RemotePlayerSnapshot {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  toolId: string;
  vehicleId: string | null;
  cleaning: boolean;
  level: number;
  character?: CharacterCustomization;
  isBot?: boolean;
}

export interface ChatEntry {
  id: string;
  senderId: string;
  senderName: string;
  color: string;
  text: string;
  ts: number;
}

export interface HudSnapshot {
  credits: number;
  xp: number;
  level: number;
  xpToNext: number;
  dustInBag: number;
  maxCapacity: number;
  isBagFull: boolean;
  currentSector: SectorDef;
  equippedTool: ToolDef;
  activeVehicle: VehicleDef | null;
  inVehicle: boolean;
  vehicleSpeedKmh: number;
  nearInteract: {
    type: 'sell' | 'vehicle' | 'robot' | 'debris' | 'sector_gate';
    label: string;
    sublabel?: string;
    id?: string;
  } | null;
  totalAreaCleaned: number;
  totalDustCollected: number;
  totalDustSold: number;
  robotsRepaired: number;
  debrisCollected: number;
  craterCleanProgress: number;
  playerPos: { x: number; z: number; rotY: number };
  minimapMarkers: {
    x: number;
    z: number;
    kind: 'base' | 'vehicle' | 'robot' | 'debris' | 'player' | 'bot' | 'crater';
    label?: string;
    color?: string;
  }[];
  fps: number;
}

export type ActiveMenuTab =
  | null
  | 'character'
  | 'garage'
  | 'shop'
  | 'upgrades'
  | 'missions'
  | 'multiplayer'
  | 'settings';
