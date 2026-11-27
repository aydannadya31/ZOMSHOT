import type { HunterId } from './types';

export interface CustomCharacterProfile {
  id: string;
  name: string;
  gender: HunterId;
  portraitUrl: string;
  spriteUrl: string;
  badgeTr: string;
  badgeEn: string;
}

/**
 * The 10 post-apocalyptic survivor characters sliced from the user's uploaded character sheet
 * (5 female + 5 male). Usable BOTH as playable in-game characters and as Safe-House living survivors.
 */
export const UPLOADED_CHARACTERS: ReadonlyArray<CustomCharacterProfile> = [
  {
    id: 'defne',
    name: 'Defne',
    gender: 'female',
    portraitUrl: './assets/aistudio/survivors/defne.png',
    spriteUrl: './assets/aistudio/survivors/defne.png',
    badgeTr: 'Fenerli Kaşif',
    badgeEn: 'Lantern Scout',
  },
  {
    id: 'emre',
    name: 'Emre',
    gender: 'male',
    portraitUrl: './assets/aistudio/survivors/emre.png',
    spriteUrl: './assets/aistudio/survivors/emre.png',
    badgeTr: 'Mekanik Koruyucu',
    badgeEn: 'Heavy Mechanic',
  },
  {
    id: 'selin',
    name: 'Selin',
    gender: 'female',
    portraitUrl: './assets/aistudio/survivors/selin.png',
    spriteUrl: './assets/aistudio/survivors/selin.png',
    badgeTr: 'İkmal Uzmanı',
    badgeEn: 'Supply Runner',
  },
  {
    id: 'kerem',
    name: 'Kerem',
    gender: 'male',
    portraitUrl: './assets/aistudio/survivors/kerem.png',
    spriteUrl: './assets/aistudio/survivors/kerem.png',
    badgeTr: 'Telsiz İzcisi',
    badgeEn: 'Radio Scout',
  },
  {
    id: 'aylin',
    name: 'Aylin',
    gender: 'female',
    portraitUrl: './assets/aistudio/survivors/aylin.png',
    spriteUrl: './assets/aistudio/survivors/aylin.png',
    badgeTr: 'Haritacı Avcı',
    badgeEn: 'City Navigator',
  },
  {
    id: 'arda',
    name: 'Arda',
    gender: 'male',
    portraitUrl: './assets/aistudio/survivors/arda.png',
    spriteUrl: './assets/aistudio/survivors/arda.png',
    badgeTr: 'Gece Kuryesi',
    badgeEn: 'Night Courier',
  },
  {
    id: 'zeynep',
    name: 'Zeynep',
    gender: 'female',
    portraitUrl: './assets/aistudio/survivors/zeynep.png',
    spriteUrl: './assets/aistudio/survivors/zeynep.png',
    badgeTr: 'Sahra Doktoru',
    badgeEn: 'Field Medic',
  },
  {
    id: 'mert',
    name: 'Mert',
    gender: 'male',
    portraitUrl: './assets/aistudio/survivors/mert.png',
    spriteUrl: './assets/aistudio/survivors/mert.png',
    badgeTr: 'Levye Savaşçısı',
    badgeEn: 'Crowbar Brawler',
  },
  {
    id: 'ece',
    name: 'Ece',
    gender: 'female',
    portraitUrl: './assets/aistudio/survivors/ece.png',
    spriteUrl: './assets/aistudio/survivors/ece.png',
    badgeTr: 'Gece Rehberi',
    badgeEn: 'Night Guide',
  },
  {
    id: 'burak',
    name: 'Burak',
    gender: 'male',
    portraitUrl: './assets/aistudio/survivors/burak.png',
    spriteUrl: './assets/aistudio/survivors/burak.png',
    badgeTr: 'Kıdemli Sığınmacı',
    badgeEn: 'Veteran Survivor',
  },
];

export function getCustomCharacterById(skinId: string | null | undefined): CustomCharacterProfile | null {
  if (!skinId || skinId === 'default') return null;
  return UPLOADED_CHARACTERS.find((c) => c.id === skinId) ?? null;
}

export function isValidCharacterSkinId(skinId: string): boolean {
  if (skinId === 'default') return true;
  return UPLOADED_CHARACTERS.some((c) => c.id === skinId);
}
