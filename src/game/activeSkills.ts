import type { HunterId } from './types';

export type ActiveSkillId =
  | 'shockwave_blast'
  | 'rail_barrage'
  | 'deploy_mini_turret'
  | 'juggernaut_charge'
  | 'emp_pulse'
  | 'blade_storm';

export interface HunterActiveSkillSpec {
  id: ActiveSkillId;
  hunterId: HunterId;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  cooldownSec: number;
  durationSec: number; // >0 for sustained buffs/forms, 0 for instant burst
  accentHex: string;
  keyHint: string;
}

export const HUNTER_ACTIVE_SKILLS: Record<HunterId, HunterActiveSkillSpec> = {
  male: {
    id: 'shockwave_blast',
    hunterId: 'male',
    nameTr: 'Şok Dalgası Patlaması',
    nameEn: 'Shockwave Blast',
    descTr: 'Etrafındaki tüm zombileri 250px savurur, ağır hasar verir ve +35 Kalkan yeniler.',
    descEn: 'Blasts nearby zombies back 250px with heavy shock damage and restores +35 Shield.',
    cooldownSec: 16,
    durationSec: 0,
    accentHex: '#FFC461',
    keyHint: 'Q',
  },
  female: {
    id: 'rail_barrage',
    hunterId: 'female',
    nameTr: 'Zırh Delici Yaylım',
    nameEn: 'Piercing Rail Barrage',
    descTr: '6 sn boyunca mermiler tam zırh deler, +55% hasar ve +30% hız kazanır.',
    descEn: 'For 6s shots pierce armor with +55% damage and +30% move speed.',
    cooldownSec: 18,
    durationSec: 6,
    accentHex: '#66D9C3',
    keyHint: 'Q',
  },
  female2: {
    id: 'deploy_mini_turret',
    hunterId: 'female2',
    nameTr: 'Taktik Mini Taret',
    nameEn: 'Tactical Mini-Turret',
    descTr: '14 sn boyunca en yakın zombilere otomatik ateş açan zırhlı mini taret kurar.',
    descEn: 'Deploys an armored autonomous mini-turret that fires rapidly for 14s.',
    cooldownSec: 20,
    durationSec: 14,
    accentHex: '#7EC8F2',
    keyHint: 'Q',
  },
  male3: {
    id: 'juggernaut_charge',
    hunterId: 'male3',
    nameTr: 'Yıkıcı Hücum',
    nameEn: 'Juggernaut Rampage',
    descTr: '5 sn boyunca hasar almaz, +45% hızlanır ve çarptığı zombileri ezer.',
    descEn: 'Become unstoppable for 5s with +45% speed, crushing zombies on contact.',
    cooldownSec: 19,
    durationSec: 5,
    accentHex: '#FF7465',
    keyHint: 'Q',
  },
  male2: {
    id: 'emp_pulse',
    hunterId: 'male2',
    nameTr: 'EMP Şok Bombası',
    nameEn: 'EMP Shock Pulse',
    descTr: '300px alandaki tüm zombileri 4 sn dondurur ve zincirleme elektrik hasarı verir.',
    descEn: 'Freezes all zombies within 300px for 4s while dealing chain shock damage.',
    cooldownSec: 17,
    durationSec: 4,
    accentHex: '#7BE8FF',
    keyHint: 'Q',
  },
  female3: {
    id: 'blade_storm',
    hunterId: 'female3',
    nameTr: 'Gölge Bıçak Fırtınası',
    nameEn: 'Shadow Blade Storm',
    descTr: '360° 16 delici gölge bıçağı fırlatır ve 4 sn yüksek hız + kalkan yenileme sağlar.',
    descEn: 'Launches 16 piercing shadow blades in 360° and grants 4s haste + shield regen.',
    cooldownSec: 15,
    durationSec: 4,
    accentHex: '#C58BFF',
    keyHint: 'Q',
  },
};

export interface ActiveSkillRuntimeState {
  skillId: ActiveSkillId;
  cooldownRemaining: number;
  maxCooldown: number;
  activeRemaining: number;
  maxDuration: number;
  ready: boolean;
}

export function getHunterActiveSkill(hunterId: HunterId): HunterActiveSkillSpec {
  return HUNTER_ACTIVE_SKILLS[hunterId] ?? HUNTER_ACTIVE_SKILLS.male;
}

export function createInitialActiveSkillState(hunterId: HunterId): ActiveSkillRuntimeState {
  const spec = getHunterActiveSkill(hunterId);
  return {
    skillId: spec.id,
    cooldownRemaining: 0,
    maxCooldown: spec.cooldownSec,
    activeRemaining: 0,
    maxDuration: spec.durationSec,
    ready: true,
  };
}

export function tickActiveSkillState(
  state: ActiveSkillRuntimeState,
  dt: number
): ActiveSkillRuntimeState {
  const safeDt = Math.max(0, dt);
  const nextCd = Math.max(0, state.cooldownRemaining - safeDt);
  const nextActive = Math.max(0, state.activeRemaining - safeDt);
  return {
    ...state,
    cooldownRemaining: nextCd,
    activeRemaining: nextActive,
    ready: nextCd <= 0.01,
  };
}

export function triggerActiveSkillState(
  state: ActiveSkillRuntimeState,
  hunterId: HunterId,
  cooldownMult = 1
): { triggered: boolean; next: ActiveSkillRuntimeState; spec: HunterActiveSkillSpec } {
  const spec = getHunterActiveSkill(hunterId);
  if (state.cooldownRemaining > 0.01) {
    return { triggered: false, next: state, spec };
  }
  const cd = Math.max(5, Number((spec.cooldownSec * Math.max(0.5, cooldownMult)).toFixed(2)));
  return {
    triggered: true,
    spec,
    next: {
      skillId: spec.id,
      cooldownRemaining: cd,
      maxCooldown: cd,
      activeRemaining: spec.durationSec,
      maxDuration: spec.durationSec,
      ready: false,
    },
  };
}
