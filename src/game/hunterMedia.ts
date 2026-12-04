import kaanShowcaseImg from '../assets/images/hunter_kaan_showcase_1796311429821.jpg';
import elifShowcaseImg from '../assets/images/hunter_elif_showcase_1796311423907.jpg';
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
