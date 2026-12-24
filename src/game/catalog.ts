import {
  CharacterCustomization,
  CharacterPresetId,
  FaceStyleId,
  GameSettings,
  HelmetStyleId,
  MissionDef,
  OutfitStyleId,
  PlayerSaveData,
  SectorDef,
  ToolDef,
  UpgradeDef,
  VehicleDef,
} from './types';

export const TOOLS: ToolDef[] = [
  {
    id: 'toothbrush',
    name: 'Oddiy tish cho‘tkasi',
    subtitle: '1-darajali boshlang‘ich uskuna',
    description: 'Kichik cho‘tka — boshlanishida Oy changini qirib tozalash uchun.',
    price: 0,
    cleanSpeed: 1.8,
    radius: 1.25,
    capacityBonus: 0,
    animStyle: 'scrub',
    accentColor: '#94a3b8',
  },
  {
    id: 'big_brush',
    name: 'Katta cho‘tka',
    subtitle: 'Keng qamrovli supurgi',
    description: 'Keng cho‘tkali bosh qismi tufayli maydonni 2.5 barobar tezroq tozalaydi.',
    price: 120,
    cleanSpeed: 4.5,
    radius: 2.1,
    capacityBonus: 15,
    animStyle: 'sweep',
    accentColor: '#f59e0b',
  },
  {
    id: 'electric_cleaner',
    name: 'Elektr tozalagich',
    subtitle: 'Aylanuvchi qo‘sh diskli cho‘tka',
    description: 'Motorli aylanuvchi disklar zich Oy changini darhol ko‘taradi.',
    price: 420,
    cleanSpeed: 9.5,
    radius: 2.7,
    capacityBonus: 35,
    animStyle: 'spin',
    accentColor: '#38bdf8',
  },
  {
    id: 'vacuum',
    name: 'Changyutgich',
    subtitle: 'Orqa xaltali vakuum quvuri',
    description: 'Vakuumli so‘rish tizimi changni to‘g‘ridan-to‘g‘ri idishga tortadi.',
    price: 1100,
    cleanSpeed: 18,
    radius: 3.4,
    capacityBonus: 70,
    animStyle: 'suction',
    accentColor: '#22d3ee',
  },
  {
    id: 'space_vacuum',
    name: 'Kuchli kosmik changyutgich',
    subtitle: 'Qo‘sh turbinali krio-vakuum',
    description: 'Yuqori bosimli vakuum oqimi krater chetlarigacha bir zumda tozalaydi.',
    price: 2800,
    cleanSpeed: 34,
    radius: 4.4,
    capacityBonus: 140,
    animStyle: 'plasma',
    accentColor: '#818cf8',
  },
  {
    id: 'robot_cleaner',
    name: 'Robot tozalagich',
    subtitle: 'Avtonom yordamchi dron + qo‘l skaneri',
    description: 'Yoningizda uchib yuruvchi robot ham mustaqil ravishda chang yig‘adi.',
    price: 6500,
    cleanSpeed: 58,
    radius: 5.5,
    capacityBonus: 260,
    animStyle: 'drone',
    accentColor: '#34d399',
  },
  {
    id: 'moon_sweeper',
    name: 'Maxsus Oy tozalash mashinasi',
    subtitle: 'Sanoat barabanli tozalash agregati',
    description: 'Aylanuvchi titan barabanli og‘ir qo‘l agregati — keng hududlar uchun.',
    price: 14000,
    cleanSpeed: 95,
    radius: 7.0,
    capacityBonus: 450,
    animStyle: 'push',
    accentColor: '#fb923c',
  },
  {
    id: 'mega_harvester',
    name: 'Ulkan avtomatik tozalash texnikasi',
    subtitle: 'Orbital darajadagi giper-kombayn',
    description: 'Eng kuchli ko‘p kanalli magnit-vakuum tizimi. Kraterlarni soniyalarda tozalaydi.',
    price: 32000,
    cleanSpeed: 175,
    radius: 9.5,
    capacityBonus: 900,
    animStyle: 'orbital',
    accentColor: '#facc15',
  },
];

export const VEHICLES: VehicleDef[] = [
  {
    id: 'buggy',
    name: 'Kichik Oy mashinasi',
    subtitle: 'Tezkor 4 g‘ildirakli baggi',
    description: 'Tez harakatlanish va kichik chang izlarini tozalash uchun chaqqon transport.',
    price: 750,
    maxSpeed: 22,
    turnSpeed: 2.5,
    cleanRadius: 3.0,
    cleanSpeed: 14,
    capacityBonus: 120,
    wheels: 4,
    accentColor: '#f59e0b',
  },
  {
    id: 'rover',
    name: 'Kosmik rover',
    subtitle: '6 g‘ildirakli NASA ilmiy roveri',
    description: 'Quyosh batareyali, barqaror va o‘rta sig‘imli vakuum tizimiga ega rover.',
    price: 2600,
    maxSpeed: 26,
    turnSpeed: 2.1,
    cleanRadius: 4.5,
    cleanSpeed: 32,
    capacityBonus: 320,
    wheels: 6,
    accentColor: '#e2e8f0',
  },
  {
    id: 'collector_truck',
    name: 'Katta chang yig‘uvchi mashina',
    subtitle: 'Og‘ir yuk tashuvchi bunker-mashina',
    description: 'Oldingi keng supurgi va ulkan chang bunkeri bilan katta yuklarni tashiydi.',
    price: 7200,
    maxSpeed: 20,
    turnSpeed: 1.75,
    cleanRadius: 6.2,
    cleanSpeed: 64,
    capacityBonus: 850,
    wheels: 6,
    accentColor: '#fb923c',
  },
  {
    id: 'robo_crawler',
    name: 'Avtomatik robot mashina',
    subtitle: 'AI boshqaruvli plazma-tozalagich',
    description: 'Keng plazma-cho‘tka panjarasi bilan yo‘lidagi barcha changni bir zumda yutadi.',
    price: 16500,
    maxSpeed: 30,
    turnSpeed: 2.4,
    cleanRadius: 8.0,
    cleanSpeed: 115,
    capacityBonus: 1600,
    wheels: 4,
    accentColor: '#38bdf8',
  },
  {
    id: 'mega_tractor',
    name: 'Ulkan tozalash traktori',
    subtitle: '8 g‘ildirakli gigant Oy traktori',
    description: 'Oy yuzasidagi eng qudratli tozalash texnikasi. Ulkan maydonlarni bir o‘tishda tozalaydi.',
    price: 38000,
    maxSpeed: 24,
    turnSpeed: 1.5,
    cleanRadius: 11.5,
    cleanSpeed: 220,
    capacityBonus: 3600,
    wheels: 8,
    accentColor: '#facc15',
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'capacity',
    name: 'Katta ombor',
    description: 'Chang saqlash idishi sig‘imini har darajada +45 kg ga oshiradi.',
    basePrice: 90,
    priceMultiplier: 1.65,
    maxLevel: 12,
    unitLabel: 'kg',
    perLevelBonus: 45,
  },
  {
    id: 'speed',
    name: 'Tezlik kuchaytirgich',
    description: 'Skafandr va transport tezligini har darajada +12% ga oshiradi.',
    basePrice: 110,
    priceMultiplier: 1.7,
    maxLevel: 10,
    unitLabel: '%',
    perLevelBonus: 12,
  },
  {
    id: 'power',
    name: 'Tozalash quvvati',
    description: 'Barcha uskunalarning chang yig‘ish tezligini +18% ga oshiradi.',
    basePrice: 130,
    priceMultiplier: 1.75,
    maxLevel: 12,
    unitLabel: '%',
    perLevelBonus: 18,
  },
  {
    id: 'magnet',
    name: 'Magnit yig‘gich',
    description: 'Atrofdagi chang zarralari va kosmik chiqindilarni avtomatik tortadi.',
    basePrice: 200,
    priceMultiplier: 1.85,
    maxLevel: 8,
    unitLabel: 'm',
    perLevelBonus: 2.5,
  },
];

export const SECTORS: SectorDef[] = [
  {
    id: 'tranquility',
    name: 'Tranquility Bazasi Atrofi',
    description: 'NASA kosmik bazasi joylashgan tinch hudud. Boshlang‘ich chang qatlami.',
    unlockPrice: 0,
    valueMultiplier: 1.0,
    dustDensity: 1.0,
    centerX: 0,
    centerZ: 0,
    radius: 85,
    color: '#38bdf8',
  },
  {
    id: 'apollo_ridge',
    name: 'Apollo Tizmasi va Krateri',
    description: 'Titan oksidiga boy kraterlar zonasi. Chang narxi 1.6x qimmatroq!',
    unlockPrice: 800,
    valueMultiplier: 1.6,
    dustDensity: 1.4,
    centerX: 115,
    centerZ: -70,
    radius: 85,
    color: '#f59e0b',
  },
  {
    id: 'mare_imbrium',
    name: 'Mare Imbrium Chang Tekisligi',
    description: 'Qalin regolit va ko‘plab kosmik chiqindilar hududi. 2.4x daromad!',
    unlockPrice: 3500,
    valueMultiplier: 2.4,
    dustDensity: 1.9,
    centerX: -120,
    centerZ: -85,
    radius: 90,
    color: '#a78bfa',
  },
  {
    id: 'shackleton',
    name: 'Shackleton Chuqur Havzasi',
    description: 'Eng qimmat Geliy-3 changlari makoni. Har kilogramm uchun 3.8x mukofot!',
    unlockPrice: 12000,
    valueMultiplier: 3.8,
    dustDensity: 2.6,
    centerX: 0,
    centerZ: -155,
    radius: 95,
    color: '#34d399',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_100kg',
    title: '100 kg Oy changini yig‘',
    description: 'Oy yuzasidan jami 100 kg regolit changini to‘plang.',
    type: 'collect_kg',
    target: 100,
    rewardCredits: 300,
    rewardXp: 120,
  },
  {
    id: 'm_deliver',
    title: 'Bazaga material yetkaz',
    description: 'Yig‘ilgan Oy changini NASA bazasidagi qayta ishlash terminaliga soting (250 kg).',
    type: 'deliver_base',
    target: 250,
    rewardCredits: 650,
    rewardXp: 200,
  },
  {
    id: 'm_debris',
    title: 'Maxsus kosmik chiqindilarni yig‘',
    description: 'Oy yuzasida sochilgan sun’iy yo‘ldosh bo‘laklari va metall chiqindilarni (8 ta) yig‘ing.',
    type: 'collect_debris',
    target: 8,
    rewardCredits: 950,
    rewardXp: 280,
  },
  {
    id: 'm_robots',
    title: 'Buzilgan robotni ta’mirla',
    description: 'Xaritada belgilangan nosoz Oy robotlariga yaqinlashib E tugmasi bilan ta’mirlang (4 ta).',
    type: 'repair_robots',
    target: 4,
    rewardCredits: 1400,
    rewardXp: 360,
  },
  {
    id: 'm_crater',
    title: 'Katta kraterni tozala',
    description: 'Apollo Katta Krateri tubidagi chang qatlamini kamida 80% tozalang.',
    type: 'clean_crater',
    target: 80,
    rewardCredits: 2200,
    rewardXp: 520,
  },
  {
    id: 'm_sector',
    title: 'Yangi hududni och',
    description: 'Iqtisodiyot orqali kamida 2 ta Oy hududini oching.',
    type: 'unlock_sector',
    target: 2,
    rewardCredits: 1800,
    rewardXp: 450,
  },
  {
    id: 'm_huge_area',
    title: 'Ulkan maydonni tozalash',
    description: 'Jami 2,500 m² Oy yuzasini changdan tozalab yaltirating.',
    type: 'clean_area',
    target: 2500,
    rewardCredits: 4800,
    rewardXp: 900,
  },
];

export interface CharacterPresetDef {
  id: CharacterPresetId;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  skinTint: string;
}

export interface HelmetStyleDef {
  id: HelmetStyleId;
  name: string;
  price: number;
}

export interface FaceStyleDef {
  id: FaceStyleId;
  name: string;
  eyeColor: string;
}

export interface OutfitStyleDef {
  id: OutfitStyleId;
  name: string;
  description: string;
  price: number;
}

export interface CharacterUpgradeDef {
  id: 'bounce' | 'charisma' | 'sprint';
  name: string;
  description: string;
  basePrice: number;
  priceMultiplier: number;
  maxLevel: number;
  unitLabel: string;
  perLevelBonus: number;
}

export const CHARACTER_PRESETS: CharacterPresetDef[] = [
  {
    id: 'bobo',
    name: 'Bobo-Kosmo',
    subtitle: 'Quvnoq dumaloq astronavt',
    description: 'Katta ko‘zli, qizil yonoqli va har doim tabassum qiluvchi bosh qahramon.',
    price: 0,
    skinTint: '#ffd7ba',
  },
  {
    id: 'luni_cat',
    name: 'Luni-Mushuk',
    subtitle: 'Koinot mushukchasi',
    description: 'Quloqlari dikkaygan, mo‘ylovli va juda chaqqon kosmik mushuk!',
    price: 450,
    skinTint: '#fde68a',
  },
  {
    id: 'puff_bot',
    name: 'Puff-Robot',
    subtitle: 'Yoqimtoy mini-robot',
    description: 'Yaltiroq LED ko‘zli va antennali do‘stona robot-tozalovchi.',
    price: 950,
    skinTint: '#cbd5e1',
  },
  {
    id: 'kiki_alien',
    name: 'Kiki-O‘zga sayyoralik',
    subtitle: 'Ikki antennali Oy do‘sti',
    description: 'Sakrab turuvchi qo‘sh antennali va yulduzli ko‘zli quvnoq mehmon!',
    price: 1800,
    skinTint: '#a7f3d0',
  },
];

export const SUIT_COLORS: { id: string; name: string; hex: string }[] = [
  { id: 'white', name: 'NASA Oq', hex: '#f1f5f9' },
  { id: 'amber', name: 'Oltin Apelsin', hex: '#f59e0b' },
  { id: 'cyan', name: 'Kosmik Moviy', hex: '#38bdf8' },
  { id: 'pink', name: 'Qulupnay Pushti', hex: '#fb7185' },
  { id: 'mint', name: 'Yalpiz Yashil', hex: '#34d399' },
  { id: 'violet', name: 'Binafsha', hex: '#a78bfa' },
  { id: 'crimson', name: 'Qizil Mars', hex: '#ef4444' },
];

export const HELMET_STYLES: HelmetStyleDef[] = [
  { id: 'bubble', name: 'Shaffof Pufak Shlem', price: 0 },
  { id: 'open', name: 'Ochiq Qalpoqcha', price: 150 },
  { id: 'antenna', name: 'Antennali Kapitan', price: 400 },
  { id: 'gold_visor', name: 'Oltin Quyosh Vizori', price: 750 },
];

export const FACE_STYLES: FaceStyleDef[] = [
  { id: 'cheerful', name: 'Katta Quvnoq', eyeColor: '#2563eb' },
  { id: 'starry', name: 'Yulduzli Ko‘zlar', eyeColor: '#7c3aed' },
  { id: 'cheeky', name: 'Ayyorona Tabassum', eyeColor: '#059669' },
  { id: 'glasses', name: 'Kosmik Ko‘zoynak', eyeColor: '#0284c7' },
];

export const OUTFIT_STYLES: OutfitStyleDef[] = [
  { id: 'standard', name: 'Klassik Skafandr', description: 'Yulduzli nishonli asosiy kiyim.', price: 0 },
  { id: 'cape', name: 'Super Qahramon Plashi', description: 'Yugurganda hilpiraydigan qizil plash!', price: 320 },
  { id: 'bowtie', name: 'Kulgili Galstuk-Kapalak', description: 'VIP oltin nishon va katta kapalak galstuk.', price: 580 },
  { id: 'floaty', name: 'O‘rdakcha Halqa', description: 'Belga taqiladigan kulgili sariq halqa!', price: 890 },
];

export const CHARACTER_UPGRADES: CharacterUpgradeDef[] = [
  {
    id: 'bounce',
    name: 'Prujina Etiklar',
    description: 'Sakrash balandligi va kulgili cho‘zilish kuchini +15% oshiradi.',
    basePrice: 120,
    priceMultiplier: 1.65,
    maxLevel: 8,
    unitLabel: '%',
    perLevelBonus: 15,
  },
  {
    id: 'charisma',
    name: 'Quvnoq Jilva (Bonus)',
    description: 'Chang sotishda va XP olishda +8% qo‘shimcha daromad beradi.',
    basePrice: 160,
    priceMultiplier: 1.75,
    maxLevel: 10,
    unitLabel: '%',
    perLevelBonus: 8,
  },
  {
    id: 'sprint',
    name: 'Turbinali Oyoqlar',
    description: 'Personajning yugurish va aylanish tezligini +10% ga tezlashtiradi.',
    basePrice: 140,
    priceMultiplier: 1.7,
    maxLevel: 8,
    unitLabel: '%',
    perLevelBonus: 10,
  },
];

export const DEFAULT_CHARACTER: CharacterCustomization = {
  preset: 'bobo',
  suitColor: '#f1f5f9',
  helmet: 'bubble',
  face: 'cheerful',
  outfit: 'standard',
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
  cameraSensitivity: 1.0,
  graphicsQuality: 'high',
  controlMode: 'auto',
  keyForward: 'KeyW',
  keyBackward: 'KeyS',
  keyLeft: 'KeyA',
  keyRight: 'KeyD',
  keyInteract: 'KeyE',
  keySprint: 'ShiftLeft',
  keyClean: 'Space',
};

export const INITIAL_SAVE: PlayerSaveData = {
  playerName: 'Astronavt-01',
  credits: 0,
  xp: 0,
  level: 1,
  dustInBag: 0,
  totalDustCollected: 0,
  totalDustSold: 0,
  totalAreaCleaned: 0,
  robotsRepaired: 0,
  debrisCollected: 0,
  craterCleanProgress: 0,
  ownedTools: ['toothbrush'],
  equippedTool: 'toothbrush',
  ownedVehicles: [],
  activeVehicle: null,
  unlockedSectors: ['tranquility'],
  upgrades: {
    capacity: 0,
    speed: 0,
    power: 0,
    magnet: 0,
  },
  character: { ...DEFAULT_CHARACTER },
  unlockedPresets: ['bobo'],
  unlockedHelmets: ['bubble'],
  unlockedOutfits: ['standard'],
  characterUpgrades: {
    bounce: 0,
    charisma: 0,
    sprint: 0,
  },
  claimedMissions: [],
  settings: { ...DEFAULT_SETTINGS },
};

export function getXpForLevel(level: number): number {
  return Math.round(120 * Math.pow(1.38, level - 1));
}

export function getMaxBagCapacity(save: PlayerSaveData): number {
  const tool = TOOLS.find((t) => t.id === save.equippedTool) || TOOLS[0];
  const vehicle = save.activeVehicle
    ? VEHICLES.find((v) => v.id === save.activeVehicle) || null
    : null;
  const upgradeBonus = save.upgrades.capacity * UPGRADES[0].perLevelBonus;
  return 35 + tool.capacityBonus + (vehicle ? vehicle.capacityBonus : 0) + upgradeBonus;
}

export function getUpgradePrice(
  def: { basePrice: number; priceMultiplier: number },
  currentLevel: number,
): number {
  return Math.round(def.basePrice * Math.pow(def.priceMultiplier, currentLevel));
}

export const SAVE_STORAGE_KEY = 'moon_tycoon_3d_save_v1';

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_SAVE);
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    return {
      ...structuredClone(INITIAL_SAVE),
      ...parsed,
      upgrades: {
        ...INITIAL_SAVE.upgrades,
        ...(parsed.upgrades || {}),
      },
      character: {
        ...DEFAULT_CHARACTER,
        ...(parsed.character || {}),
      },
      unlockedPresets: parsed.unlockedPresets?.length ? parsed.unlockedPresets : ['bobo'],
      unlockedHelmets: parsed.unlockedHelmets?.length ? parsed.unlockedHelmets : ['bubble'],
      unlockedOutfits: parsed.unlockedOutfits?.length ? parsed.unlockedOutfits : ['standard'],
      characterUpgrades: {
        ...INITIAL_SAVE.characterUpgrades,
        ...(parsed.characterUpgrades || {}),
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return structuredClone(INITIAL_SAVE);
  }
}

export function persistSaveData(save: PlayerSaveData): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota errors
  }
}

