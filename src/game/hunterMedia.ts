import kaanShowcaseImg from '../assets/images/hunter_kaan_showcase_1796311429821.jpg';
import elifShowcaseImg from '../assets/images/hunter_elif_showcase_1796311423907.jpg';
import kaanCutoutImg from '../assets/images/hunter_kaan_cutout_1798036463027.jpg';
import elifCutoutImg from '../assets/images/hunter_elif_cutout_1798036462075.jpg';
import asyaShowcaseImg from '../assets/images/hunter_asya_showcase_1796311891554.jpg';
import demirShowcaseImg from '../assets/images/hunter_demir_showcase_1796311895170.jpg';
import tarikShowcaseImg from '../assets/images/hunter_tarik_showcase_1796311897334.jpg';
import miraShowcaseImg from '../assets/images/hunter_mira_showcase_1796311895719.jpg';
import type { HunterId } from './types';

export const HUNTER_SHOWCASE_IMAGES: Record<HunterId, string> = {
  male: kaanShowcaseImg,
  female: elifShowcaseImg,
  female2: asyaShowcaseImg,
  male3: demirShowcaseImg,
  male2: tarikShowcaseImg,
  female3: miraShowcaseImg,
};

/**
 * Clean pure-black studio cutout portraits of all 6 hunters used for 1:1 volumetric 3D photo-sculpting.
 * Kaan & Elif use studio-black isolations of their exact showcase photographs;
 * Asya, Demir, Tarık & Mira are already studio-black cutouts.
 */
export const HUNTER_3D_CUTOUT_IMAGES: Record<HunterId, string> = {
  male: kaanCutoutImg,
  female: elifCutoutImg,
  female2: asyaShowcaseImg,
  male3: demirShowcaseImg,
  male2: tarikShowcaseImg,
  female3: miraShowcaseImg,
};
