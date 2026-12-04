/**
 * Pure multi-room architectural house floorplan, collision solver,
 * Signal Tracker ("Sinyal Takip Cihazı") proximity calculator,
 * and hidden-object / visible-resident placement for Safe-House interiors.
 * Every map has a distinct interior architecture, room dimensions, doorway layout,
 * floor materials, visual theme, lighting palette, and furniture arrangement.
 */

import type { GameMapId } from './maps';
import type { HouseLootSpot } from './types';

export const HOUSE_WORLD_W = 820;
export const HOUSE_WORLD_H = 520;
export const HOUSE_PLAYER_RADIUS = 16;
export const AUTO_DISCOVER_RADIUS = 44;
export const SURVIVOR_KISS_RADIUS = 72;

export type HouseRoomKind = 'hallway' | 'living' | 'kitchen' | 'bedroom';

export type HouseFloorStyle =
  | 'hardwood'
  | 'tile'
  | 'warm_oak'
  | 'parquet'
  | 'steel_plate'
  | 'foundry_grate'
  | 'epoxy_lab'
  | 'cargo_deck'
  | 'ice_deck'
  | 'cryo_tile'
  | 'sandstone'
  | 'woven_clay'
  | 'obsidian_stone'
  | 'magma_slate';

export interface HouseRoomZone {
  id: HouseRoomKind;
  nameTr: string;
  nameEn: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorStyle: HouseFloorStyle;
}

export interface HouseRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HouseFurnitureItem extends HouseRect {
  id: string;
  kind:
    | 'sofa'
    | 'coffee_table'
    | 'bookshelf'
    | 'tv_stand'
    | 'counter'
    | 'fridge'
    | 'dining_table'
    | 'bed'
    | 'wardrobe'
    | 'nightstand'
    | 'rug_living'
    | 'rug_bedroom'
    | 'doormat'
    | 'lamp'
    | 'plant';
  solid: boolean;
  labelTr?: string;
}

export interface HouseLampLight {
  x: number;
  y: number;
  radius: number;
  color: string;
}

export interface HiddenSpotCoord {
  spotId: string;
  roomId: HouseRoomKind;
  x: number;
  y: number;
}

export interface HouseInteriorTheme {
  backdropColor: string;
  wallOuterColor: string;
  wallFillColor: string;
  wallInnerColor: string;
  thresholdColor: string;
  labelColor: string;
  rugPrimaryColor: string;
  rugPrimaryTrim: string;
  rugSecondaryColor: string;
  rugSecondaryTrim: string;
  doormatColor: string;
  doormatBorder: string;
  doormatTextColor: string;
  doormatLabel: string;
}

export interface HouseRoutingGraph {
  roomHubs: Record<HouseRoomKind, { x: number; y: number }>;
  doorHallLiving: { x: number; y: number };
  doorLivingKitchen: { x: number; y: number };
  doorHallBed: { x: number; y: number };
  doorBedKitchen: { x: number; y: number };
  kitchenEastClear?: { x: number; y: number };
  kitchenEastBounds?: { minX: number; maxY: number };
}

export interface HouseFloorplan {
  mapId: GameMapId;
  width: number;
  height: number;
  theme: HouseInteriorTheme;
  rooms: HouseRoomZone[];
  walls: HouseRect[];
  furniture: HouseFurnitureItem[];
  lights: HouseLampLight[];
  playerSpawn: { x: number; y: number };
  survivorPos: { x: number; y: number; roomId: HouseRoomKind; roomNameTr: string };
  hiddenSpotCoords: Record<string, HiddenSpotCoord>;
  doorwayMarkers: Array<{ x: number; y: number; w: number; h: number }>;
  routing: HouseRoutingGraph;
}

export type SignalTier = 'done' | 'weak' | 'medium' | 'strong' | 'hot' | 'found';

export interface SignalReading {
  remainingCount: number;
  nearestSpotId: string | null;
  distancePx: number;
  signalPct: number; // 0..100
  bars: number; // 0..5
  tier: SignalTier;
  pulseHz: number;
  autoDiscoverSpotId: string | null;
}

interface MapInteriorBlueprint {
  splitX: number;
  splitY: number;
  doorHL: [number, number]; // horizontal doorway between living & hallway [x1, x2]
  doorBK: [number, number]; // horizontal doorway between kitchen & bedroom [x1, x2]
  doorLK: [number, number]; // vertical doorway between living & kitchen [y1, y2]
  doorHB: [number, number]; // vertical doorway between hallway & bedroom [y1, y2]
  roomMeta: Record<HouseRoomKind, { nameTr: string; nameEn: string; floorStyle: HouseFloorStyle }>;
  theme: HouseInteriorTheme;
  furniture: HouseFurnitureItem[];
  lights: HouseLampLight[];
  playerSpawn: { x: number; y: number };
  survivorCandidates: Array<{ x: number; y: number; roomId: HouseRoomKind; roomNameTr: string }>;
  lootPoolByRoom: Record<HouseRoomKind, Array<{ x: number; y: number }>>;
  roomHubs: Record<HouseRoomKind, { x: number; y: number }>;
  kitchenEastClear?: { x: number; y: number };
  kitchenEastBounds?: { minX: number; maxY: number };
}

function hashKey(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const MAP_BLUEPRINTS: Record<GameMapId, MapInteriorBlueprint> = {
  standard: {
    splitX: 420,
    splitY: 276,
    doorHL: [188, 282],
    doorBK: [578, 668],
    doorLK: [118, 208],
    doorHB: [346, 436],
    roomMeta: {
      living: { nameTr: 'Oturma Odası', nameEn: 'Living Room', floorStyle: 'hardwood' },
      kitchen: { nameTr: 'Mutfak', nameEn: 'Kitchen', floorStyle: 'tile' },
      hallway: { nameTr: 'Giriş Holü', nameEn: 'Entrance Hall', floorStyle: 'parquet' },
      bedroom: { nameTr: 'Yatak Odası', nameEn: 'Bedroom', floorStyle: 'warm_oak' },
    },
    theme: {
      backdropColor: '#0d0c0b',
      wallOuterColor: '#0a0908',
      wallFillColor: '#2d2721',
      wallInnerColor: '#473e34',
      thresholdColor: '#6b4c2e',
      labelColor: 'rgba(246, 232, 206, 0.34)',
      rugPrimaryColor: '#6e2e2a',
      rugPrimaryTrim: '#d4a159',
      rugSecondaryColor: '#334a54',
      rugSecondaryTrim: '#7ea6b5',
      doormatColor: '#694e32',
      doormatBorder: '#332415',
      doormatTextColor: '#d9c4a3',
      doormatLabel: 'GİRİŞ',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 108, y: 88, w: 204, h: 122, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 538, y: 344, w: 170, h: 118, solid: false },
      { id: 'doormat', kind: 'doormat', x: 76, y: 448, w: 72, h: 42, solid: false },
      { id: 'sofa', kind: 'sofa', x: 42, y: 92, w: 54, h: 122, solid: true, labelTr: 'Koltuk' },
      { id: 'coffee_table', kind: 'coffee_table', x: 146, y: 124, w: 74, h: 46, solid: true, labelTr: 'Sehpa' },
      { id: 'bookshelf', kind: 'bookshelf', x: 38, y: 24, w: 128, h: 30, solid: true, labelTr: 'Kitaplık' },
      { id: 'tv_stand', kind: 'tv_stand', x: 254, y: 24, w: 112, h: 28, solid: true, labelTr: 'TV Ünitesi' },
      { id: 'lamp_living', kind: 'lamp', x: 368, y: 42, w: 24, h: 24, solid: true },
      { id: 'plant_living', kind: 'plant', x: 34, y: 228, w: 26, h: 26, solid: true },
      { id: 'counter_top', kind: 'counter', x: 458, y: 22, w: 236, h: 42, solid: true, labelTr: 'Mutfak Tezgahı' },
      { id: 'fridge', kind: 'fridge', x: 724, y: 22, w: 68, h: 54, solid: true, labelTr: 'Buzdolabı' },
      { id: 'dining_table', kind: 'dining_table', x: 548, y: 130, w: 118, h: 68, solid: true, labelTr: 'Yemek Masası' },
      { id: 'plant_kitchen', kind: 'plant', x: 760, y: 218, w: 28, h: 28, solid: true },
      { id: 'hall_shelf', kind: 'bookshelf', x: 34, y: 312, w: 94, h: 30, solid: true, labelTr: 'Vestiyer' },
      { id: 'hall_lamp', kind: 'lamp', x: 366, y: 464, w: 24, h: 24, solid: true },
      { id: 'bed', kind: 'bed', x: 658, y: 342, w: 132, h: 124, solid: true, labelTr: 'Yatak' },
      { id: 'nightstand', kind: 'nightstand', x: 746, y: 302, w: 42, h: 32, solid: true, labelTr: 'Komodin' },
      { id: 'wardrobe', kind: 'wardrobe', x: 454, y: 462, w: 136, h: 34, solid: true, labelTr: 'Gardırop' },
      { id: 'bed_lamp', kind: 'lamp', x: 462, y: 304, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 380, y: 54, radius: 195, color: 'rgba(255, 200, 118, 0.24)' },
      { x: 606, y: 150, radius: 205, color: 'rgba(220, 240, 255, 0.18)' },
      { x: 474, y: 316, radius: 195, color: 'rgba(255, 184, 128, 0.24)' },
      { x: 378, y: 474, radius: 170, color: 'rgba(255, 206, 132, 0.20)' },
    ],
    playerSpawn: { x: 112, y: 418 },
    survivorCandidates: [
      { x: 312, y: 156, roomId: 'living', roomNameTr: 'Oturma Odası' },
      { x: 562, y: 392, roomId: 'bedroom', roomNameTr: 'Yatak Odası' },
      { x: 710, y: 156, roomId: 'kitchen', roomNameTr: 'Mutfak' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 108, y: 78 },
        { x: 342, y: 84 },
        { x: 120, y: 234 },
      ],
      kitchen: [
        { x: 504, y: 92 },
        { x: 742, y: 110 },
        { x: 484, y: 232 },
      ],
      bedroom: [
        { x: 518, y: 432 },
        { x: 618, y: 396 },
        { x: 710, y: 320 },
      ],
      hallway: [
        { x: 78, y: 368 },
        { x: 314, y: 462 },
      ],
    },
    roomHubs: {
      hallway: { x: 235, y: 388 },
      living: { x: 264, y: 186 },
      kitchen: { x: 623, y: 224 },
      bedroom: { x: 560, y: 388 },
    },
    kitchenEastClear: { x: 706, y: 224 },
    kitchenEastBounds: { minX: 664, maxY: 218 },
  },

  industrial_foundry: {
    splitX: 344,
    splitY: 236,
    doorHL: [124, 218],
    doorBK: [516, 610],
    doorLK: [74, 166],
    doorHB: [334, 426],
    roomMeta: {
      living: { nameTr: 'Kontrol Merkezi', nameEn: 'Control Bay', floorStyle: 'steel_plate' },
      kitchen: { nameTr: 'Pota & Tezgah Odası', nameEn: 'Smelter Workshop', floorStyle: 'foundry_grate' },
      hallway: { nameTr: 'Döküm Giriş Kilidi', nameEn: 'Foundry Airlock', floorStyle: 'steel_plate' },
      bedroom: { nameTr: 'Ustabaşı Ranzası', nameEn: 'Foreman Quarters', floorStyle: 'foundry_grate' },
    },
    theme: {
      backdropColor: '#120d0a',
      wallOuterColor: '#090605',
      wallFillColor: '#3a271f',
      wallInnerColor: '#5c3d2d',
      thresholdColor: '#b06424',
      labelColor: 'rgba(255, 196, 140, 0.36)',
      rugPrimaryColor: '#4c2c1f',
      rugPrimaryTrim: '#f08b36',
      rugSecondaryColor: '#362d2a',
      rugSecondaryTrim: '#d97a2b',
      doormatColor: '#47362b',
      doormatBorder: '#e38229',
      doormatTextColor: '#ffd4a3',
      doormatLabel: 'KİLİT',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 96, y: 74, w: 180, h: 110, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 464, y: 318, w: 170, h: 116, solid: false },
      { id: 'doormat', kind: 'doormat', x: 58, y: 442, w: 76, h: 44, solid: false },
      { id: 'tv_stand', kind: 'tv_stand', x: 42, y: 24, w: 150, h: 30, solid: true, labelTr: 'Kontrol Konsolu' },
      { id: 'bookshelf', kind: 'bookshelf', x: 26, y: 82, w: 34, h: 110, solid: true, labelTr: 'Alet Rafı' },
      { id: 'coffee_table', kind: 'coffee_table', x: 224, y: 168, w: 88, h: 42, solid: true, labelTr: 'Kaynak Masası' },
      { id: 'lamp_living', kind: 'lamp', x: 304, y: 28, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 412, y: 22, w: 240, h: 42, solid: true, labelTr: 'Döküm Tezgahı' },
      { id: 'fridge', kind: 'fridge', x: 714, y: 24, w: 72, h: 56, solid: true, labelTr: 'Soğutma Tankı' },
      { id: 'dining_table', kind: 'dining_table', x: 664, y: 148, w: 108, h: 54, solid: true, labelTr: 'Örs Masası' },
      { id: 'hall_shelf', kind: 'bookshelf', x: 28, y: 268, w: 92, h: 32, solid: true, labelTr: 'Soyunma Dolabı' },
      { id: 'sofa', kind: 'sofa', x: 240, y: 444, w: 82, h: 44, solid: true, labelTr: 'Vardiya Bankı' },
      { id: 'bed', kind: 'bed', x: 656, y: 354, w: 132, h: 124, solid: true, labelTr: 'Ustabaşı Ranzası' },
      { id: 'nightstand', kind: 'nightstand', x: 742, y: 274, w: 46, h: 34, solid: true, labelTr: 'Kasa' },
      { id: 'wardrobe', kind: 'wardrobe', x: 408, y: 458, w: 146, h: 34, solid: true, labelTr: 'Çelik Dolap' },
      { id: 'bed_lamp', kind: 'lamp', x: 384, y: 272, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 316, y: 40, radius: 205, color: 'rgba(255, 128, 48, 0.28)' },
      { x: 564, y: 112, radius: 220, color: 'rgba(255, 152, 64, 0.24)' },
      { x: 396, y: 284, radius: 195, color: 'rgba(255, 114, 38, 0.25)' },
      { x: 120, y: 396, radius: 175, color: 'rgba(245, 166, 72, 0.22)' },
    ],
    playerSpawn: { x: 96, y: 394 },
    survivorCandidates: [
      { x: 248, y: 94, roomId: 'living', roomNameTr: 'Kontrol Merkezi' },
      { x: 563, y: 356, roomId: 'bedroom', roomNameTr: 'Ustabaşı Ranzası' },
      { x: 642, y: 102, roomId: 'kitchen', roomNameTr: 'Pota & Tezgah Odası' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 100, y: 110 },
        { x: 264, y: 78 },
        { x: 104, y: 204 },
      ],
      kitchen: [
        { x: 432, y: 108 },
        { x: 454, y: 196 },
        { x: 656, y: 96 },
      ],
      bedroom: [
        { x: 462, y: 318 },
        { x: 604, y: 444 },
        { x: 678, y: 294 },
      ],
      hallway: [
        { x: 76, y: 342 },
        { x: 278, y: 320 },
      ],
    },
    roomHubs: {
      hallway: { x: 171, y: 380 },
      living: { x: 171, y: 120 },
      kitchen: { x: 563, y: 120 },
      bedroom: { x: 563, y: 380 },
    },
  },

  toxic_harbor: {
    splitX: 486,
    splitY: 224,
    doorHL: [216, 310],
    doorBK: [614, 708],
    doorLK: [72, 164],
    doorHB: [322, 414],
    roomMeta: {
      living: { nameTr: 'Biyokimya Laboratuvarı', nameEn: 'Biochem Lab', floorStyle: 'epoxy_lab' },
      kitchen: { nameTr: 'Dekontaminasyon Odası', nameEn: 'Decon Bay', floorStyle: 'cargo_deck' },
      hallway: { nameTr: 'İskele Kargo Girişi', nameEn: 'Pier Cargo Entry', floorStyle: 'cargo_deck' },
      bedroom: { nameTr: 'Liman Mürettebat Kabini', nameEn: 'Harbor Crew Cabin', floorStyle: 'epoxy_lab' },
    },
    theme: {
      backdropColor: '#071211',
      wallOuterColor: '#050c0b',
      wallFillColor: '#1d3633',
      wallInnerColor: '#2d524c',
      thresholdColor: '#3b8c6e',
      labelColor: 'rgba(154, 245, 206, 0.36)',
      rugPrimaryColor: '#1b3e3a',
      rugPrimaryTrim: '#57e3a6',
      rugSecondaryColor: '#223845',
      rugSecondaryTrim: '#63c7d6',
      doormatColor: '#1e3a33',
      doormatBorder: '#57e3a6',
      doormatTextColor: '#b7ffdd',
      doormatLabel: 'KARANTİNA',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 140, y: 78, w: 210, h: 106, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 564, y: 284, w: 156, h: 108, solid: false },
      { id: 'doormat', kind: 'doormat', x: 74, y: 442, w: 82, h: 42, solid: false },
      { id: 'counter_lab', kind: 'counter', x: 44, y: 22, w: 230, h: 40, solid: true, labelTr: 'Deney Tezgahı' },
      { id: 'tv_stand', kind: 'tv_stand', x: 330, y: 22, w: 116, h: 30, solid: true, labelTr: 'Biyo-Monitör' },
      { id: 'sofa', kind: 'sofa', x: 36, y: 94, w: 50, h: 106, solid: true, labelTr: 'Kabin Sediri' },
      { id: 'coffee_table', kind: 'coffee_table', x: 344, y: 158, w: 92, h: 42, solid: true, labelTr: 'Numune Masası' },
      { id: 'plant_living', kind: 'plant', x: 112, y: 184, w: 26, h: 26, solid: true },
      { id: 'counter_top', kind: 'counter', x: 526, y: 24, w: 164, h: 38, solid: true, labelTr: 'Arındırma Evyesi' },
      { id: 'fridge', kind: 'fridge', x: 722, y: 24, w: 66, h: 54, solid: true, labelTr: 'Kriyo Dolap' },
      { id: 'plant_kitchen', kind: 'plant', x: 756, y: 178, w: 28, h: 28, solid: true },
      { id: 'hall_shelf', kind: 'bookshelf', x: 36, y: 258, w: 136, h: 34, solid: true, labelTr: 'Kargo Sandıkları' },
      { id: 'dining_table', kind: 'dining_table', x: 326, y: 424, w: 116, h: 58, solid: true, labelTr: 'Sevkiyat Masası' },
      { id: 'hall_lamp', kind: 'lamp', x: 442, y: 262, w: 24, h: 24, solid: true },
      { id: 'bed', kind: 'bed', x: 520, y: 410, w: 118, h: 82, solid: true, labelTr: 'Mürettebat Ranzası' },
      { id: 'wardrobe', kind: 'wardrobe', x: 754, y: 296, w: 36, h: 138, solid: true, labelTr: 'Koruyucu Giysi Dolabı' },
      { id: 'nightstand', kind: 'nightstand', x: 524, y: 260, w: 44, h: 34, solid: true, labelTr: 'Telsiz' },
      { id: 'bed_lamp', kind: 'lamp', x: 756, y: 462, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 260, y: 92, radius: 215, color: 'rgba(84, 232, 168, 0.22)' },
      { x: 642, y: 108, radius: 195, color: 'rgba(104, 224, 210, 0.21)' },
      { x: 454, y: 274, radius: 190, color: 'rgba(110, 236, 152, 0.20)' },
      { x: 686, y: 386, radius: 185, color: 'rgba(92, 206, 224, 0.22)' },
    ],
    playerSpawn: { x: 114, y: 392 },
    survivorCandidates: [
      { x: 174, y: 112, roomId: 'living', roomNameTr: 'Biyokimya Laboratuvarı' },
      { x: 648, y: 318, roomId: 'bedroom', roomNameTr: 'Liman Mürettebat Kabini' },
      { x: 584, y: 126, roomId: 'kitchen', roomNameTr: 'Dekontaminasyon Odası' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 130, y: 102 },
        { x: 378, y: 92 },
        { x: 186, y: 188 },
      ],
      kitchen: [
        { x: 554, y: 112 },
        { x: 734, y: 126 },
        { x: 562, y: 184 },
      ],
      bedroom: [
        { x: 604, y: 300 },
        { x: 706, y: 368 },
        { x: 702, y: 454 },
      ],
      hallway: [
        { x: 108, y: 326 },
        { x: 248, y: 454 },
      ],
    },
    roomHubs: {
      hallway: { x: 263, y: 368 },
      living: { x: 263, y: 118 },
      kitchen: { x: 661, y: 118 },
      bedroom: { x: 661, y: 368 },
    },
  },

  frozen_outpost: {
    splitX: 392,
    splitY: 310,
    doorHL: [158, 252],
    doorBK: [548, 642],
    doorLK: [134, 226],
    doorHB: [372, 464],
    roomMeta: {
      living: { nameTr: 'Kutup Radar Salonu', nameEn: 'Arctic Radar Hall', floorStyle: 'cryo_tile' },
      kitchen: { nameTr: 'Kriyo-Termal Mutfak', nameEn: 'Cryo-Thermal Galley', floorStyle: 'ice_deck' },
      hallway: { nameTr: 'Buzul Isı Kilidi', nameEn: 'Thermal Airlock', floorStyle: 'ice_deck' },
      bedroom: { nameTr: 'Kışlık İstasyon Ranzası', nameEn: 'Arctic Bunk', floorStyle: 'cryo_tile' },
    },
    theme: {
      backdropColor: '#09121b',
      wallOuterColor: '#050a10',
      wallFillColor: '#253c52',
      wallInnerColor: '#3f6382',
      thresholdColor: '#5fa4cf',
      labelColor: 'rgba(186, 232, 255, 0.38)',
      rugPrimaryColor: '#213d57',
      rugPrimaryTrim: '#7fd4ff',
      rugSecondaryColor: '#2b3e52',
      rugSecondaryTrim: '#a8e3ff',
      doormatColor: '#263d54',
      doormatBorder: '#7fd4ff',
      doormatTextColor: '#d9f4ff',
      doormatLabel: 'ISI KİLİDİ',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 114, y: 96, w: 194, h: 124, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 496, y: 356, w: 152, h: 96, solid: false },
      { id: 'doormat', kind: 'doormat', x: 68, y: 444, w: 80, h: 42, solid: false },
      { id: 'tv_stand', kind: 'tv_stand', x: 44, y: 24, w: 164, h: 34, solid: true, labelTr: 'Radar Terminali' },
      { id: 'bookshelf', kind: 'bookshelf', x: 242, y: 24, w: 120, h: 32, solid: true, labelTr: 'Veri Kabini' },
      { id: 'sofa', kind: 'sofa', x: 34, y: 110, w: 50, h: 124, solid: true, labelTr: 'Termal Koltuk' },
      { id: 'coffee_table', kind: 'coffee_table', x: 264, y: 224, w: 94, h: 52, solid: true, labelTr: 'Harita Masası' },
      { id: 'lamp_living', kind: 'lamp', x: 354, y: 266, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 444, y: 22, w: 224, h: 42, solid: true, labelTr: 'Isıtıcı Tezgah' },
      { id: 'fridge', kind: 'fridge', x: 720, y: 24, w: 68, h: 54, solid: true, labelTr: 'Dondurucu' },
      { id: 'dining_table', kind: 'dining_table', x: 664, y: 218, w: 112, h: 62, solid: true, labelTr: 'Kumanya Masası' },
      { id: 'lamp_kitchen', kind: 'lamp', x: 430, y: 268, w: 24, h: 24, solid: true },
      { id: 'hall_shelf', kind: 'bookshelf', x: 32, y: 338, w: 104, h: 30, solid: true, labelTr: 'Parka Askılığı' },
      { id: 'hall_lamp', kind: 'lamp', x: 342, y: 462, w: 24, h: 24, solid: true },
      { id: 'bed', kind: 'bed', x: 668, y: 354, w: 122, h: 122, solid: true, labelTr: 'Termal Ranze' },
      { id: 'wardrobe', kind: 'wardrobe', x: 434, y: 464, w: 122, h: 30, solid: true, labelTr: 'Teçhizat Dolabı' },
      { id: 'nightstand', kind: 'nightstand', x: 434, y: 338, w: 44, h: 32, solid: true, labelTr: 'Isıtıcı' },
    ],
    lights: [
      { x: 210, y: 124, radius: 215, color: 'rgba(116, 212, 255, 0.24)' },
      { x: 584, y: 136, radius: 220, color: 'rgba(156, 226, 255, 0.22)' },
      { x: 354, y: 472, radius: 185, color: 'rgba(255, 198, 128, 0.22)' },
      { x: 612, y: 416, radius: 195, color: 'rgba(140, 216, 255, 0.22)' },
    ],
    playerSpawn: { x: 108, y: 416 },
    survivorCandidates: [
      { x: 298, y: 120, roomId: 'living', roomNameTr: 'Kutup Radar Salonu' },
      { x: 556, y: 386, roomId: 'bedroom', roomNameTr: 'Kışlık İstasyon Ranzası' },
      { x: 518, y: 124, roomId: 'kitchen', roomNameTr: 'Kriyo-Termal Mutfak' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 132, y: 108 },
        { x: 316, y: 92 },
        { x: 104, y: 268 },
      ],
      kitchen: [
        { x: 472, y: 112 },
        { x: 726, y: 126 },
        { x: 492, y: 262 },
      ],
      bedroom: [
        { x: 512, y: 374 },
        { x: 618, y: 462 },
        { x: 534, y: 422 },
      ],
      hallway: [
        { x: 78, y: 396 },
        { x: 296, y: 458 },
      ],
    },
    roomHubs: {
      hallway: { x: 205, y: 418 },
      living: { x: 205, y: 180 },
      kitchen: { x: 595, y: 180 },
      bedroom: { x: 595, y: 418 },
    },
  },

  crimson_desert: {
    splitX: 456,
    splitY: 258,
    doorHL: [248, 342],
    doorBK: [590, 684],
    doorLK: [98, 190],
    doorHB: [344, 436],
    roomMeta: {
      living: { nameTr: 'Kanyon Divan Odası', nameEn: 'Canyon Lounge', floorStyle: 'woven_clay' },
      kitchen: { nameTr: 'Su Arıtma & Kiler', nameEn: 'Cistern & Pantry', floorStyle: 'sandstone' },
      hallway: { nameTr: 'Kervan Kemer Girişi', nameEn: 'Caravan Archway', floorStyle: 'sandstone' },
      bedroom: { nameTr: 'Gölge Çadır Odası', nameEn: 'Shade Quarters', floorStyle: 'woven_clay' },
    },
    theme: {
      backdropColor: '#160c08',
      wallOuterColor: '#0c0604',
      wallFillColor: '#5c3120',
      wallInnerColor: '#874b30',
      thresholdColor: '#bd7640',
      labelColor: 'rgba(255, 214, 170, 0.40)',
      rugPrimaryColor: '#8c2f24',
      rugPrimaryTrim: '#f2b857',
      rugSecondaryColor: '#693424',
      rugSecondaryTrim: '#e89d4f',
      doormatColor: '#7a4526',
      doormatBorder: '#e8a24a',
      doormatTextColor: '#ffe3ba',
      doormatLabel: 'KERVAN',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 114, y: 72, w: 240, h: 144, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 532, y: 322, w: 146, h: 120, solid: false },
      { id: 'doormat', kind: 'doormat', x: 56, y: 444, w: 78, h: 42, solid: false },
      { id: 'sofa', kind: 'sofa', x: 42, y: 72, w: 54, h: 142, solid: true, labelTr: 'Sedir Divan' },
      { id: 'coffee_table', kind: 'coffee_table', x: 140, y: 114, w: 76, h: 54, solid: true, labelTr: 'Bakır Sini' },
      { id: 'bookshelf', kind: 'bookshelf', x: 46, y: 22, w: 156, h: 30, solid: true, labelTr: 'Kervan Rafı' },
      { id: 'plant_living', kind: 'plant', x: 408, y: 30, w: 28, h: 28, solid: true },
      { id: 'lamp_living', kind: 'lamp', x: 408, y: 214, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 496, y: 22, w: 206, h: 40, solid: true, labelTr: 'Su Arıtma Tezgahı' },
      { id: 'fridge', kind: 'fridge', x: 726, y: 22, w: 62, h: 52, solid: true, labelTr: 'Sarnıç Tankı' },
      { id: 'dining_table', kind: 'dining_table', x: 496, y: 194, w: 96, h: 48, solid: true, labelTr: 'Erzak Masası' },
      { id: 'plant_kitchen', kind: 'plant', x: 760, y: 210, w: 28, h: 28, solid: true },
      { id: 'hall_shelf', kind: 'bookshelf', x: 36, y: 292, w: 120, h: 32, solid: true, labelTr: 'Kervan Sandıkları' },
      { id: 'hall_sofa', kind: 'sofa', x: 166, y: 450, w: 92, h: 38, solid: true, labelTr: 'Dinlenme Bankı' },
      { id: 'hall_lamp', kind: 'lamp', x: 414, y: 292, w: 24, h: 24, solid: true },
      { id: 'bed', kind: 'bed', x: 686, y: 346, w: 104, h: 132, solid: true, labelTr: 'Gölgelik Yatak' },
      { id: 'wardrobe', kind: 'wardrobe', x: 494, y: 458, w: 122, h: 34, solid: true, labelTr: 'Ahşap Sandık' },
      { id: 'nightstand', kind: 'nightstand', x: 744, y: 294, w: 44, h: 32, solid: true, labelTr: 'Kandil' },
      { id: 'bed_lamp', kind: 'lamp', x: 494, y: 294, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 420, y: 226, radius: 215, color: 'rgba(255, 168, 82, 0.28)' },
      { x: 640, y: 124, radius: 205, color: 'rgba(255, 190, 108, 0.24)' },
      { x: 506, y: 306, radius: 200, color: 'rgba(255, 148, 72, 0.26)' },
      { x: 224, y: 388, radius: 190, color: 'rgba(255, 174, 96, 0.22)' },
    ],
    playerSpawn: { x: 96, y: 392 },
    survivorCandidates: [
      { x: 356, y: 102, roomId: 'living', roomNameTr: 'Kanyon Divan Odası' },
      { x: 582, y: 354, roomId: 'bedroom', roomNameTr: 'Gölge Çadır Odası' },
      { x: 716, y: 122, roomId: 'kitchen', roomNameTr: 'Su Arıtma & Kiler' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 132, y: 78 },
        { x: 256, y: 214 },
        { x: 364, y: 204 },
      ],
      kitchen: [
        { x: 544, y: 106 },
        { x: 726, y: 184 },
        { x: 678, y: 94 },
      ],
      bedroom: [
        { x: 544, y: 342 },
        { x: 640, y: 454 },
        { x: 696, y: 308 },
      ],
      hallway: [
        { x: 86, y: 354 },
        { x: 378, y: 456 },
      ],
    },
    roomHubs: {
      hallway: { x: 295, y: 390 },
      living: { x: 295, y: 144 },
      kitchen: { x: 637, y: 144 },
      bedroom: { x: 637, y: 390 },
    },
  },

  obsidian_citadel: {
    splitX: 368,
    splitY: 264,
    doorHL: [140, 234],
    doorBK: [552, 646],
    doorLK: [102, 194],
    doorHB: [348, 440],
    roomMeta: {
      living: { nameTr: 'Obsidyen Konsey Odası', nameEn: 'Obsidian Council', floorStyle: 'obsidian_stone' },
      kitchen: { nameTr: 'Magma Simya Ocağı', nameEn: 'Magma Alchemy Forge', floorStyle: 'magma_slate' },
      hallway: { nameTr: 'Bazalt Muhafız Holü', nameEn: 'Basalt Guard Hall', floorStyle: 'obsidian_stone' },
      bedroom: { nameTr: 'Kale Komutan Odası', nameEn: 'Citadel Sanctum', floorStyle: 'magma_slate' },
    },
    theme: {
      backdropColor: '#0b070c',
      wallOuterColor: '#050307',
      wallFillColor: '#261b2e',
      wallInnerColor: '#412b4d',
      thresholdColor: '#b3343b',
      labelColor: 'rgba(255, 168, 168, 0.38)',
      rugPrimaryColor: '#4f1722',
      rugPrimaryTrim: '#ff6b4a',
      rugSecondaryColor: '#2e1a36',
      rugSecondaryTrim: '#d95763',
      doormatColor: '#361620',
      doormatBorder: '#ff5d47',
      doormatTextColor: '#ffd1c7',
      doormatLabel: 'HİSAR',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 104, y: 82, w: 210, h: 122, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 478, y: 332, w: 168, h: 112, solid: false },
      { id: 'doormat', kind: 'doormat', x: 60, y: 444, w: 78, h: 42, solid: false },
      { id: 'bookshelf', kind: 'bookshelf', x: 40, y: 24, w: 156, h: 32, solid: true, labelTr: 'Rün Arşivi' },
      { id: 'tv_stand', kind: 'tv_stand', x: 236, y: 24, w: 104, h: 32, solid: true, labelTr: 'Obsidyen Sunak' },
      { id: 'sofa', kind: 'sofa', x: 32, y: 94, w: 50, h: 124, solid: true, labelTr: 'Taş Taht' },
      { id: 'coffee_table', kind: 'coffee_table', x: 244, y: 202, w: 90, h: 44, solid: true, labelTr: 'Savaş Haritası' },
      { id: 'lamp_living', kind: 'lamp', x: 36, y: 228, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 420, y: 22, w: 244, h: 42, solid: true, labelTr: 'Simya Tezgahı' },
      { id: 'fridge', kind: 'fridge', x: 716, y: 24, w: 70, h: 54, solid: true, labelTr: 'Obsidyen Kasa' },
      { id: 'dining_table', kind: 'dining_table', x: 672, y: 184, w: 108, h: 58, solid: true, labelTr: 'Ritüel Masası' },
      { id: 'lamp_kitchen', kind: 'lamp', x: 404, y: 222, w: 24, h: 24, solid: true },
      { id: 'hall_shelf', kind: 'bookshelf', x: 32, y: 296, w: 96, h: 32, solid: true, labelTr: 'Silahlık' },
      { id: 'hall_lamp', kind: 'lamp', x: 326, y: 462, w: 24, h: 24, solid: true },
      { id: 'bed', kind: 'bed', x: 668, y: 354, w: 122, h: 124, solid: true, labelTr: 'Komutan Yatağı' },
      { id: 'wardrobe', kind: 'wardrobe', x: 420, y: 460, w: 134, h: 34, solid: true, labelTr: 'Zırh Dolabı' },
      { id: 'nightstand', kind: 'nightstand', x: 742, y: 298, w: 44, h: 34, solid: true, labelTr: 'Mühür Sandığı' },
      { id: 'bed_lamp', kind: 'lamp', x: 406, y: 298, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 48, y: 240, radius: 205, color: 'rgba(255, 86, 64, 0.28)' },
      { x: 560, y: 124, radius: 225, color: 'rgba(255, 112, 54, 0.26)' },
      { x: 418, y: 310, radius: 200, color: 'rgba(220, 74, 118, 0.25)' },
      { x: 338, y: 472, radius: 185, color: 'rgba(255, 96, 68, 0.24)' },
    ],
    playerSpawn: { x: 100, y: 400 },
    survivorCandidates: [
      { x: 274, y: 108, roomId: 'living', roomNameTr: 'Obsidyen Konsey Odası' },
      { x: 544, y: 358, roomId: 'bedroom', roomNameTr: 'Kale Komutan Odası' },
      { x: 504, y: 112, roomId: 'kitchen', roomNameTr: 'Magma Simya Ocağı' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 122, y: 98 },
        { x: 304, y: 100 },
        { x: 106, y: 222 },
      ],
      kitchen: [
        { x: 462, y: 104 },
        { x: 718, y: 124 },
        { x: 478, y: 214 },
      ],
      bedroom: [
        { x: 484, y: 344 },
        { x: 618, y: 454 },
        { x: 696, y: 312 },
      ],
      hallway: [
        { x: 78, y: 352 },
        { x: 288, y: 456 },
      ],
    },
    roomHubs: {
      hallway: { x: 187, y: 394 },
      living: { x: 187, y: 148 },
      kitchen: { x: 599, y: 148 },
      bedroom: { x: 599, y: 394 },
    },
  },

  ancient_jungle: {
    splitX: 406,
    splitY: 266,
    doorHL: [170, 266],
    doorBK: [558, 654],
    doorLK: [108, 198],
    doorHB: [338, 428],
    roomMeta: {
      living: { nameTr: 'Tapınak Şifa Salonu', nameEn: 'Temple Healing Hall', floorStyle: 'warm_oak' },
      kitchen: { nameTr: 'Bitki & İksir Ocağı', nameEn: 'Herbal Alchemy Bay', floorStyle: 'tile' },
      hallway: { nameTr: 'Sarmaşık Sığınak Girişi', nameEn: 'Vine Sanctuary Entry', floorStyle: 'parquet' },
      bedroom: { nameTr: 'Kabile Gözcü Barınağı', nameEn: 'Scout Canopy Quarters', floorStyle: 'hardwood' },
    },
    theme: {
      backdropColor: '#07140d',
      wallOuterColor: '#040c07',
      wallFillColor: '#1f3627',
      wallInnerColor: '#31523c',
      thresholdColor: '#3ea87d',
      labelColor: 'rgba(148, 250, 210, 0.36)',
      rugPrimaryColor: '#1b4735',
      rugPrimaryTrim: '#6ef5c2',
      rugSecondaryColor: '#2c3d24',
      rugSecondaryTrim: '#b8e06c',
      doormatColor: '#25422e',
      doormatBorder: '#57d9a3',
      doormatTextColor: '#caffea',
      doormatLabel: 'SIĞINAK',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 102, y: 84, w: 196, h: 118, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 526, y: 336, w: 168, h: 116, solid: false },
      { id: 'doormat', kind: 'doormat', x: 74, y: 444, w: 76, h: 42, solid: false },
      { id: 'sofa', kind: 'sofa', x: 40, y: 88, w: 54, h: 118, solid: true, labelTr: 'Bambu Sedir' },
      { id: 'coffee_table', kind: 'coffee_table', x: 148, y: 120, w: 74, h: 46, solid: true, labelTr: 'Taş Sunak' },
      { id: 'bookshelf', kind: 'bookshelf', x: 38, y: 24, w: 126, h: 30, solid: true, labelTr: 'Bitki Rafı' },
      { id: 'plant_living', kind: 'plant', x: 342, y: 36, w: 28, h: 28, solid: true },
      { id: 'counter_top', kind: 'counter', x: 446, y: 22, w: 230, h: 42, solid: true, labelTr: 'Şifa Tezgahı' },
      { id: 'dining_table', kind: 'dining_table', x: 544, y: 128, w: 112, h: 64, solid: true, labelTr: 'Harita Masası' },
      { id: 'plant_kitchen', kind: 'plant', x: 754, y: 206, w: 28, h: 28, solid: true },
      { id: 'hall_shelf', kind: 'bookshelf', x: 34, y: 306, w: 92, h: 30, solid: true, labelTr: 'Mızraklık' },
      { id: 'bed', kind: 'bed', x: 656, y: 342, w: 130, h: 122, solid: true, labelTr: 'Hamak Yatak' },
      { id: 'wardrobe', kind: 'wardrobe', x: 446, y: 460, w: 132, h: 34, solid: true, labelTr: 'Erzak Sandığı' },
      { id: 'bed_lamp', kind: 'lamp', x: 454, y: 298, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 356, y: 50, radius: 205, color: 'rgba(104, 245, 198, 0.24)' },
      { x: 598, y: 146, radius: 210, color: 'rgba(176, 255, 148, 0.20)' },
      { x: 466, y: 310, radius: 195, color: 'rgba(108, 242, 206, 0.22)' },
      { x: 120, y: 400, radius: 175, color: 'rgba(220, 240, 140, 0.18)' },
    ],
    playerSpawn: { x: 108, y: 414 },
    survivorCandidates: [
      { x: 304, y: 152, roomId: 'living', roomNameTr: 'Tapınak Şifa Salonu' },
      { x: 554, y: 386, roomId: 'bedroom', roomNameTr: 'Kabile Gözcü Barınağı' },
      { x: 702, y: 152, roomId: 'kitchen', roomNameTr: 'Bitki & İksir Ocağı' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 110, y: 78 },
        { x: 326, y: 84 },
        { x: 122, y: 226 },
      ],
      kitchen: [
        { x: 496, y: 92 },
        { x: 734, y: 108 },
        { x: 480, y: 224 },
      ],
      bedroom: [
        { x: 512, y: 426 },
        { x: 614, y: 392 },
        { x: 706, y: 316 },
      ],
      hallway: [
        { x: 78, y: 364 },
        { x: 308, y: 456 },
      ],
    },
    roomHubs: {
      hallway: { x: 226, y: 382 },
      living: { x: 254, y: 178 },
      kitchen: { x: 614, y: 214 },
      bedroom: { x: 556, y: 382 },
    },
  },

  cursed_swamp: {
    splitX: 378,
    splitY: 254,
    doorHL: [152, 246],
    doorBK: [544, 638],
    doorLK: [92, 184],
    doorHB: [330, 422],
    roomMeta: {
      living: { nameTr: 'Fenerli Kulübe Salonu', nameEn: 'Lantern Cabin Hall', floorStyle: 'cargo_deck' },
      kitchen: { nameTr: 'Kazan & İksir Odası', nameEn: 'Cauldron Brew Room', floorStyle: 'epoxy_lab' },
      hallway: { nameTr: 'Ahşap İskele Girişi', nameEn: 'Boardwalk Entry', floorStyle: 'cargo_deck' },
      bedroom: { nameTr: 'Bataklık Avcısı Ranzası', nameEn: 'Marsh Hunter Bunk', floorStyle: 'hardwood' },
    },
    theme: {
      backdropColor: '#070f10',
      wallOuterColor: '#04090a',
      wallFillColor: '#1f2e2b',
      wallInnerColor: '#324743',
      thresholdColor: '#48a89f',
      labelColor: 'rgba(130, 245, 236, 0.36)',
      rugPrimaryColor: '#1d3638',
      rugPrimaryTrim: '#63f5eb',
      rugSecondaryColor: '#26332c',
      rugSecondaryTrim: '#7cd9a0',
      doormatColor: '#223632',
      doormatBorder: '#5ce8de',
      doormatTextColor: '#ccfffb',
      doormatLabel: 'İSKELE',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 96, y: 76, w: 184, h: 112, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 492, y: 326, w: 168, h: 114, solid: false },
      { id: 'doormat', kind: 'doormat', x: 66, y: 442, w: 76, h: 42, solid: false },
      { id: 'bookshelf', kind: 'bookshelf', x: 34, y: 24, w: 124, h: 30, solid: true, labelTr: 'Fener Rafı' },
      { id: 'coffee_table', kind: 'coffee_table', x: 184, y: 118, w: 78, h: 44, solid: true, labelTr: 'Kütük Masa' },
      { id: 'lamp_living', kind: 'lamp', x: 332, y: 34, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 424, y: 22, w: 236, h: 40, solid: true, labelTr: 'Kurutma Tezgahı' },
      { id: 'dining_table', kind: 'dining_table', x: 564, y: 132, w: 114, h: 60, solid: true, labelTr: 'Simya Masası' },
      { id: 'hall_shelf', kind: 'bookshelf', x: 32, y: 292, w: 92, h: 30, solid: true, labelTr: 'Olta & Ağ Dolabı' },
      { id: 'bed', kind: 'bed', x: 654, y: 348, w: 132, h: 122, solid: true, labelTr: 'Kulübe Ranzası' },
      { id: 'wardrobe', kind: 'wardrobe', x: 424, y: 458, w: 136, h: 34, solid: true, labelTr: 'Su Geçirmez Sandık' },
      { id: 'bed_lamp', kind: 'lamp', x: 416, y: 288, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 344, y: 46, radius: 205, color: 'rgba(92, 247, 238, 0.25)' },
      { x: 584, y: 136, radius: 210, color: 'rgba(128, 245, 200, 0.22)' },
      { x: 428, y: 300, radius: 195, color: 'rgba(92, 247, 238, 0.24)' },
      { x: 112, y: 396, radius: 175, color: 'rgba(130, 224, 210, 0.20)' },
    ],
    playerSpawn: { x: 100, y: 404 },
    survivorCandidates: [
      { x: 268, y: 114, roomId: 'living', roomNameTr: 'Fenerli Kulübe Salonu' },
      { x: 552, y: 368, roomId: 'bedroom', roomNameTr: 'Bataklık Avcısı Ranzası' },
      { x: 696, y: 136, roomId: 'kitchen', roomNameTr: 'Kazan & İksir Odası' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 104, y: 92 },
        { x: 286, y: 84 },
        { x: 110, y: 214 },
      ],
      kitchen: [
        { x: 462, y: 98 },
        { x: 726, y: 104 },
        { x: 468, y: 212 },
      ],
      bedroom: [
        { x: 478, y: 336 },
        { x: 604, y: 444 },
        { x: 696, y: 308 },
      ],
      hallway: [
        { x: 76, y: 350 },
        { x: 292, y: 452 },
      ],
    },
    roomHubs: {
      hallway: { x: 196, y: 382 },
      living: { x: 196, y: 136 },
      kitchen: { x: 590, y: 136 },
      bedroom: { x: 590, y: 382 },
    },
  },

  sunken_temple: {
    splitX: 432,
    splitY: 262,
    doorHL: [192, 286],
    doorBK: [576, 670],
    doorLK: [104, 196],
    doorHB: [336, 428],
    roomMeta: {
      living: { nameTr: 'Güneş Sunağı Odası', nameEn: 'Solar Altar Chamber', floorStyle: 'tile' },
      kitchen: { nameTr: 'Vaha Hazine Kemeri', nameEn: 'Oasis Vault Chamber', floorStyle: 'parquet' },
      hallway: { nameTr: 'Dikilitaş Geçidi', nameEn: 'Obelisk Corridor', floorStyle: 'warm_oak' },
      bedroom: { nameTr: 'Firavun Dinlenme Odası', nameEn: 'Pharaoh Rest Chamber', floorStyle: 'tile' },
    },
    theme: {
      backdropColor: '#171007',
      wallOuterColor: '#0d0803',
      wallFillColor: '#4f3a20',
      wallInnerColor: '#755732',
      thresholdColor: '#d9a441',
      labelColor: 'rgba(255, 224, 138, 0.40)',
      rugPrimaryColor: '#6b3e18',
      rugPrimaryTrim: '#ffd866',
      rugSecondaryColor: '#195459',
      rugSecondaryTrim: '#48d9d2',
      doormatColor: '#5c411d',
      doormatBorder: '#ffd45c',
      doormatTextColor: '#fff1c2',
      doormatLabel: 'TAPINAK',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 112, y: 80, w: 204, h: 116, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 536, y: 332, w: 170, h: 116, solid: false },
      { id: 'doormat', kind: 'doormat', x: 76, y: 444, w: 78, h: 42, solid: false },
      { id: 'sofa', kind: 'sofa', x: 42, y: 86, w: 54, h: 118, solid: true, labelTr: 'Altın Divan' },
      { id: 'coffee_table', kind: 'coffee_table', x: 156, y: 118, w: 76, h: 46, solid: true, labelTr: 'Mozaik Sunak' },
      { id: 'bookshelf', kind: 'bookshelf', x: 40, y: 24, w: 132, h: 30, solid: true, labelTr: 'Papirüs Rafı' },
      { id: 'lamp_living', kind: 'lamp', x: 378, y: 36, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 468, y: 22, w: 230, h: 42, solid: true, labelTr: 'Hazine Tezgahı' },
      { id: 'dining_table', kind: 'dining_table', x: 560, y: 128, w: 116, h: 64, solid: true, labelTr: 'Güneş Masası' },
      { id: 'hall_shelf', kind: 'bookshelf', x: 36, y: 304, w: 94, h: 30, solid: true, labelTr: 'Anfora Rafı' },
      { id: 'bed', kind: 'bed', x: 660, y: 344, w: 130, h: 122, solid: true, labelTr: 'Vaha Yatağı' },
      { id: 'wardrobe', kind: 'wardrobe', x: 464, y: 460, w: 134, h: 34, solid: true, labelTr: 'Lahit Dolabı' },
      { id: 'bed_lamp', kind: 'lamp', x: 472, y: 298, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 390, y: 48, radius: 215, color: 'rgba(255, 214, 96, 0.28)' },
      { x: 612, y: 146, radius: 220, color: 'rgba(64, 218, 212, 0.20)' },
      { x: 484, y: 310, radius: 205, color: 'rgba(255, 200, 88, 0.26)' },
      { x: 128, y: 404, radius: 185, color: 'rgba(255, 218, 122, 0.22)' },
    ],
    playerSpawn: { x: 112, y: 412 },
    survivorCandidates: [
      { x: 318, y: 148, roomId: 'living', roomNameTr: 'Güneş Sunağı Odası' },
      { x: 566, y: 386, roomId: 'bedroom', roomNameTr: 'Firavun Dinlenme Odası' },
      { x: 710, y: 148, roomId: 'kitchen', roomNameTr: 'Vaha Hazine Kemeri' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 114, y: 78 },
        { x: 346, y: 84 },
        { x: 124, y: 224 },
      ],
      kitchen: [
        { x: 512, y: 94 },
        { x: 742, y: 108 },
        { x: 498, y: 222 },
      ],
      bedroom: [
        { x: 522, y: 426 },
        { x: 620, y: 392 },
        { x: 712, y: 316 },
      ],
      hallway: [
        { x: 80, y: 364 },
        { x: 318, y: 458 },
      ],
    },
    roomHubs: {
      hallway: { x: 238, y: 382 },
      living: { x: 268, y: 174 },
      kitchen: { x: 626, y: 212 },
      bedroom: { x: 568, y: 382 },
    },
  },

  crystal_cavern: {
    splitX: 390,
    splitY: 250,
    doorHL: [162, 256],
    doorBK: [552, 646],
    doorLK: [92, 184],
    doorHB: [328, 420],
    roomMeta: {
      living: { nameTr: 'Kristal Rezonans Salonu', nameEn: 'Crystal Resonance Hall', floorStyle: 'epoxy_lab' },
      kitchen: { nameTr: 'Mineral Rafineri Odası', nameEn: 'Mineral Refinery Bay', floorStyle: 'steel_plate' },
      hallway: { nameTr: 'Mağara Üssü Girişi', nameEn: 'Cavern Outpost Entry', floorStyle: 'steel_plate' },
      bedroom: { nameTr: 'Ametist Araştırma Kabini', nameEn: 'Amethyst Research Cabin', floorStyle: 'epoxy_lab' },
    },
    theme: {
      backdropColor: '#090a18',
      wallOuterColor: '#050510',
      wallFillColor: '#252347',
      wallInnerColor: '#3b376e',
      thresholdColor: '#7a52d9',
      labelColor: 'rgba(154, 240, 255, 0.38)',
      rugPrimaryColor: '#281d4d',
      rugPrimaryTrim: '#8cf2ff',
      rugSecondaryColor: '#18324a',
      rugSecondaryTrim: '#c578ff',
      doormatColor: '#231e45',
      doormatBorder: '#8cf2ff',
      doormatTextColor: '#dcfaff',
      doormatLabel: 'MAĞARA',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 96, y: 76, w: 192, h: 112, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 506, y: 326, w: 170, h: 114, solid: false },
      { id: 'doormat', kind: 'doormat', x: 68, y: 442, w: 76, h: 42, solid: false },
      { id: 'tv_stand', kind: 'tv_stand', x: 42, y: 24, w: 146, h: 30, solid: true, labelTr: 'Kristal Tarayıcı' },
      { id: 'coffee_table', kind: 'coffee_table', x: 184, y: 116, w: 78, h: 46, solid: true, labelTr: 'Rezonans Masası' },
      { id: 'lamp_living', kind: 'lamp', x: 344, y: 34, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 432, y: 22, w: 236, h: 42, solid: true, labelTr: 'Mineral Tezgahı' },
      { id: 'fridge', kind: 'fridge', x: 716, y: 24, w: 70, h: 54, solid: true, labelTr: 'Enerji Çekirdeği' },
      { id: 'dining_table', kind: 'dining_table', x: 564, y: 130, w: 114, h: 60, solid: true, labelTr: 'Örnek Masası' },
      { id: 'hall_shelf', kind: 'bookshelf', x: 32, y: 290, w: 94, h: 30, solid: true, labelTr: 'Kazma & Fener Rafı' },
      { id: 'bed', kind: 'bed', x: 656, y: 346, w: 132, h: 122, solid: true, labelTr: 'Araştırmacı Ranzası' },
      { id: 'wardrobe', kind: 'wardrobe', x: 434, y: 458, w: 136, h: 34, solid: true, labelTr: 'Kristal Kasası' },
      { id: 'bed_lamp', kind: 'lamp', x: 424, y: 286, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 356, y: 46, radius: 215, color: 'rgba(140, 242, 255, 0.28)' },
      { x: 590, y: 138, radius: 220, color: 'rgba(186, 98, 255, 0.24)' },
      { x: 436, y: 298, radius: 205, color: 'rgba(128, 232, 255, 0.25)' },
      { x: 118, y: 396, radius: 185, color: 'rgba(176, 108, 255, 0.22)' },
    ],
    playerSpawn: { x: 102, y: 404 },
    survivorCandidates: [
      { x: 274, y: 112, roomId: 'living', roomNameTr: 'Kristal Rezonans Salonu' },
      { x: 556, y: 368, roomId: 'bedroom', roomNameTr: 'Ametist Araştırma Kabini' },
      { x: 696, y: 138, roomId: 'kitchen', roomNameTr: 'Mineral Rafineri Odası' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 106, y: 92 },
        { x: 296, y: 84 },
        { x: 112, y: 212 },
      ],
      kitchen: [
        { x: 472, y: 98 },
        { x: 726, y: 106 },
        { x: 476, y: 210 },
      ],
      bedroom: [
        { x: 486, y: 336 },
        { x: 608, y: 444 },
        { x: 698, y: 306 },
      ],
      hallway: [
        { x: 78, y: 348 },
        { x: 296, y: 452 },
      ],
    },
    roomHubs: {
      hallway: { x: 202, y: 380 },
      living: { x: 202, y: 134 },
      kitchen: { x: 596, y: 134 },
      bedroom: { x: 596, y: 380 },
    },
  },

  meteor_crater: {
    splitX: 368,
    splitY: 244,
    doorHL: [144, 238],
    doorBK: [534, 628],
    doorLK: [84, 176],
    doorHB: [330, 422],
    roomMeta: {
      living: { nameTr: 'Yörünge Komuta Köprüsü', nameEn: 'Orbital Command Deck', floorStyle: 'steel_plate' },
      kitchen: { nameTr: 'Plazma Reaktör Odası', nameEn: 'Plasma Reactor Bay', floorStyle: 'foundry_grate' },
      hallway: { nameTr: 'Kapsül Hava Kilidi', nameEn: 'Pod Airlock Bay', floorStyle: 'steel_plate' },
      bedroom: { nameTr: 'Kriyo-Uyku Kabini', nameEn: 'Cryo-Sleep Quarters', floorStyle: 'epoxy_lab' },
    },
    theme: {
      backdropColor: '#0c0714',
      wallOuterColor: '#06030b',
      wallFillColor: '#2d1c42',
      wallInnerColor: '#482d69',
      thresholdColor: '#d954e0',
      labelColor: 'rgba(255, 138, 248, 0.38)',
      rugPrimaryColor: '#36184a',
      rugPrimaryTrim: '#ff70f3',
      rugSecondaryColor: '#143347',
      rugSecondaryTrim: '#66f5ff',
      doormatColor: '#2c1740',
      doormatBorder: '#ff70f3',
      doormatTextColor: '#ffe0fd',
      doormatLabel: 'KAPSÜL',
    },
    furniture: [
      { id: 'rug_living', kind: 'rug_living', x: 92, y: 74, w: 184, h: 110, solid: false },
      { id: 'rug_bedroom', kind: 'rug_bedroom', x: 486, y: 320, w: 170, h: 114, solid: false },
      { id: 'doormat', kind: 'doormat', x: 64, y: 442, w: 76, h: 42, solid: false },
      { id: 'tv_stand', kind: 'tv_stand', x: 40, y: 24, w: 152, h: 30, solid: true, labelTr: 'Telemetri Konsolu' },
      { id: 'coffee_table', kind: 'coffee_table', x: 190, y: 118, w: 80, h: 44, solid: true, labelTr: 'Hologram Masası' },
      { id: 'lamp_living', kind: 'lamp', x: 324, y: 32, w: 24, h: 24, solid: true },
      { id: 'counter_top', kind: 'counter', x: 416, y: 22, w: 240, h: 42, solid: true, labelTr: 'Plazma Tezgahı' },
      { id: 'fridge', kind: 'fridge', x: 714, y: 24, w: 72, h: 56, solid: true, labelTr: 'EMP Bataryası' },
      { id: 'dining_table', kind: 'dining_table', x: 556, y: 130, w: 112, h: 58, solid: true, labelTr: 'Analiz Masası' },
      { id: 'hall_shelf', kind: 'bookshelf', x: 30, y: 282, w: 94, h: 30, solid: true, labelTr: 'Uzay Giysisi Rafı' },
      { id: 'bed', kind: 'bed', x: 656, y: 348, w: 132, h: 122, solid: true, labelTr: 'Kriyo Kapsülü' },
      { id: 'wardrobe', kind: 'wardrobe', x: 418, y: 458, w: 140, h: 34, solid: true, labelTr: 'Zırh Bölmesi' },
      { id: 'bed_lamp', kind: 'lamp', x: 404, y: 280, w: 24, h: 24, solid: true },
    ],
    lights: [
      { x: 336, y: 44, radius: 215, color: 'rgba(255, 112, 243, 0.28)' },
      { x: 584, y: 136, radius: 220, color: 'rgba(92, 244, 255, 0.24)' },
      { x: 416, y: 292, radius: 205, color: 'rgba(244, 96, 232, 0.25)' },
      { x: 114, y: 396, radius: 185, color: 'rgba(102, 236, 255, 0.22)' },
    ],
    playerSpawn: { x: 98, y: 400 },
    survivorCandidates: [
      { x: 262, y: 108, roomId: 'living', roomNameTr: 'Yörünge Komuta Köprüsü' },
      { x: 556, y: 364, roomId: 'bedroom', roomNameTr: 'Kriyo-Uyku Kabini' },
      { x: 684, y: 132, roomId: 'kitchen', roomNameTr: 'Plazma Reaktör Odası' },
    ],
    lootPoolByRoom: {
      living: [
        { x: 102, y: 92 },
        { x: 280, y: 82 },
        { x: 108, y: 208 },
      ],
      kitchen: [
        { x: 454, y: 98 },
        { x: 720, y: 104 },
        { x: 462, y: 206 },
      ],
      bedroom: [
        { x: 474, y: 332 },
        { x: 604, y: 444 },
        { x: 694, y: 304 },
      ],
      hallway: [
        { x: 76, y: 344 },
        { x: 286, y: 448 },
      ],
    },
    roomHubs: {
      hallway: { x: 188, y: 380 },
      living: { x: 188, y: 128 },
      kitchen: { x: 584, y: 128 },
      bedroom: { x: 584, y: 380 },
    },
  },
};

/**
 * Generates a deterministic, walkable 4-room interior floorplan tailored to the active map.
 * Every map has unique room proportions, doorway positions, floor textures, architectural
 * themes, lighting, furniture layouts, 3 hidden loot coordinates, and a visible resident coordinate.
 */
export function buildHouseFloorplan(
  buildingKey: string,
  spots: HouseLootSpot[],
  mapId: GameMapId = 'standard'
): HouseFloorplan {
  const bp = MAP_BLUEPRINTS[mapId] ?? MAP_BLUEPRINTS.standard;
  const h = hashKey(mapId === 'standard' ? buildingKey : `${mapId}:${buildingKey}`);
  const W = HOUSE_WORLD_W;
  const H = HOUSE_WORLD_H;
  const T = 16;

  const { splitX, splitY, doorHL, doorBK, doorLK, doorHB } = bp;

  const rooms: HouseRoomZone[] = [
    {
      id: 'living',
      ...bp.roomMeta.living,
      x: T,
      y: T,
      w: splitX - T,
      h: splitY - T,
    },
    {
      id: 'kitchen',
      ...bp.roomMeta.kitchen,
      x: splitX + T,
      y: T,
      w: W - splitX - T * 2,
      h: splitY - T,
    },
    {
      id: 'hallway',
      ...bp.roomMeta.hallway,
      x: T,
      y: splitY + T,
      w: splitX - T,
      h: H - splitY - T * 2,
    },
    {
      id: 'bedroom',
      ...bp.roomMeta.bedroom,
      x: splitX + T,
      y: splitY + T,
      w: W - splitX - T * 2,
      h: H - splitY - T * 2,
    },
  ];

  const walls: HouseRect[] = [
    // Perimeter
    { x: 0, y: 0, w: W, h: T },
    { x: 0, y: H - T, w: W, h: T },
    { x: 0, y: 0, w: T, h: H },
    { x: W - T, y: 0, w: T, h: H },

    // Horizontal wall between Living (top-left) and Hallway (bottom-left)
    { x: T, y: splitY, w: doorHL[0] - T, h: T },
    { x: doorHL[1], y: splitY, w: splitX + T - doorHL[1], h: T },

    // Horizontal wall between Kitchen (top-right) and Bedroom (bottom-right)
    { x: splitX + T, y: splitY, w: doorBK[0] - (splitX + T), h: T },
    { x: doorBK[1], y: splitY, w: W - T - doorBK[1], h: T },

    // Vertical wall between Living & Kitchen
    { x: splitX, y: T, w: T, h: doorLK[0] - T },
    { x: splitX, y: doorLK[1], w: T, h: splitY - doorLK[1] + T },

    // Vertical wall between Hallway & Bedroom
    { x: splitX, y: splitY + T, w: T, h: doorHB[0] - (splitY + T) },
    { x: splitX, y: doorHB[1], w: T, h: H - T - doorHB[1] },
  ];

  const doorwayMarkers = [
    { x: doorHL[0], y: splitY, w: doorHL[1] - doorHL[0], h: T },
    { x: doorBK[0], y: splitY, w: doorBK[1] - doorBK[0], h: T },
    { x: splitX, y: doorLK[0], w: T, h: doorLK[1] - doorLK[0] },
    { x: splitX, y: doorHB[0], w: T, h: doorHB[1] - doorHB[0] },
  ];

  const survivorPos = bp.survivorCandidates[h % bp.survivorCandidates.length];

  const roomOrder: HouseRoomKind[] = ['living', 'kitchen', 'bedroom'];
  const hiddenSpotCoords: Record<string, HiddenSpotCoord> = {};

  spots.forEach((spot, idx) => {
    const roomId = roomOrder[(idx + (h % 3)) % roomOrder.length];
    const candidates = bp.lootPoolByRoom[roomId];
    let chosen = candidates[(h + idx * 7) % candidates.length];
    if (Math.hypot(chosen.x - survivorPos.x, chosen.y - survivorPos.y) < 76) {
      let bestDist = -1;
      for (const c of candidates) {
        const d = Math.hypot(c.x - survivorPos.x, c.y - survivorPos.y);
        if (d > bestDist) {
          bestDist = d;
          chosen = c;
        }
      }
    }
    hiddenSpotCoords[spot.id] = {
      spotId: spot.id,
      roomId,
      x: chosen.x,
      y: chosen.y,
    };
  });

  const routing: HouseRoutingGraph = {
    roomHubs: bp.roomHubs,
    doorHallLiving: { x: (doorHL[0] + doorHL[1]) * 0.5, y: splitY + T * 0.5 },
    doorLivingKitchen: { x: splitX + T * 0.5, y: (doorLK[0] + doorLK[1]) * 0.5 },
    doorHallBed: { x: splitX + T * 0.5, y: (doorHB[0] + doorHB[1]) * 0.5 },
    doorBedKitchen: { x: (doorBK[0] + doorBK[1]) * 0.5, y: splitY + T * 0.5 },
    kitchenEastClear: bp.kitchenEastClear,
    kitchenEastBounds: bp.kitchenEastBounds,
  };

  return {
    mapId,
    width: W,
    height: H,
    theme: bp.theme,
    rooms,
    walls,
    furniture: bp.furniture.map((item) => ({ ...item })),
    lights: bp.lights.map((l) => ({ ...l })),
    playerSpawn: { ...bp.playerSpawn },
    survivorPos: { ...survivorPos },
    hiddenSpotCoords,
    doorwayMarkers,
    routing,
  };
}

function resolveCircleAgainstRect(
  x: number,
  y: number,
  r: number,
  rect: HouseRect
): { x: number; y: number } {
  const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - closestX;
  const dy = y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) {
    return { x, y };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = r - dist;
    return {
      x: x + (dx / dist) * overlap,
      y: y + (dy / dist) * overlap,
    };
  }

  const leftPen = x - rect.x;
  const rightPen = rect.x + rect.w - x;
  const topPen = y - rect.y;
  const bottomPen = rect.y + rect.h - y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === leftPen) return { x: rect.x - r, y };
  if (minPen === rightPen) return { x: rect.x + rect.w + r, y };
  if (minPen === topPen) return { x, y: rect.y - r };
  return { x, y: rect.y + rect.h + r };
}

/**
 * Resolves smooth sliding movement for the walking character inside the multi-room house
 * against all interior walls and solid furniture items.
 */
export function resolveHouseMovement(
  x: number,
  y: number,
  floorplan: HouseFloorplan,
  radius = HOUSE_PLAYER_RADIUS
): { x: number; y: number } {
  let rx = Math.max(16 + radius, Math.min(floorplan.width - 16 - radius, x));
  let ry = Math.max(16 + radius, Math.min(floorplan.height - 16 - radius, y));

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < floorplan.furniture.length; i++) {
      const f = floorplan.furniture[i];
      if (!f.solid) continue;
      const p = resolveCircleAgainstRect(rx, ry, radius, f);
      rx = p.x;
      ry = p.y;
    }
    for (let i = 0; i < floorplan.walls.length; i++) {
      const p = resolveCircleAgainstRect(rx, ry, radius, floorplan.walls[i]);
      rx = p.x;
      ry = p.y;
    }
    rx = Math.max(16 + radius, Math.min(floorplan.width - 16 - radius, rx));
    ry = Math.max(16 + radius, Math.min(floorplan.height - 16 - radius, ry));
  }

  return { x: rx, y: ry };
}

/**
 * Determines which room zone the player is currently standing in.
 */
export function getCurrentHouseRoom(
  x: number,
  y: number,
  floorplan: HouseFloorplan
): HouseRoomZone {
  for (const room of floorplan.rooms) {
    if (x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) {
      return room;
    }
  }
  return floorplan.rooms[2]; // Hallway fallback
}

/**
 * Computes live Signal Tracker ("Sinyal Takip Cihazı") telemetry for the nearest
 * undiscovered hidden loot object — without revealing its coordinates on screen!
 * Triggers automatic discovery (`autoDiscoverSpotId`) once player walks within `AUTO_DISCOVER_RADIUS`.
 */
export function computeSignalReading(
  playerX: number,
  playerY: number,
  spots: HouseLootSpot[],
  hiddenSpotCoords: Record<string, HiddenSpotCoord>
): SignalReading {
  let remainingCount = 0;
  let nearestSpotId: string | null = null;
  let minDist = Infinity;

  for (const spot of spots) {
    if (spot.searched) continue;
    remainingCount++;
    const coord = hiddenSpotCoords[spot.id];
    if (!coord) continue;
    const d = Math.hypot(playerX - coord.x, playerY - coord.y);
    if (d < minDist) {
      minDist = d;
      nearestSpotId = spot.id;
    }
  }

  if (remainingCount === 0 || nearestSpotId === null) {
    return {
      remainingCount: 0,
      nearestSpotId: null,
      distancePx: Infinity,
      signalPct: 0,
      bars: 0,
      tier: 'done',
      pulseHz: 0,
      autoDiscoverSpotId: null,
    };
  }

  const autoDiscoverSpotId = minDist <= AUTO_DISCOVER_RADIUS ? nearestSpotId : null;

  const maxDetectRange = 520;
  const linear = Math.max(
    0,
    Math.min(1, 1 - (minDist - AUTO_DISCOVER_RADIUS) / (maxDetectRange - AUTO_DISCOVER_RADIUS))
  );
  const curved = Math.pow(linear, 1.35);
  const signalPct = autoDiscoverSpotId ? 100 : Math.max(6, Math.min(99, Math.round(curved * 100)));

  let bars = 1;
  let tier: SignalTier = 'weak';
  let pulseHz = 0.85;

  if (autoDiscoverSpotId) {
    bars = 5;
    tier = 'found';
    pulseHz = 5.5;
  } else if (signalPct >= 80) {
    bars = 5;
    tier = 'hot';
    pulseHz = 4.6;
  } else if (signalPct >= 60) {
    bars = 4;
    tier = 'strong';
    pulseHz = 3.1;
  } else if (signalPct >= 36) {
    bars = 3;
    tier = 'medium';
    pulseHz = 2.0;
  } else if (signalPct >= 18) {
    bars = 2;
    tier = 'weak';
    pulseHz = 1.25;
  }

  return {
    remainingCount,
    nearestSpotId,
    distancePx: Math.round(minDist),
    signalPct,
    bars,
    tier,
    pulseHz,
    autoDiscoverSpotId,
  };
}

export function isNearSurvivor(
  playerX: number,
  playerY: number,
  floorplan: HouseFloorplan
): boolean {
  return (
    Math.hypot(playerX - floorplan.survivorPos.x, playerY - floorplan.survivorPos.y) <=
    SURVIVOR_KISS_RADIUS
  );
}

/**
 * Computes a smooth multi-room waypoint list through open doorways so clicking
 * another room or clicking "Yanına Git & Öp" never snags on interior walls
 * across any of the 6 map floorplans.
 */
export function computeHouseWaypoints(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  floorplan: HouseFloorplan
): Array<{ x: number; y: number }> {
  const startRoom = getCurrentHouseRoom(fromX, fromY, floorplan).id;
  const endRoom = getCurrentHouseRoom(toX, toY, floorplan).id;
  const {
    roomHubs: ROOM_HUB,
    doorHallLiving: DOOR_HALL_LIVING,
    doorLivingKitchen: DOOR_LIVING_KITCHEN,
    doorHallBed: DOOR_HALL_BED,
    doorBedKitchen: DOOR_BED_KITCHEN,
    kitchenEastClear: KITCHEN_EAST_CLEAR,
    kitchenEastBounds,
  } = floorplan.routing;

  const needsKitchenEastStart =
    !!KITCHEN_EAST_CLEAR &&
    !!kitchenEastBounds &&
    startRoom === 'kitchen' &&
    fromX > kitchenEastBounds.minX &&
    fromY < kitchenEastBounds.maxY;
  const needsKitchenEastEnd =
    !!KITCHEN_EAST_CLEAR &&
    !!kitchenEastBounds &&
    endRoom === 'kitchen' &&
    toX > kitchenEastBounds.minX &&
    toY < kitchenEastBounds.maxY;

  if (startRoom === endRoom) {
    if (KITCHEN_EAST_CLEAR && startRoom === 'kitchen' && needsKitchenEastStart !== needsKitchenEastEnd) {
      return [KITCHEN_EAST_CLEAR, { x: toX, y: toY }];
    }
    return [{ x: toX, y: toY }];
  }

  const routes: Record<string, Array<{ x: number; y: number }>> = {
    'hallway->living': [ROOM_HUB.hallway, DOOR_HALL_LIVING, ROOM_HUB.living],
    'living->hallway': [ROOM_HUB.living, DOOR_HALL_LIVING, ROOM_HUB.hallway],
    'hallway->bedroom': [ROOM_HUB.hallway, DOOR_HALL_BED, ROOM_HUB.bedroom],
    'bedroom->hallway': [ROOM_HUB.bedroom, DOOR_HALL_BED, ROOM_HUB.hallway],
    'living->kitchen': [ROOM_HUB.living, DOOR_LIVING_KITCHEN, ROOM_HUB.kitchen],
    'kitchen->living': [ROOM_HUB.kitchen, DOOR_LIVING_KITCHEN, ROOM_HUB.living],
    'bedroom->kitchen': [ROOM_HUB.bedroom, DOOR_BED_KITCHEN, ROOM_HUB.kitchen],
    'kitchen->bedroom': [ROOM_HUB.kitchen, DOOR_BED_KITCHEN, ROOM_HUB.bedroom],
    'hallway->kitchen': [
      ROOM_HUB.hallway,
      DOOR_HALL_BED,
      ROOM_HUB.bedroom,
      DOOR_BED_KITCHEN,
      ROOM_HUB.kitchen,
    ],
    'kitchen->hallway': [
      ROOM_HUB.kitchen,
      DOOR_BED_KITCHEN,
      ROOM_HUB.bedroom,
      DOOR_HALL_BED,
      ROOM_HUB.hallway,
    ],
    'living->bedroom': [
      ROOM_HUB.living,
      DOOR_HALL_LIVING,
      ROOM_HUB.hallway,
      DOOR_HALL_BED,
      ROOM_HUB.bedroom,
    ],
    'bedroom->living': [
      ROOM_HUB.bedroom,
      DOOR_HALL_BED,
      ROOM_HUB.hallway,
      DOOR_HALL_LIVING,
      ROOM_HUB.living,
    ],
  };

  const mid = routes[`${startRoom}->${endRoom}`] ?? [];
  const waypoints: Array<{ x: number; y: number }> = [];
  if (needsKitchenEastStart && KITCHEN_EAST_CLEAR) waypoints.push(KITCHEN_EAST_CLEAR);
  waypoints.push(...mid);
  if (needsKitchenEastEnd && KITCHEN_EAST_CLEAR) waypoints.push(KITCHEN_EAST_CLEAR);
  waypoints.push({ x: toX, y: toY });
  return waypoints;
}
