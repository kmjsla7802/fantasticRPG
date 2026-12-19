import { EnemyKind } from './types';

export type ItemType = 'weapon' | 'armor' | 'material' | 'consumable';
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  rarity: ItemRarity;
  desc: string;
  price: number; // Sell price (buy price in shop is typically 2.5x ~ 3x)
  buyPrice?: number;
  icon: 'sword' | 'shield' | 'drop' | 'fur' | 'fang' | 'bone' | 'heart' | 'potion' | 'scroll';
  color: string;
  levelReq?: number;
  atkBonus?: number;
  hpBonus?: number;
  defBonus?: number;
  critBonus?: number;
  speedBonus?: number;
  mpRegenBonus?: number;
}

export const ITEMS: Record<string, ItemDef> = {
  // --- Material Drops (잡화점에 비싸게 판매 가능) ---
  slime_jelly: {
    id: 'slime_jelly',
    name: '슬라임 젤리',
    type: 'material',
    rarity: 'common',
    desc: '푸른 슬라임이 떨어뜨린 말랑말랑한 젤리. 잡화점에 팔면 쏠쏠합니다.',
    price: 10,
    icon: 'drop',
    color: '#58B4D1',
  },
  rainbow_jelly: {
    id: 'rainbow_jelly',
    name: '무지개빛 젤리',
    type: 'material',
    rarity: 'uncommon',
    desc: '고위 슬라임에게서 얻은 은은하게 빛나는 특급 젤리.',
    price: 32,
    icon: 'drop',
    color: '#74C66B',
  },
  transcendent_drop: {
    id: 'transcendent_drop',
    name: '초월 슬라임 방울',
    type: 'material',
    rarity: 'rare',
    desc: '깊은 황야의 슬라임이 품고 있던 신비로운 순수 마력 방울.',
    price: 85,
    icon: 'drop',
    color: '#EB6424',
  },
  rabbit_fur: {
    id: 'rabbit_fur',
    name: '들토끼 털가죽',
    type: 'material',
    rarity: 'common',
    desc: '부드럽고 따뜻한 야생 들토끼 가죽.',
    price: 15,
    icon: 'fur',
    color: '#ECE3D8',
  },
  lucky_clover: {
    id: 'lucky_clover',
    name: '산토끼 행운 부적',
    type: 'material',
    rarity: 'uncommon',
    desc: '행운의 들토끼가 늘 지니고 다니던 희귀한 풀잎 부적.',
    price: 45,
    icon: 'fur',
    color: '#F4D35E',
  },
  golden_carrot: {
    id: 'golden_carrot',
    name: '황금 당근',
    type: 'material',
    rarity: 'rare',
    desc: '토끼 두목들이 깊이 숨겨두었던 눈부신 황금 당근.',
    price: 110,
    icon: 'fur',
    color: '#FFAA00',
  },
  boar_tusk: {
    id: 'boar_tusk',
    name: '멧돼지 송곳니',
    type: 'material',
    rarity: 'common',
    desc: '날카롭게 솟은 야생 멧돼지의 튼튼한 엄니.',
    price: 24,
    icon: 'fang',
    color: '#D8B49A',
  },
  tough_hide: {
    id: 'tough_hide',
    name: '질긴 멧돼지 가죽',
    type: 'material',
    rarity: 'uncommon',
    desc: '화살도 튕겨낼 만큼 두껍고 질긴 숲 멧돼지 가죽.',
    price: 58,
    icon: 'fang',
    color: '#8D6E48',
  },
  steel_tusk: {
    id: 'steel_tusk',
    name: '강철 엄니',
    type: 'material',
    rarity: 'rare',
    desc: '용암 지대의 흑요석 멧돼지가 지닌 묵직한 강철 엄니.',
    price: 140,
    icon: 'fang',
    color: '#B56B45',
  },
  weathered_bone: {
    id: 'weathered_bone',
    name: '풍화된 해골 뼈',
    type: 'material',
    rarity: 'common',
    desc: '분지의 해골 병사가 남긴 바스러질 듯 단단한 유골 파편.',
    price: 35,
    icon: 'bone',
    color: '#DDD5C5',
  },
  skull_fragment: {
    id: 'skull_fragment',
    name: '해골 투구 파편',
    type: 'material',
    rarity: 'uncommon',
    desc: '오랜 세월 마력을 머금은 고대 해골 무사의 투구 조각.',
    price: 80,
    icon: 'bone',
    color: '#949AA8',
  },
  ancient_remains: {
    id: 'ancient_remains',
    name: '망령의 고대 유골',
    type: 'material',
    rarity: 'rare',
    desc: '황야의 뼈군주가 남긴 진한 마력이 서린 고대 뼈.',
    price: 180,
    icon: 'bone',
    color: '#F2E8CF',
  },
  dragon_rib: {
    id: 'dragon_rib',
    name: '용의 갈비뼈 파편',
    type: 'material',
    rarity: 'epic',
    desc: '본드래곤의 단단한 흉골 파편. 상인들이 거금을 주고 사들입니다.',
    price: 450,
    icon: 'bone',
    color: '#EFE9D8',
  },
  dragon_heart: {
    id: 'dragon_heart',
    name: '불타는 드래곤 심장',
    type: 'material',
    rarity: 'legendary',
    desc: '본드래곤의 체내에서 꺼낸 꺼지지 않는 마력의 심장.',
    price: 1000,
    icon: 'heart',
    color: '#FF4D29',
  },

  // --- Weapons (무기: 공격력, 치명타 강화) ---
  wooden_sword: {
    id: 'wooden_sword',
    name: '수련자의 목검',
    type: 'weapon',
    rarity: 'common',
    desc: '가볍게 깎아 만든 기본 연습용 목검.',
    price: 20,
    buyPrice: 50,
    icon: 'sword',
    color: '#B5885C',
    levelReq: 1,
    atkBonus: 5,
  },
  bone_dagger: {
    id: 'bone_dagger',
    name: '야생의 뼈단도',
    type: 'weapon',
    rarity: 'uncommon',
    desc: '들토끼와 멧돼지 뼈를 정교하게 깎아 만든 날카로운 단도.',
    price: 55,
    buyPrice: 140,
    icon: 'sword',
    color: '#E5C07B',
    levelReq: 5,
    atkBonus: 11,
    critBonus: 0.04,
  },
  knight_blade: {
    id: 'knight_blade',
    name: '기사단의 묵직한 검',
    type: 'weapon',
    rarity: 'uncommon',
    desc: '시작의 마을 경비대와 훈련소 기사들이 제식으로 쓰던 정철 장검.',
    price: 110,
    buyPrice: 280,
    icon: 'sword',
    color: '#98C379',
    levelReq: 10,
    atkBonus: 18,
  },
  frost_blade: {
    id: 'frost_blade',
    name: '서리 고원의 빙결도',
    type: 'weapon',
    rarity: 'rare',
    desc: '서리 능선의 냉기를 머금어 칼날에 서릿발이 맺히는 명검.',
    price: 240,
    buyPrice: 620,
    icon: 'sword',
    color: '#61AFEF',
    levelReq: 16,
    atkBonus: 28,
    mpRegenBonus: 0.15,
  },
  obsidian_greatsword: {
    id: 'obsidian_greatsword',
    name: '흑요석 화염 대검',
    type: 'weapon',
    rarity: 'epic',
    desc: '용암 황야의 흑요석을 벼려내어 뜨거운 열기를 뿜는 거대 대검.',
    price: 480,
    buyPrice: 1200,
    icon: 'sword',
    color: '#E06C75',
    levelReq: 28,
    atkBonus: 44,
    critBonus: 0.08,
  },
  dragonslayer_sword: {
    id: 'dragonslayer_sword',
    name: '용살자의 뼈검',
    type: 'weapon',
    rarity: 'legendary',
    desc: '본드래곤의 가장 거대한 뼈를 깎아 제작한 전설의 대검.',
    price: 1200,
    icon: 'sword',
    color: '#FFD700',
    levelReq: 35,
    atkBonus: 68,
    critBonus: 0.12,
  },

  // --- Armors (방어구: 최대 HP, 피해 감소 방어력, 이동속도) ---
  traveler_cloth: {
    id: 'traveler_cloth',
    name: '낡은 여행자 가죽옷',
    type: 'armor',
    rarity: 'common',
    desc: '질긴 천과 가죽을 덧댄 초보 모험가의 기본 옷.',
    price: 24,
    buyPrice: 60,
    icon: 'shield',
    color: '#A07855',
    levelReq: 1,
    hpBonus: 35,
    defBonus: 3,
  },
  rabbit_vest: {
    id: 'rabbit_vest',
    name: '들토끼 털조끼',
    type: 'armor',
    rarity: 'uncommon',
    desc: '가볍고 유연하여 발걸음이 날렵해지는 털조끼.',
    price: 60,
    buyPrice: 160,
    icon: 'shield',
    color: '#D19A66',
    levelReq: 6,
    hpBonus: 65,
    defBonus: 5,
    speedBonus: 0.07,
  },
  boar_armor: {
    id: 'boar_armor',
    name: '멧돼지 가죽 갑주',
    type: 'armor',
    rarity: 'uncommon',
    desc: '단단한 멧돼지 가죽과 엄니로 튼튼하게 보강한 방어구.',
    price: 130,
    buyPrice: 340,
    icon: 'shield',
    color: '#8B5A2B',
    levelReq: 11,
    hpBonus: 110,
    defBonus: 9,
  },
  frost_plate: {
    id: 'frost_plate',
    name: '서리 강철 흉갑',
    type: 'armor',
    rarity: 'rare',
    desc: '서리고원의 빙결 광석으로 주조해 물리 충격을 든든히 흡수하는 흉갑.',
    price: 280,
    buyPrice: 720,
    icon: 'shield',
    color: '#4FA8DE',
    levelReq: 18,
    hpBonus: 180,
    defBonus: 16,
  },
  calamity_plate: {
    id: 'calamity_plate',
    name: '재앙의 흑철 갑옷',
    type: 'armor',
    rarity: 'epic',
    desc: '잿빛 해골 분지와 용암 지대의 화염을 견뎌낸 무거운 흑철 중갑.',
    price: 520,
    buyPrice: 1350,
    icon: 'shield',
    color: '#C678DD',
    levelReq: 28,
    hpBonus: 280,
    defBonus: 26,
  },
  dragon_scale_armor: {
    id: 'dragon_scale_armor',
    name: '용비늘 뼈갑주',
    type: 'armor',
    rarity: 'legendary',
    desc: '고대 본드래곤의 갈비뼈와 척추를 엮어 만든 난공불락의 전설 갑주.',
    price: 1300,
    icon: 'shield',
    color: '#FFD700',
    levelReq: 35,
    hpBonus: 440,
    defBonus: 42,
    speedBonus: 0.05,
  },
};

export const SHOP_WEAPONS: ItemDef[] = [
  ITEMS.wooden_sword,
  ITEMS.bone_dagger,
  ITEMS.knight_blade,
  ITEMS.frost_blade,
  ITEMS.obsidian_greatsword,
];

export const SHOP_ARMORS: ItemDef[] = [
  ITEMS.traveler_cloth,
  ITEMS.rabbit_vest,
  ITEMS.boar_armor,
  ITEMS.frost_plate,
  ITEMS.calamity_plate,
];

export function getItemDef(id: string): ItemDef | undefined {
  return ITEMS[id];
}

export interface DroppedItemResult {
  itemId: string;
  item: ItemDef;
}

/**
 * Determine monster item drops based on kind and level tier
 */
export function rollMonsterDrop(kind: EnemyKind, level: number): DroppedItemResult | null {
  const rand = Math.random();

  // Bone Dragon: High-end guaranteed drops + legendary gear chance
  if (kind === 'bone_dragon') {
    if (rand < 0.35) {
      return { itemId: 'dragonslayer_sword', item: ITEMS.dragonslayer_sword };
    }
    if (rand < 0.65) {
      return { itemId: 'dragon_scale_armor', item: ITEMS.dragon_scale_armor };
    }
    if (rand < 0.85) {
      return { itemId: 'dragon_heart', item: ITEMS.dragon_heart };
    }
    return { itemId: 'dragon_rib', item: ITEMS.dragon_rib };
  }

  // Slime family
  if (kind === 'slime') {
    // Gear drop chance (~15%)
    if (rand < 0.05 && level >= 16) {
      return { itemId: 'frost_blade', item: ITEMS.frost_blade };
    }
    if (rand < 0.12) {
      return level >= 5
        ? { itemId: 'bone_dagger', item: ITEMS.bone_dagger }
        : { itemId: 'wooden_sword', item: ITEMS.wooden_sword };
    }
    if (rand < 0.2) {
      return { itemId: 'traveler_cloth', item: ITEMS.traveler_cloth };
    }
    // Materials (~70%)
    if (rand < 0.75) {
      if (level >= 30) return { itemId: 'transcendent_drop', item: ITEMS.transcendent_drop };
      if (level >= 12) return { itemId: 'rainbow_jelly', item: ITEMS.rainbow_jelly };
      return { itemId: 'slime_jelly', item: ITEMS.slime_jelly };
    }
    return null;
  }

  // Rabbit family
  if (kind === 'rabbit') {
    if (rand < 0.08 && level >= 20) {
      return { itemId: 'frost_blade', item: ITEMS.frost_blade };
    }
    if (rand < 0.16) {
      return { itemId: 'rabbit_vest', item: ITEMS.rabbit_vest };
    }
    if (rand < 0.26) {
      return { itemId: 'bone_dagger', item: ITEMS.bone_dagger };
    }
    // Materials (~70%)
    if (rand < 0.78) {
      if (level >= 28) return { itemId: 'golden_carrot', item: ITEMS.golden_carrot };
      if (level >= 10) return { itemId: 'lucky_clover', item: ITEMS.lucky_clover };
      return { itemId: 'rabbit_fur', item: ITEMS.rabbit_fur };
    }
    return null;
  }

  // Boar family
  if (kind === 'boar') {
    if (rand < 0.06 && level >= 28) {
      return { itemId: 'obsidian_greatsword', item: ITEMS.obsidian_greatsword };
    }
    if (rand < 0.14) {
      return { itemId: 'boar_armor', item: ITEMS.boar_armor };
    }
    if (rand < 0.24) {
      return { itemId: 'knight_blade', item: ITEMS.knight_blade };
    }
    // Materials (~70%)
    if (rand < 0.8) {
      if (level >= 30) return { itemId: 'steel_tusk', item: ITEMS.steel_tusk };
      if (level >= 14) return { itemId: 'tough_hide', item: ITEMS.tough_hide };
      return { itemId: 'boar_tusk', item: ITEMS.boar_tusk };
    }
    return null;
  }

  // Skeleton family
  if (kind === 'skeleton') {
    if (rand < 0.07 && level >= 30) {
      return { itemId: 'calamity_plate', item: ITEMS.calamity_plate };
    }
    if (rand < 0.14 && level >= 22) {
      return { itemId: 'frost_plate', item: ITEMS.frost_plate };
    }
    if (rand < 0.22) {
      return level >= 25
        ? { itemId: 'obsidian_greatsword', item: ITEMS.obsidian_greatsword }
        : { itemId: 'knight_blade', item: ITEMS.knight_blade };
    }
    // Materials (~72%)
    if (rand < 0.82) {
      if (level >= 32) return { itemId: 'ancient_remains', item: ITEMS.ancient_remains };
      if (level >= 20) return { itemId: 'skull_fragment', item: ITEMS.skull_fragment };
      return { itemId: 'weathered_bone', item: ITEMS.weathered_bone };
    }
    return null;
  }

  return null;
}
