import industrialFoundryImg from '../assets/images/map_industrial_foundry_1795774432521.jpg';
import toxicHarborImg from '../assets/images/map_toxic_harbor_1795774432939.jpg';
import frozenOutpostImg from '../assets/images/map_frozen_outpost_1795774433882.jpg';
import crimsonDesertImg from '../assets/images/map_crimson_desert_1795774433896.jpg';
import obsidianCitadelImg from '../assets/images/map_obsidian_citadel_1795774433687.jpg';
import ancientJungleImg from '../assets/images/map_ancient_jungle_1796381946372.jpg';
import cursedSwampImg from '../assets/images/map_cursed_swamp_1796381948766.jpg';
import sunkenTempleImg from '../assets/images/map_sunken_temple_1796381949152.jpg';
import crystalCavernImg from '../assets/images/map_crystal_cavern_1796381950112.jpg';
import meteorCraterImg from '../assets/images/map_meteor_crater_1796381951257.jpg';
import type { GameMapId } from './maps';

/**
 * Client-side Vite-bundled map preview images for all 11 arenas (Standard uses stylized fallback).
 * Kept separate from maps.ts so Node/tsx unit tests can import maps.ts without a JPG loader.
 */
export const MAP_PREVIEW_IMAGES: Record<GameMapId, string | null> = {
  standard: null,
  industrial_foundry: industrialFoundryImg,
  toxic_harbor: toxicHarborImg,
  frozen_outpost: frozenOutpostImg,
  crimson_desert: crimsonDesertImg,
  obsidian_citadel: obsidianCitadelImg,
  ancient_jungle: ancientJungleImg,
  cursed_swamp: cursedSwampImg,
  sunken_temple: sunkenTempleImg,
  crystal_cavern: crystalCavernImg,
  meteor_crater: meteorCraterImg,
};
