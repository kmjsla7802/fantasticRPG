import {
  BaseSkillDef,
  BaseSkillId,
  BuildingDef,
  BuildingId,
  EnemyKind,
  FusedSkillDef,
  FusionKey,
  JobDef,
  JobId,
  JobSanctuaryDef,
  MonsterAccessory,
  NpcEntity,
  NpcId,
  RectObstacle,
  WorldProp,
} from './types';

export const WORLD_WIDTH = 9000;
export const WORLD_HEIGHT = 6600;
export const MAX_LEVEL = 50;

export const ASSETS = {
  titleBackdrop: '/src/assets/images/title_backdrop_1797689657361.jpg',
  heroPortrait: '/src/assets/images/hero_portrait_1797689660255.jpg',
  bossPortrait: '/src/assets/images/boss_dragon_portrait_1797689661734.jpg',
} as const;

// 겹받침(ㄳ, ㄵ, ㄶ, ㄺ, ㄻ, ㄼ, ㄽ, ㄾ, ㄿ, ㅀ, ㅄ) 및 거센소리 받침(ㅋ, ㅌ, ㅍ)
const HARD_BATCHIM_JONGS = new Set([3, 5, 6, 9, 10, 11, 12, 13, 14, 15, 18, 24, 25, 26]);
const HARD_BATCHIM_JAMO = new Set([
  'ㄳ',
  'ㄵ',
  'ㄶ',
  'ㄺ',
  'ㄻ',
  'ㄼ',
  'ㄽ',
  'ㄾ',
  'ㄿ',
  'ㅀ',
  'ㅄ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
]);

const CHOSEONG_LIST = [
  'ㄱ',
  'ㄲ',
  'ㄴ',
  'ㄷ',
  'ㄸ',
  'ㄹ',
  'ㅁ',
  'ㅂ',
  'ㅃ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅉ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
];

const MISPRONUNCIATION_BY_CHAR: Record<string, string[]> = {
  콭: ['코다리조림', '콩나물국밥', '콘푸라이트', '코끼리코', '콧바람'],
  롷: ['로켓배송', '로제떡볶이', '롱패딩', '로또1등'],
  촣: ['초코파이', '초당옥수수', '촉촉한초코칩', '초보운전'],
  곩: ['곰탕', '고구마말랭이', '골뱅이무침', '고라니'],
  솷: ['소고기뭇국', '솥뚜껑삼겹살', '소떡소떡', '소크라테스'],
  빪: ['비빔밥', '붕어빵', '빨간어묵', '비눗방울'],
  죮: ['족발막국수', '조청유과', '종이학', '졸음운전'],
  턇: ['타코야키', '탕수육부먹', '토마토달걀볶음', '털실뭉치'],
  둜: ['두부김치', '닭갈비', '도토리묵', '둥굴레차'],
  쐿: ['수제비', '쌈장마늘', '새우튀김', '쑥개떡'],
};

const MISPRONUNCIATION_BY_CHOSEONG: Record<string, string[]> = {
  ㄱ: ['김치볶음밥', '감자수제비', '계란말이', '고구마말랭이', '국밥특대'],
  ㄲ: ['꼬막비빔밥', '깐풍기', '꿀호떡', '깍두기'],
  ㄴ: ['냉모밀', '누룽지백숙', '녹두전', '너구리라면'],
  ㄷ: ['두부김치', '닭갈비', '도토리묵', '돈가스정식'],
  ㄸ: ['떡꼬치', '뚝배기불고기', '떡볶이순대', '땅콩버터'],
  ㄹ: ['로제떡볶이', '라면사리', '로켓배송', '리조또'],
  ㅁ: ['만두국', '마라탕', '멸치국수', '매운어묵'],
  ㅂ: ['비빔밥', '붕어빵', '볶음우동', '부추전'],
  ㅃ: ['빨간어묵', '빵빠레', '뼈해장국', '뿌링클'],
  ㅅ: ['소떡소떡', '순대국밥', '새우튀김', '수제비'],
  ㅆ: ['쌈장마늘', '쑥개떡', '쌀국수', '쏘야볶음'],
  ㅇ: ['어묵탕', '양념치킨', '오징어덮밥', '육개장'],
  ㅈ: ['족발막국수', '제육볶음', '잔치국수', '주먹밥'],
  ㅉ: ['짜파게티', '짬뽕밥', '찜닭', '쫄면'],
  ㅊ: ['참치마요', '치즈돈가스', '초코파이', '초당옥수수'],
  ㅋ: ['콩나물국밥', '코다리조림', '칼국수', '콘푸라이트'],
  ㅌ: ['탕수육부먹', '타코야키', '토마토달걀볶음', '튀김우동'],
  ㅍ: ['파전', '팥빙수', '피자토스트', '편육'],
  ㅎ: ['해물파전', '호떡', '핫도그', '황태해장국'],
};

const FALLBACK_NICKNAMES = [
  '국밥특대',
  '참치마요',
  '어묵탕',
  '계란말이',
  '치즈돈가스',
  '김치볶음밥',
  '떡꼬치',
  '감자수제비',
];

export function hasHardBatchim(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  for (const ch of trimmed) {
    if (HARD_BATCHIM_JAMO.has(ch)) {
      return true;
    }
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const jong = (code - 0xac00) % 28;
      if (HARD_BATCHIM_JONGS.has(jong)) {
        return true;
      }
    }
  }
  return false;
}

export function getMispronouncedName(nickname: string, mispronounceEnabled?: boolean): string {
  const clean = nickname.trim() || '모험가';
  const shouldMispronounce = mispronounceEnabled ?? hasHardBatchim(clean);
  if (!shouldMispronounce) {
    return clean;
  }
  const firstChar = clean.charAt(0);
  let pool = MISPRONUNCIATION_BY_CHAR[firstChar];
  if (!pool) {
    const code = firstChar.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const choIdx = Math.floor((code - 0xac00) / 588);
      const cho = CHOSEONG_LIST[choIdx];
      pool = MISPRONUNCIATION_BY_CHOSEONG[cho];
    }
  }
  const finalPool = pool ?? FALLBACK_NICKNAMES;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

export const NORMAL_JOB_IDS: JobId[] = [
  'warrior',
  'mage',
  'archer',
  'rogue',
  'cleric',
  'paladin',
  'assassin',
  'warlock',
  'hunter',
  'monk',
  'bard',
  'druid',
];

export const HIDDEN_JOB_IDS: JobId[] = [
  'super_novice',
  'spellblade',
  'gukbap_alchemist',
  'king_novice',
  'calcium_breaker',
];

export const ALL_JOB_IDS: JobId[] = [...NORMAL_JOB_IDS, ...HIDDEN_JOB_IDS];

// 12 Dedicated Themed Job Master Sanctuaries spread across the massive 9000×6600 continent
export const JOB_SANCTUARIES: JobSanctuaryDef[] = [
  {
    jobId: 'warrior',
    name: '기사 훈련장',
    locationHint: '마을 동쪽 기사 훈련장',
    x: 3420,
    y: 3050,
    radius: 255,
    groundColor: '#C5A276',
    rimColor: '#8B6540',
    accentColor: '#C84B31',
    theme: 'arena',
  },
  {
    jobId: 'paladin',
    name: '빛의 성채 마당',
    locationHint: '북동쪽 빛의 성채 마당',
    x: 3520,
    y: 1650,
    radius: 260,
    groundColor: '#E5DFCE',
    rimColor: '#C48F2D',
    accentColor: '#C48F2D',
    theme: 'bastion',
  },
  {
    jobId: 'monk',
    name: '붉은 수련원',
    locationHint: '남동쪽 붉은 수련원',
    x: 3420,
    y: 4520,
    radius: 255,
    groundColor: '#C98A5F',
    rimColor: '#8B4527',
    accentColor: '#D16A2E',
    theme: 'dojo',
  },
  {
    jobId: 'cleric',
    name: '고요한 성당 앞마당',
    locationHint: '마을 북쪽 성당 앞마당',
    x: 1780,
    y: 1480,
    radius: 260,
    groundColor: '#E6ECEE',
    rimColor: '#2D8CA8',
    accentColor: '#2D8CA8',
    theme: 'chapel',
  },
  {
    jobId: 'bard',
    name: '바람의 원형 무대',
    locationHint: '마을 남쪽 원형 무대',
    x: 1780,
    y: 4980,
    radius: 245,
    groundColor: '#C49A6E',
    rimColor: '#BA5A73',
    accentColor: '#BA5A73',
    theme: 'stage',
  },
  {
    jobId: 'mage',
    name: '푸른 비전 탑 터',
    locationHint: '북쪽 중앙 비전 탑 터',
    x: 5120,
    y: 1420,
    radius: 270,
    groundColor: '#69728C',
    rimColor: '#3374B8',
    accentColor: '#5DA3E6',
    theme: 'arcane',
  },
  {
    jobId: 'archer',
    name: '녹음 사격장',
    locationHint: '동남쪽 숲 녹음 사격장',
    x: 5120,
    y: 4340,
    radius: 260,
    groundColor: '#84A863',
    rimColor: '#3D9B62',
    accentColor: '#3D9B62',
    theme: 'archery',
  },
  {
    jobId: 'hunter',
    name: '야생 추적 야영지',
    locationHint: '남쪽 깊은 숲 야영지',
    x: 5160,
    y: 5760,
    radius: 255,
    groundColor: '#8E7B58',
    rimColor: '#5B7F3B',
    accentColor: '#5B7F3B',
    theme: 'camp',
  },
  {
    jobId: 'druid',
    name: '고대 거목 숲',
    locationHint: '남서쪽 고대 거목 숲',
    x: 820,
    y: 5680,
    radius: 265,
    groundColor: '#548259',
    rimColor: '#315C3A',
    accentColor: '#7BE0A0',
    theme: 'grove',
  },
  {
    jobId: 'rogue',
    name: '뒷골목 폐가',
    locationHint: '마을 서쪽 뒷골목 폐가',
    x: 700,
    y: 2560,
    radius: 240,
    groundColor: '#787A7C',
    rimColor: '#45484C',
    accentColor: '#AEB6BF',
    theme: 'alley',
  },
  {
    jobId: 'assassin',
    name: '달빛 대나무 뜰',
    locationHint: '동북쪽 끝 대나무 뜰',
    x: 6620,
    y: 960,
    radius: 255,
    groundColor: '#555E5F',
    rimColor: '#3F344A',
    accentColor: '#A98AC4',
    theme: 'bamboo',
  },
  {
    jobId: 'warlock',
    name: '잿빛 저주 공터',
    locationHint: '동남쪽 끝 저주 공터',
    x: 6620,
    y: 5120,
    radius: 265,
    groundColor: '#574B58',
    rimColor: '#7A3E82',
    accentColor: '#C274CC',
    theme: 'cursed',
  },
];

export const JOB_NPC_LOCATION_HINTS: Partial<Record<JobId, string>> = Object.fromEntries(
  JOB_SANCTUARIES.map((s) => [s.jobId, s.locationHint])
) as Partial<Record<JobId, string>>;

export const JOBS: Record<JobId, JobDef> = {
  novice: {
    id: 'novice',
    name: '초보자',
    tier: 'novice',
    role: '시작 직업',
    desc: '아직 직업을 정하지 않은 모험가. Lv.5가 되면 각 직업 교관 NPC에게서 전직 퀘스트를 받을 수 있습니다.',
    accent: '#8C7A65',
    startingSkill: 'slash',
    hpMult: 1.0,
    mpMult: 1.0,
    atkMult: 1.0,
    speedMult: 1.0,
    critBonus: 0.0,
    mpRegenMult: 1.0,
    fusionDmgMult: 1.0,
    cooldownMult: 1.0,
  },

  warrior: {
    id: 'warrior',
    name: '전사',
    tier: 'normal',
    role: '근접 딜탱',
    desc: '튼튼한 체력과 정직한 칼질. 평범해서 가장 든든한 정통 검사.',
    accent: '#C84B31',
    startingSkill: 'slash',
    quest: { title: '몬스터 5마리 처치', metric: 'kills', target: 5 },
    hpMult: 1.25,
    mpMult: 0.9,
    atkMult: 1.12,
    speedMult: 0.98,
    critBonus: 0.04,
    mpRegenMult: 0.95,
    fusionDmgMult: 1.0,
    cooldownMult: 1.0,
  },
  mage: {
    id: 'mage',
    name: '마법사',
    tier: 'normal',
    role: '원거리 화력',
    desc: '풍부한 마나와 빠른 마나 회복으로 불꽃 마법을 난사합니다.',
    accent: '#3374B8',
    startingSkill: 'ember',
    quest: { title: '불씨 10회 시전', metric: 'emberCast', target: 10 },
    hpMult: 0.85,
    mpMult: 1.45,
    atkMult: 1.18,
    speedMult: 0.98,
    critBonus: 0.05,
    mpRegenMult: 1.4,
    fusionDmgMult: 1.1,
    cooldownMult: 0.94,
  },
  archer: {
    id: 'archer',
    name: '궁수',
    tier: 'normal',
    role: '원거리 연사',
    desc: '날렵한 발놀림과 정확한 활 솜씨로 안전 거리를 지킵니다.',
    accent: '#3D9B62',
    startingSkill: 'arrow',
    quest: { title: '화살 8회 발사 (두루마리 필요)', metric: 'arrowCast', target: 8 },
    hpMult: 0.95,
    mpMult: 1.05,
    atkMult: 1.08,
    speedMult: 1.14,
    critBonus: 0.1,
    mpRegenMult: 1.05,
    fusionDmgMult: 1.0,
    cooldownMult: 0.92,
  },
  rogue: {
    id: 'rogue',
    name: '도적',
    tier: 'normal',
    role: '기동 치명타',
    desc: '매우 빠른 이동 속도와 높은 치명타 확률로 빈틈을 찌릅니다.',
    accent: '#59636E',
    startingSkill: 'slash',
    quest: { title: '구르기 8회 사용', metric: 'dash', target: 8 },
    hpMult: 0.92,
    mpMult: 1.0,
    atkMult: 1.05,
    speedMult: 1.24,
    critBonus: 0.18,
    mpRegenMult: 1.0,
    fusionDmgMult: 1.02,
    cooldownMult: 0.9,
  },
  cleric: {
    id: 'cleric',
    name: '성직자',
    tier: 'normal',
    role: '회복 지원',
    desc: '보호 스킬로 시작하며 높은 체력·마나 안정성을 자랑합니다.',
    accent: '#2D8CA8',
    startingSkill: 'guard',
    quest: { title: '보호 4회 시전 (두루마리 필요)', metric: 'guardCast', target: 4 },
    hpMult: 1.15,
    mpMult: 1.35,
    atkMult: 0.95,
    speedMult: 1.0,
    critBonus: 0.02,
    mpRegenMult: 1.35,
    fusionDmgMult: 1.0,
    cooldownMult: 0.92,
  },
  paladin: {
    id: 'paladin',
    name: '팔라딘',
    tier: 'normal',
    role: '수호 기사',
    desc: '전사의 몸빵과 성직자의 신성 보호막을 겸비한 클래식 기사.',
    accent: '#C48F2D',
    startingSkill: 'slash',
    startingSecondary: 'guard',
    quest: { title: '몬스터 8마리 처치', metric: 'kills', target: 8 },
    hpMult: 1.38,
    mpMult: 1.1,
    atkMult: 1.04,
    speedMult: 0.94,
    critBonus: 0.03,
    mpRegenMult: 1.05,
    fusionDmgMult: 1.0,
    cooldownMult: 1.0,
  },
  assassin: {
    id: 'assassin',
    name: '암살자',
    tier: 'normal',
    role: '극딜 암살',
    desc: '유리 대포지만 치명타 확률과 공격력이 최상위권입니다.',
    accent: '#3F344A',
    startingSkill: 'slash',
    quest: { title: '치명타 5회 적중', metric: 'crits', target: 5 },
    hpMult: 0.8,
    mpMult: 1.05,
    atkMult: 1.25,
    speedMult: 1.22,
    critBonus: 0.25,
    mpRegenMult: 1.05,
    fusionDmgMult: 1.08,
    cooldownMult: 0.88,
  },
  warlock: {
    id: 'warlock',
    name: '흑마법사',
    tier: 'normal',
    role: '저주 폭딜',
    desc: '강력한 화염 마법을 쓰지만 체력이 낮아 거리 조절이 핵심입니다.',
    accent: '#7A3E82',
    startingSkill: 'ember',
    quest: { title: '불씨 16회 시전', metric: 'emberCast', target: 16 },
    hpMult: 0.78,
    mpMult: 1.5,
    atkMult: 1.26,
    speedMult: 0.96,
    critBonus: 0.08,
    mpRegenMult: 1.25,
    fusionDmgMult: 1.16,
    cooldownMult: 0.96,
  },
  hunter: {
    id: 'hunter',
    name: '사냥꾼',
    tier: 'normal',
    role: '추적 사수',
    desc: '야생 몬스터 상대로 안정적인 밸런스를 가진 원거리 사냥꾼.',
    accent: '#5B7F3B',
    startingSkill: 'arrow',
    quest: { title: '들토끼·멧돼지 3마리 처치', metric: 'wildKills', target: 3 },
    hpMult: 1.08,
    mpMult: 1.05,
    atkMult: 1.1,
    speedMult: 1.12,
    critBonus: 0.12,
    mpRegenMult: 1.05,
    fusionDmgMult: 1.02,
    cooldownMult: 0.95,
  },
  monk: {
    id: 'monk',
    name: '격투가',
    tier: 'normal',
    role: '연타 근접',
    desc: '쿨타임이 짧고 몸놀림이 경쾌한 맨손 스타일 근접 투사.',
    accent: '#D16A2E',
    startingSkill: 'slash',
    quest: { title: '베기 10회 사용', metric: 'slashCast', target: 10 },
    hpMult: 1.18,
    mpMult: 0.95,
    atkMult: 1.12,
    speedMult: 1.18,
    critBonus: 0.12,
    mpRegenMult: 1.0,
    fusionDmgMult: 1.04,
    cooldownMult: 0.84,
  },
  bard: {
    id: 'bard',
    name: '음유시인',
    tier: 'normal',
    role: '리듬 유틸',
    desc: '빠른 재사용과 넘치는 마나로 기술을 흥겹게 돌립니다.',
    accent: '#BA5A73',
    startingSkill: 'guard',
    startingSecondary: 'arrow',
    quest: { title: '골드 60G 모으기', metric: 'goldEarned', target: 60 },
    hpMult: 0.95,
    mpMult: 1.38,
    atkMult: 0.98,
    speedMult: 1.12,
    critBonus: 0.08,
    mpRegenMult: 1.45,
    fusionDmgMult: 1.05,
    cooldownMult: 0.85,
  },
  druid: {
    id: 'druid',
    name: '드루이드',
    tier: 'normal',
    role: '자연 균형',
    desc: '불씨와 보호를 고루 다루는 다재다능한 숲의 수호자.',
    accent: '#3F8060',
    startingSkill: 'ember',
    startingSecondary: 'guard',
    quest: { title: 'NPC와 대화 3회', metric: 'npcTalks', target: 3 },
    hpMult: 1.12,
    mpMult: 1.22,
    atkMult: 1.02,
    speedMult: 1.04,
    critBonus: 0.05,
    mpRegenMult: 1.22,
    fusionDmgMult: 1.05,
    cooldownMult: 0.94,
  },

  super_novice: {
    id: 'super_novice',
    name: '초초보자',
    tier: 'hidden',
    role: '히든 · 모든 길의 끝',
    desc: '모든 일반 직업을 경험한 자에게만 열린 길. 유일하게 스킬 융합을 다룰 수 있습니다.',
    accent: '#D97B1E',
    startingSkill: 'slash',
    startingSecondary: 'ember',
    hpMult: 1.12,
    mpMult: 1.25,
    atkMult: 1.1,
    speedMult: 1.08,
    critBonus: 0.1,
    mpRegenMult: 1.3,
    fusionDmgMult: 1.3,
    cooldownMult: 0.88,
  },
  spellblade: {
    id: 'spellblade',
    name: '마검사',
    tier: 'hidden',
    role: '뜻밖의 각성',
    desc: '검과 마법의 경계를 오가다 우연히 깨우친 직업.',
    accent: '#8C3F5A',
    startingSkill: 'slash',
    startingSecondary: 'ember',
    hpMult: 1.16,
    mpMult: 1.28,
    atkMult: 1.18,
    speedMult: 1.08,
    critBonus: 0.12,
    mpRegenMult: 1.2,
    fusionDmgMult: 1.22,
    cooldownMult: 0.9,
  },
  gukbap_alchemist: {
    id: 'gukbap_alchemist',
    name: '국밥 연금술사',
    tier: 'hidden',
    role: '뜻밖의 각성',
    desc: '뜨거운 비약과 국밥을 반복해 끓이다가 눈을 뜬 괴짜 연금술사.',
    accent: '#B83A1A',
    startingSkill: 'ember',
    startingSecondary: 'guard',
    hpMult: 1.15,
    mpMult: 1.5,
    atkMult: 1.16,
    speedMult: 1.04,
    critBonus: 0.1,
    mpRegenMult: 1.5,
    fusionDmgMult: 1.38,
    cooldownMult: 0.86,
  },
  king_novice: {
    id: 'king_novice',
    name: '왕초초초보자',
    tier: 'hidden',
    role: '뜻밖의 각성',
    desc: '직업을 내려놓고도 끝까지 버틴 자가 우연히 마주하는 경지.',
    accent: '#B8860B',
    startingSkill: 'slash',
    startingSecondary: 'ember',
    hpMult: 1.3,
    mpMult: 1.45,
    atkMult: 1.28,
    speedMult: 1.16,
    critBonus: 0.18,
    mpRegenMult: 1.45,
    fusionDmgMult: 1.45,
    cooldownMult: 0.82,
  },
  calcium_breaker: {
    id: 'calcium_breaker',
    name: '칼슘 브레이커',
    tier: 'hidden',
    role: '뜻밖의 각성',
    desc: '뼈드래곤을 맨몸으로 부숴버린 뒤 어쩌다 얻은 별명.',
    accent: '#545D66',
    startingSkill: 'slash',
    startingSecondary: 'arrow',
    hpMult: 1.35,
    mpMult: 1.25,
    atkMult: 1.36,
    speedMult: 1.18,
    critBonus: 0.24,
    mpRegenMult: 1.25,
    fusionDmgMult: 1.4,
    cooldownMult: 0.84,
  },
};

export function getJobTitleByLevel(level: number, jobId: JobId): string {
  const job = JOBS[jobId];
  if (job.tier === 'novice') {
    return level >= 5 ? '초보자 (전직 가능)' : '초보자';
  }
  const prefix = job.tier === 'hidden' ? '[히든] ' : '';
  if (level >= 50) return `${prefix}만렙 ${job.name}`;
  if (level >= 25) return `${prefix}고인물 ${job.name}`;
  if (level >= 10) return `${prefix}숙련 ${job.name}`;
  return `${prefix}${job.name}`;
}

export const BASE_SKILLS: Record<BaseSkillId, BaseSkillDef> = {
  slash: {
    id: 'slash',
    name: '베기',
    shortDesc: '기본 나무검 휘두르기',
    color: '#D94A38',
    accent: '#F6C89F',
    mpCost: 0,
    cooldown: 0.3,
    damage: 22,
    icon: 'sword',
  },
  ember: {
    id: 'ember',
    name: '불씨',
    shortDesc: '따뜻한 화염 구슬 발사',
    color: '#E66B22',
    accent: '#FFE08A',
    mpCost: 6,
    cooldown: 0.42,
    damage: 26,
    icon: 'flame',
  },
  arrow: {
    id: 'arrow',
    name: '화살',
    shortDesc: '관통하는 빠른 화살',
    color: '#3D9B62',
    accent: '#CBEFC8',
    mpCost: 4,
    cooldown: 0.25,
    damage: 18,
    icon: 'bow',
  },
  guard: {
    id: 'guard',
    name: '보호',
    shortDesc: '소량 회복 + 밀치기 파동',
    color: '#3374B8',
    accent: '#C4E4FF',
    mpCost: 12,
    cooldown: 1.4,
    damage: 14,
    icon: 'shield',
  },
};

export const BASE_SKILL_ORDER: BaseSkillId[] = ['slash', 'ember', 'arrow', 'guard'];

export function getFusionKey(a: BaseSkillId, b: BaseSkillId): FusionKey {
  const sorted = [a, b].sort();
  return `${sorted[0]}+${sorted[1]}` as FusionKey;
}

export const FUSED_SKILLS: Record<FusionKey, FusedSkillDef> = {
  'slash+slash': {
    key: 'slash+slash',
    ingredients: ['slash', 'slash'],
    name: '대충 휘두르기',
    subtitle: '검술 + 검술',
    desc: '무식하게 큰 회전 베기로 주변 적을 싹 쓸어버립니다.',
    color: '#C83A2B',
    accent: '#FFD9B3',
    mpCost: 14,
    cooldown: 1.1,
    damageMult: 2.15,
    kind: 'giant_spin',
  },
  'ember+slash': {
    key: 'ember+slash',
    ingredients: ['slash', 'ember'],
    name: '불타는 칼날',
    subtitle: '검술 + 마법',
    desc: '전방으로 화상 검파를 날려 적을 뜨겁게 굽습니다.',
    color: '#E0531F',
    accent: '#FFE07A',
    mpCost: 16,
    cooldown: 1.0,
    damageMult: 2.3,
    kind: 'fire_wave',
  },
  'arrow+slash': {
    key: 'arrow+slash',
    ingredients: ['slash', 'arrow'],
    name: '검기 발사',
    subtitle: '검술 + 궁술',
    desc: '관통 검기 3줄기를 부채꼴로 날립니다.',
    color: '#2E8B7D',
    accent: '#D2F8EF',
    mpCost: 16,
    cooldown: 1.05,
    damageMult: 1.65,
    kind: 'sword_beam',
  },
  'guard+slash': {
    key: 'guard+slash',
    ingredients: ['slash', 'guard'],
    name: '철벽 반격',
    subtitle: '검술 + 보호',
    desc: '짧은 보호막과 함께 강한 기절 충격파를 터뜨립니다.',
    color: '#4669A8',
    accent: '#DDE8FF',
    mpCost: 18,
    cooldown: 1.6,
    damageMult: 1.9,
    kind: 'iron_counter',
  },
  'ember+ember': {
    key: 'ember+ember',
    ingredients: ['ember', 'ember'],
    name: '과열된 국밥',
    subtitle: '마법 + 마법',
    desc: '조준 위치에 끓어오르는 대형 화염 폭발을 일으킵니다.',
    color: '#D93E14',
    accent: '#FFF0A0',
    mpCost: 22,
    cooldown: 1.5,
    damageMult: 3.0,
    kind: 'boiling_pot',
  },
  'arrow+ember': {
    key: 'arrow+ember',
    ingredients: ['ember', 'arrow'],
    name: '폭죽 화살',
    subtitle: '마법 + 궁술',
    desc: '명중 시 폭발하는 불화살 5발을 연사합니다.',
    color: '#E57A1F',
    accent: '#FFE9A8',
    mpCost: 18,
    cooldown: 1.25,
    damageMult: 1.4,
    kind: 'firework_volley',
  },
  'ember+guard': {
    key: 'ember+guard',
    ingredients: ['ember', 'guard'],
    name: '따끈한 방패',
    subtitle: '마법 + 보호',
    desc: '5초간 주변 적을 태우며 돌진하는 화염 방패를 두릅니다.',
    color: '#CC5533',
    accent: '#FFD49B',
    mpCost: 20,
    cooldown: 2.8,
    damageMult: 1.15,
    kind: 'warm_orbit',
  },
  'arrow+arrow': {
    key: 'arrow+arrow',
    ingredients: ['arrow', 'arrow'],
    name: '기관총 화살',
    subtitle: '궁술 + 궁술',
    desc: '고속 관통 화살 7발을 쫙 펼쳐 발사합니다.',
    color: '#2F8F53',
    accent: '#D5F7D3',
    mpCost: 15,
    cooldown: 0.95,
    damageMult: 1.2,
    kind: 'arrow_storm',
  },
  'arrow+guard': {
    key: 'arrow+guard',
    ingredients: ['arrow', 'guard'],
    name: '안전 제일 샷',
    subtitle: '궁술 + 보호',
    desc: '살짝 뒤로 빠지면서 견제 화살 4발과 소량 회복을 얻습니다.',
    color: '#3483A1',
    accent: '#C9EFFA',
    mpCost: 16,
    cooldown: 1.4,
    damageMult: 1.4,
    kind: 'safe_shot',
  },
  'guard+guard': {
    key: 'guard+guard',
    ingredients: ['guard', 'guard'],
    name: '존버의 왕',
    subtitle: '보호 + 보호',
    desc: '체력을 크게 회복하고 주변 몬스터를 튕겨내며 기절시킵니다.',
    color: '#2963A8',
    accent: '#D4EBFF',
    mpCost: 24,
    cooldown: 3.2,
    damageMult: 1.6,
    kind: 'king_heal',
  },
};

export const ALL_FUSION_KEYS: FusionKey[] = Object.keys(FUSED_SKILLS) as FusionKey[];

// Landmarks on the expanded 9000×6600 continent
export const VILLAGE_CENTER = { x: 1800, y: 3300 };
export const VILLAGE_SAFE_RADIUS = 480;
export const CAMPFIRE_POS = { x: 1800, y: 3310 };
export const ALTAR_POS = { x: 2055, y: 3210 };
export const BOSS_ARENA_CENTER = { x: 8320, y: 5820 };
export const BOSS_ARENA_RADIUS = 400;
export const BOSS_GATE_RECT = { x: 8230, y: 5260, w: 180, h: 52 };
export const BOSS_GATE_REQUIRED_LEVEL = 25;

// Shared road network rendered on both the terrain and minimap so they stay strictly synced
export const WORLD_ROADS: Array<{ x1: number; y1: number; x2: number; y2: number; w: number }> = [
  { x1: 1800, y1: 3300, x2: 5060, y2: 3220, w: 96 },
  { x1: 1800, y1: 3300, x2: 1780, y2: 1480, w: 78 },
  { x1: 1800, y1: 3300, x2: 1780, y2: 4980, w: 78 },
  { x1: 1800, y1: 3300, x2: 700, y2: 2560, w: 72 },
  { x1: 1780, y1: 4980, x2: 820, y2: 5680, w: 62 },
  { x1: 3420, y1: 3050, x2: 3520, y2: 1650, w: 66 },
  { x1: 3420, y1: 3050, x2: 3420, y2: 4520, w: 66 },
  { x1: 3520, y1: 1650, x2: 5120, y2: 1420, w: 62 },
  { x1: 5120, y1: 1420, x2: 6620, y2: 960, w: 58 },
  { x1: 3420, y1: 4520, x2: 5120, y2: 4340, w: 62 },
  { x1: 5120, y1: 4340, x2: 5160, y2: 5760, w: 58 },
  { x1: 5120, y1: 4340, x2: 6620, y2: 5120, w: 58 },
  { x1: 5060, y1: 3220, x2: 7480, y2: 3880, w: 58 },
  { x1: 6620, y1: 960, x2: 7620, y2: 1980, w: 54 },
  { x1: 1780, y1: 4980, x2: 3020, y2: 5820, w: 54 },
];

export interface HuntingGroundDef {
  id: string;
  name: string;
  minLv: number;
  maxLv: number;
  x: number;
  y: number;
  radius: number;
  groundColor: string;
  accentColor: string;
  monsters: Array<'slime' | 'rabbit' | 'boar' | 'skeleton'>;
  scale: number;
  respawnSec: number;
  mobCount: number;
}

export const HUNTING_GROUNDS: HuntingGroundDef[] = [
  {
    id: 'meadow_slime',
    name: '푸른 슬라임 초원',
    minLv: 1,
    maxLv: 5,
    x: 2620,
    y: 3680,
    radius: 440,
    groundColor: '#7EA55D',
    accentColor: '#58B4D1',
    monsters: ['slime'],
    scale: 1,
    respawnSec: 6.5,
    mobCount: 6,
  },
  {
    id: 'rabbit_hills',
    name: '들토끼 바람 언덕',
    minLv: 6,
    maxLv: 10,
    x: 2560,
    y: 2180,
    radius: 460,
    groundColor: '#A9A25E',
    accentColor: '#E5B24C',
    monsters: ['rabbit'],
    scale: 1.45,
    respawnSec: 7.5,
    mobCount: 6,
  },
  {
    id: 'boar_forest',
    name: '멧돼지 붉은 숲',
    minLv: 11,
    maxLv: 15,
    x: 4280,
    y: 3720,
    radius: 500,
    groundColor: '#7C714A',
    accentColor: '#C4683D',
    monsters: ['boar'],
    scale: 2.2,
    respawnSec: 8.5,
    mobCount: 6,
  },
  {
    id: 'frost_ridge',
    name: '서리 고원 능선',
    minLv: 16,
    maxLv: 20,
    x: 4360,
    y: 680,
    radius: 520,
    groundColor: '#8CA3AA',
    accentColor: '#72B7D9',
    monsters: ['slime', 'rabbit', 'boar', 'skeleton'],
    scale: 3.3,
    respawnSec: 9.5,
    mobCount: 6,
  },
  {
    id: 'dark_swamp',
    name: '어둠의 뿌리 늪지',
    minLv: 21,
    maxLv: 28,
    x: 3020,
    y: 5820,
    radius: 560,
    groundColor: '#485B49',
    accentColor: '#7AA86E',
    monsters: ['slime', 'boar', 'rabbit', 'skeleton'],
    scale: 4.8,
    respawnSec: 10.5,
    mobCount: 8,
  },
  {
    id: 'bone_basin',
    name: '잿빛 해골 분지',
    minLv: 29,
    maxLv: 35,
    x: 7620,
    y: 1980,
    radius: 580,
    groundColor: '#69646A',
    accentColor: '#B89B8F',
    monsters: ['skeleton', 'boar'],
    scale: 6.8,
    respawnSec: 11.5,
    mobCount: 7,
  },
  {
    id: 'lava_wastes',
    name: '타오르는 용암 황야',
    minLv: 36,
    maxLv: 45,
    x: 7480,
    y: 3880,
    radius: 600,
    groundColor: '#7D4635',
    accentColor: '#F58529',
    monsters: ['slime', 'rabbit', 'boar', 'skeleton'],
    scale: 9.4,
    respawnSec: 13,
    mobCount: 8,
  },
];

export interface MonsterLevelProfile {
  level: number;
  kind: Exclude<EnemyKind, 'bone_dragon'>;
  name: string;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
  visualScale: number;
  accessory: MonsterAccessory;
  hp: number;
  damage: number;
  speed: number;
  exp: number;
  gold: number;
}

type MonsterTemplate = [
  Exclude<EnemyKind, 'bone_dragon'>,
  string,
  string,
  string,
  string,
  number,
  MonsterAccessory,
];

// Unique monster identity, color palette, size, and accessory for EVERY level from Lv.1 to Lv.45
const MONSTER_LEVEL_TABLE: MonsterTemplate[] = [
  // Lv.1 ~ Lv.5: 푸른 슬라임 초원
  ['slime', '이슬 슬라임', '#67C5E0', '#C4F0FF', '#2A241E', 0.9, 'none'],
  ['slime', '새싹 슬라임', '#74C66B', '#D5F7B8', '#2A241E', 0.95, 'sprout'],
  ['slime', '딸기 슬라임', '#EB7D97', '#FFD0DC', '#2A241E', 1.0, 'sprout'],
  ['slime', '꿀단지 슬라임', '#EAB949', '#FFF1B8', '#2A241E', 1.06, 'halo'],
  ['slime', '왕관 푸딩 슬라임', '#45B8AC', '#C2FFF8', '#1F2A2A', 1.15, 'crown'],

  // Lv.6 ~ Lv.10: 들토끼 바람 언덕
  ['rabbit', '겁쟁이 들토끼', '#EFE7DC', '#F5D2D2', '#C2463A', 0.92, 'none'],
  ['rabbit', '당근 도둑 토끼', '#F2B880', '#FFE4C4', '#A83226', 0.98, 'bandana'],
  ['rabbit', '복싱 들토끼', '#C97B63', '#F5D0C5', '#9E2A2B', 1.05, 'bandana'],
  ['rabbit', '번개 귀 토끼', '#F4D35E', '#FFF8C4', '#D94A38', 1.1, 'spikes'],
  ['rabbit', '야생 토끼 두목', '#DCDFE4', '#FFFFFF', '#E63946', 1.18, 'crown'],

  // Lv.11 ~ Lv.15: 멧돼지 붉은 숲
  ['boar', '아기 멧돼지', '#A67C5E', '#D8B49A', '#2A241E', 0.88, 'none'],
  ['boar', '도토리 멧돼지', '#8D6E48', '#C9B382', '#2A241E', 0.96, 'sprout'],
  ['boar', '진흙 멧돼지', '#6B5344', '#A38B7A', '#2A241E', 1.03, 'spikes'],
  ['boar', '붉은 엄니 멧돼지', '#8F4035', '#E08A7B', '#FFE066', 1.1, 'horns'],
  ['boar', '강철 멧돼지 대장', '#5C6C7D', '#B0C0D0', '#FF6E59', 1.18, 'helmet'],

  // Lv.16 ~ Lv.20: 서리 고원 능선
  ['slime', '서리 정령 슬라임', '#7EC8E3', '#E8FAFF', '#1D3557', 1.08, 'spikes'],
  ['rabbit', '눈덩이 토끼', '#EDF4F7', '#B8E0F0', '#2E86AB', 1.06, 'bandana'],
  ['boar', '빙결 멧돼지', '#4A6FA5', '#A8D0F0', '#FFFFFF', 1.12, 'horns'],
  ['skeleton', '서리 해골 보병', '#D7E8F0', '#8AB4CC', '#1D3557', 1.04, 'helmet'],
  ['skeleton', '얼음 방패 해골', '#A2D2E8', '#EBF7FC', '#005F73', 1.14, 'cape'],

  // Lv.21 ~ Lv.28: 어둠의 뿌리 늪지
  ['slime', '늪지 독슬라임', '#6EA84F', '#C7F299', '#3D1E4D', 1.1, 'spikes'],
  ['boar', '이끼 멧돼지', '#4E6B47', '#94BA88', '#D9ED92', 1.12, 'sprout'],
  ['rabbit', '포자 토끼', '#8A6F9B', '#D5BFE6', '#B5F35C', 1.08, 'halo'],
  ['skeleton', '덩굴 해골병', '#9EB39E', '#4F772D', '#2A241E', 1.06, 'sprout'],
  ['skeleton', '썩은 뿌리 기사', '#5A7355', '#B0D9A5', '#FFE066', 1.14, 'cape'],
  ['slime', '저주 맹독 슬라임', '#9E3E8C', '#F29FE2', '#FFE066', 1.15, 'flames'],
  ['rabbit', '밤그림자 토끼', '#4C4366', '#9D8FC7', '#FF6E59', 1.12, 'cape'],
  ['boar', '심연 멧돼지', '#3E2F4A', '#9A78B5', '#FF4D6D', 1.2, 'horns'],

  // Lv.29 ~ Lv.35: 잿빛 해골 분지
  ['skeleton', '고대 뼈창병', '#DDD5C5', '#9A9080', '#2A241E', 1.06, 'helmet'],
  ['skeleton', '잿빛 해골 검객', '#B6B1AD', '#E3DFDB', '#D94A38', 1.12, 'cape'],
  ['skeleton', '그을린 해골 병사', '#6F6A68', '#C4BAB6', '#FF8A2B', 1.12, 'flames'],
  ['boar', '핏빛 송곳니 멧돼지', '#7D2832', '#E07A85', '#FFE066', 1.22, 'horns'],
  ['skeleton', '망령의 뼈기사', '#8999AD', '#D4E2F2', '#72D9F0', 1.16, 'halo'],
  ['skeleton', '검은 철갑 해골', '#4A4E57', '#949AA8', '#FF5A26', 1.2, 'helmet'],
  ['skeleton', '분지 수문장 해골', '#5E383C', '#E8D5B7', '#FFE066', 1.28, 'crown'],

  // Lv.36 ~ Lv.45: 타오르는 용암 황야
  ['slime', '불씨 슬라임', '#EB6424', '#FFE08A', '#2A241E', 1.16, 'flames'],
  ['rabbit', '숯검댕 들토끼', '#5C4B48', '#F28F3B', '#FFE066', 1.14, 'flames'],
  ['boar', '화염 엄니 멧돼지', '#A83226', '#F49D37', '#FFF0A0', 1.24, 'horns'],
  ['slime', '용암 껍질 슬라임', '#8C2D19', '#FF9F1C', '#FFE066', 1.2, 'spikes'],
  ['skeleton', '홍련 해골 기사', '#C84B31', '#FFD27D', '#181410', 1.2, 'cape'],
  ['boar', '흑요석 멧돼지', '#362C2E', '#B56B45', '#FF6E59', 1.26, 'crown'],
  ['rabbit', '지옥불 토끼', '#9B1D20', '#FF9F1C', '#FFF0A0', 1.18, 'horns'],
  ['skeleton', '재앙의 뼈군주', '#4D4245', '#F2E8CF', '#FF5A26', 1.26, 'crown'],
  ['skeleton', '태초의 화염 골격', '#B54A28', '#FFE5A0', '#FFFFFF', 1.28, 'halo'],
  ['skeleton', '황야의 멸망 기사', '#3A2E25', '#FFD76E', '#FF4D29', 1.34, 'crown'],
];

const BASE_RADIUS_BY_KIND: Record<Exclude<EnemyKind, 'bone_dragon'>, number> = {
  slime: 19,
  rabbit: 18,
  boar: 24,
  skeleton: 21,
};

const BASE_SPEED_BY_KIND: Record<Exclude<EnemyKind, 'bone_dragon'>, number> = {
  slime: 78,
  rabbit: 122,
  boar: 98,
  skeleton: 94,
};

export function getMonsterProfileForLevel(level: number): MonsterLevelProfile {
  const safeLv = Math.max(1, Math.round(level));
  const idx = (safeLv - 1) % MONSTER_LEVEL_TABLE.length;
  const [kind, name, bodyColor, accentColor, eyeColor, baseScale, accessory] =
    MONSTER_LEVEL_TABLE[idx];
  const transcend = safeLv > MONSTER_LEVEL_TABLE.length;
  const n = safeLv - 1;
  const growth = 1 + n * 0.24 + Math.pow(n, 1.55) * 0.085;
  const kindHpMult = kind === 'boar' ? 1.35 : kind === 'skeleton' ? 1.22 : kind === 'rabbit' ? 0.94 : 0.88;
  const kindDmgMult = kind === 'boar' ? 1.18 : kind === 'skeleton' ? 1.12 : kind === 'rabbit' ? 0.96 : 0.85;
  return {
    level: safeLv,
    kind,
    name: transcend ? `초월 ${name}` : name,
    bodyColor,
    accentColor: transcend ? '#FFE066' : accentColor,
    eyeColor,
    visualScale: transcend ? baseScale + 0.14 : baseScale,
    accessory: transcend ? 'flames' : accessory,
    hp: Math.round(44 * growth * kindHpMult),
    damage: Math.round((6.5 + n * 1.15 + Math.pow(n, 1.25) * 0.25) * kindDmgMult),
    speed: Math.min(168, Math.round(BASE_SPEED_BY_KIND[kind] + Math.min(34, n * 0.8))),
    exp: Math.round(18 + n * 9 + Math.pow(n, 1.48) * 2.4),
    gold: Math.round(7 + n * 3.4 + Math.pow(n, 1.22) * 0.8),
  };
}

export function getBaseRadiusForKind(kind: Exclude<EnemyKind, 'bone_dragon'>): number {
  return BASE_RADIUS_BY_KIND[kind];
}

export interface HiddenSealDef {
  id: number;
  x: number;
  y: number;
  name: string;
}

// 3 silent monoliths hidden deep in the high-tier hunting grounds (no map markers or hints)
export const HIDDEN_SEALS: HiddenSealDef[] = [
  { id: 0, x: 4020, y: 420, name: '서리 인장석' },
  { id: 1, x: 2620, y: 6160, name: '뿌리 인장석' },
  { id: 2, x: 8280, y: 1180, name: '잿빛 인장석' },
];

// Enterable village buildings (centered around VILLAGE_CENTER 1800, 3300)
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  inn: {
    id: 'inn',
    name: '여관',
    minLevel: 1,
    x: 1520,
    y: 3020,
    w: 150,
    h: 102,
    doorX: 1595,
    doorY: 3134,
    roofColor: '#9C4B38',
    subtitle: '골드를 내고 푹 쉬어 체력과 마나를 회복하는 곳',
  },
  shop: {
    id: 'shop',
    name: '잡화점',
    minLevel: 1,
    x: 1725,
    y: 3000,
    w: 155,
    h: 102,
    doorX: 1802,
    doorY: 3114,
    roofColor: '#4F7A61',
    subtitle: '물약, 비약, 기본 스킬 두루마리를 판매하는 상점',
  },
  guild: {
    id: 'guild',
    name: '길드집',
    minLevel: 10,
    x: 1525,
    y: 3495,
    w: 165,
    h: 105,
    doorX: 1607,
    doorY: 3612,
    roofColor: '#465B75',
    subtitle: 'Lv.10 이상 모험가만 출입 가능한 모험가 길드',
  },
};

export const BUILDING_LIST: BuildingDef[] = [BUILDINGS.inn, BUILDINGS.shop, BUILDINGS.guild];

const JOB_NPC_IDS: Record<string, NpcId> = {
  warrior: 'job_warrior',
  mage: 'job_mage',
  archer: 'job_archer',
  rogue: 'job_rogue',
  cleric: 'job_cleric',
  paladin: 'job_paladin',
  assassin: 'job_assassin',
  warlock: 'job_warlock',
  hunter: 'job_hunter',
  monk: 'job_monk',
  bard: 'job_bard',
  druid: 'job_druid',
};

export const INITIAL_NPCS: NpcEntity[] = [
  {
    id: 'chief',
    name: '엉터리 촌장',
    title: '시작의 마을 안내원',
    x: 1750,
    y: 3215,
    radius: 24,
    color: '#7A5438',
    talkCooldown: 0,
    ambientTimer: 2,
    bobPhase: 0,
  },
  {
    id: 'altar',
    name: '수상한 제단',
    title: '오래된 돌 제단',
    x: ALTAR_POS.x,
    y: ALTAR_POS.y,
    radius: 30,
    color: '#8C6239',
    talkCooldown: 0,
    ambientTimer: 999,
    bobPhase: 0,
  },
  // Each of the 12 Job Master NPCs lives at the heart of their own themed sanctuary
  ...JOB_SANCTUARIES.map((s, idx): NpcEntity => ({
    id: JOB_NPC_IDS[s.jobId],
    name: `${JOBS[s.jobId].name} 교관`,
    title: `${s.name} · 전직 담당`,
    x: s.x,
    y: s.y,
    radius: 24,
    color: JOBS[s.jobId].accent,
    jobId: s.jobId,
    talkCooldown: 0,
    ambientTimer: 5 + idx * 1.1,
    bobPhase: idx * 0.55,
  })),
];

export const NPC_AMBIENT_LINES: Record<NpcId, string[]> = {
  chief: [
    '여관과 잡화점은 Lv.1부터 들러보슈!',
    '길드집은 Lv.10 넘어야 문 열어준답디다.',
    '각 직업 교관들은 저마다 어울리는 터전에 계시오.',
  ],
  altar: [],
  job_warrior: ['여긴 기사 훈련장이다. 칼질 수련부터!'],
  job_mage: ['비전 탑 터의 마력이 넘쳐나는군요.'],
  job_archer: ['바람이 잔잔하군. 활 쏘기 딱 좋은 숲이다.'],
  job_rogue: ['뒷골목에 발을 들였군. 잘 구를 줄 아나?'],
  job_cleric: ['성당 앞마당에서 마음을 가다듬으세요.'],
  job_paladin: ['빛의 성채가 그대의 방패를 시험할 것입니다.'],
  job_assassin: ['달빛 아래 대나무가 흔들릴 때… 일격.'],
  job_warlock: ['잿빛 공터의 불꽃은 쉽게 꺼지지 않는다.'],
  job_hunter: ['야생 멧돼지와 들토끼 발자국이 선명하군.'],
  job_monk: ['붉은 수련원에 온 걸 환영한다. 주먹을 쥐어라!'],
  job_bard: ['바람의 무대에서 한 곡 듣고 가실래요?'],
  job_druid: ['고대 거목들이 그대의 발걸음을 지켜봅니다.'],
};

export const WORLD_OBSTACLES: RectObstacle[] = [
  // Enterable Village Buildings
  {
    x: BUILDINGS.inn.x,
    y: BUILDINGS.inn.y,
    w: BUILDINGS.inn.w,
    h: BUILDINGS.inn.h,
    kind: 'house',
    label: BUILDINGS.inn.name,
    roofColor: BUILDINGS.inn.roofColor,
    buildingId: 'inn',
  },
  {
    x: BUILDINGS.shop.x,
    y: BUILDINGS.shop.y,
    w: BUILDINGS.shop.w,
    h: BUILDINGS.shop.h,
    kind: 'house',
    label: BUILDINGS.shop.name,
    roofColor: BUILDINGS.shop.roofColor,
    buildingId: 'shop',
  },
  {
    x: BUILDINGS.guild.x,
    y: BUILDINGS.guild.y,
    w: BUILDINGS.guild.w,
    h: BUILDINGS.guild.h,
    kind: 'house',
    label: `${BUILDINGS.guild.name} (Lv.10)`,
    roofColor: BUILDINGS.guild.roofColor,
    buildingId: 'guild',
  },
  // Village well
  { x: 1630, y: 3270, w: 54, h: 48, kind: 'well' },

  // Sanctuary-specific architectural framing aligned to expanded sanctuaries
  // Warrior training yard walls (3420, 3050)
  { x: 3180, y: 2850, w: 72, h: 32, kind: 'fence' },
  { x: 3590, y: 2850, w: 72, h: 32, kind: 'fence' },
  { x: 3610, y: 3210, w: 68, h: 46, kind: 'rock' },
  // Paladin sunlit bastion pillars (3520, 1650)
  { x: 3320, y: 1450, w: 54, h: 78, kind: 'ruin', color: '#E8E2D1' },
  { x: 3680, y: 1450, w: 54, h: 78, kind: 'ruin', color: '#E8E2D1' },
  { x: 3320, y: 1770, w: 54, h: 78, kind: 'ruin', color: '#E8E2D1' },
  { x: 3680, y: 1770, w: 54, h: 78, kind: 'ruin', color: '#E8E2D1' },
  // Monk red dojo pillars (3420, 4520)
  { x: 3220, y: 4320, w: 46, h: 78, kind: 'ruin', color: '#B04A2E' },
  { x: 3580, y: 4320, w: 46, h: 78, kind: 'ruin', color: '#B04A2E' },
  // Cleric chapel arches & fountain (1780, 1480)
  { x: 1620, y: 1260, w: 54, h: 80, kind: 'ruin', color: '#F0ECE0' },
  { x: 1890, y: 1260, w: 54, h: 80, kind: 'ruin', color: '#F0ECE0' },
  { x: 1752, y: 1340, w: 56, h: 48, kind: 'well' },
  // Mage arcane spire pillars (5120, 1420)
  { x: 4900, y: 1220, w: 50, h: 82, kind: 'ruin', color: '#536285' },
  { x: 5300, y: 1220, w: 50, h: 82, kind: 'ruin', color: '#536285' },
  { x: 4900, y: 1570, w: 50, h: 82, kind: 'ruin', color: '#536285' },
  { x: 5300, y: 1570, w: 50, h: 82, kind: 'ruin', color: '#536285' },
  // Archer glade trees (5120, 4340)
  { x: 4860, y: 4140, w: 72, h: 72, kind: 'tree' },
  { x: 5310, y: 4140, w: 72, h: 72, kind: 'tree' },
  { x: 5310, y: 4500, w: 72, h: 72, kind: 'tree' },
  // Hunter camp rocks & pines (5160, 5760)
  { x: 4940, y: 5570, w: 74, h: 74, kind: 'tree' },
  { x: 5330, y: 5580, w: 74, h: 74, kind: 'tree' },
  { x: 4970, y: 5900, w: 68, h: 52, kind: 'rock' },
  // Druid ancient grove ring of giant trees (820, 5680)
  { x: 580, y: 5440, w: 80, h: 80, kind: 'tree' },
  { x: 1000, y: 5440, w: 80, h: 80, kind: 'tree' },
  { x: 580, y: 5850, w: 80, h: 80, kind: 'tree' },
  { x: 1000, y: 5850, w: 80, h: 80, kind: 'tree' },
  // Rogue alley ruins (700, 2560)
  { x: 500, y: 2360, w: 120, h: 72, kind: 'ruin', color: '#5E6063' },
  { x: 780, y: 2370, w: 62, h: 76, kind: 'ruin', color: '#5E6063' },
  { x: 490, y: 2700, w: 68, h: 48, kind: 'rock' },
  // Assassin moonlit bamboo stones (6620, 960)
  { x: 6400, y: 760, w: 50, h: 84, kind: 'ruin', color: '#3F4A47' },
  { x: 6810, y: 760, w: 50, h: 84, kind: 'ruin', color: '#3F4A47' },
  { x: 6400, y: 1100, w: 50, h: 84, kind: 'ruin', color: '#3F4A47' },
  { x: 6810, y: 1100, w: 50, h: 84, kind: 'ruin', color: '#3F4A47' },
  // Warlock cursed ash pillars (6620, 5120)
  { x: 6400, y: 4900, w: 56, h: 86, kind: 'ruin', color: '#4A394D' },
  { x: 6790, y: 4900, w: 56, h: 86, kind: 'ruin', color: '#4A394D' },
  { x: 6400, y: 5300, w: 56, h: 86, kind: 'ruin', color: '#4A394D' },
  { x: 6790, y: 5300, w: 56, h: 86, kind: 'ruin', color: '#4A394D' },

  // Deep hidden canyon labyrinth (far southeast, completely walled off except north sealed gate corridor)
  // North wall (gap strictly at x: 8230..8410 for BOSS_GATE_RECT)
  { x: 7800, y: 5250, w: 120, h: 78, kind: 'rock' },
  { x: 7910, y: 5250, w: 110, h: 78, kind: 'ruin', color: '#4B4B4D' },
  { x: 8010, y: 5250, w: 110, h: 78, kind: 'rock' },
  { x: 8110, y: 5250, w: 120, h: 78, kind: 'ruin', color: '#4B4B4D' },
  { x: 8410, y: 5250, w: 110, h: 78, kind: 'ruin', color: '#4B4B4D' },
  { x: 8510, y: 5250, w: 120, h: 78, kind: 'rock' },
  { x: 8620, y: 5250, w: 180, h: 78, kind: 'rock' },
  // West wall
  { x: 7800, y: 5320, w: 80, h: 200, kind: 'rock' },
  { x: 7800, y: 5510, w: 80, h: 200, kind: 'ruin', color: '#4B4B4D' },
  { x: 7800, y: 5700, w: 80, h: 200, kind: 'rock' },
  { x: 7800, y: 5890, w: 80, h: 200, kind: 'ruin', color: '#4B4B4D' },
  { x: 7800, y: 6080, w: 80, h: 260, kind: 'rock' },
  // East wall
  { x: 8740, y: 5320, w: 80, h: 200, kind: 'rock' },
  { x: 8740, y: 5510, w: 80, h: 200, kind: 'ruin', color: '#4B4B4D' },
  { x: 8740, y: 5700, w: 80, h: 200, kind: 'rock' },
  { x: 8740, y: 5890, w: 80, h: 200, kind: 'ruin', color: '#4B4B4D' },
  { x: 8740, y: 6080, w: 80, h: 260, kind: 'rock' },
  // South wall
  { x: 7860, y: 6260, w: 240, h: 80, kind: 'rock' },
  { x: 8090, y: 6260, w: 240, h: 80, kind: 'ruin', color: '#4B4B4D' },
  { x: 8320, y: 6260, w: 240, h: 80, kind: 'rock' },
  { x: 8550, y: 6260, w: 250, h: 80, kind: 'rock' },
  // Inner canyon chicane pillars (winding tight entry inside the gate)
  { x: 8220, y: 5400, w: 96, h: 48, kind: 'ruin', color: '#44464A' },
  { x: 8345, y: 5485, w: 120, h: 48, kind: 'ruin', color: '#44464A' },
  // Dense camouflaging forest screen outside the hidden canyon
  { x: 7750, y: 5110, w: 80, h: 80, kind: 'tree' },
  { x: 7870, y: 5120, w: 82, h: 82, kind: 'tree' },
  { x: 8000, y: 5105, w: 84, h: 84, kind: 'tree' },
  { x: 8115, y: 5125, w: 78, h: 78, kind: 'tree' },
  { x: 8435, y: 5115, w: 82, h: 82, kind: 'tree' },
  { x: 8555, y: 5110, w: 82, h: 82, kind: 'tree' },
  { x: 8675, y: 5120, w: 78, h: 78, kind: 'tree' },
  { x: 7685, y: 5280, w: 80, h: 80, kind: 'tree' },
  { x: 7680, y: 5480, w: 82, h: 82, kind: 'tree' },
  { x: 7685, y: 5690, w: 80, h: 80, kind: 'tree' },
  { x: 7685, y: 5900, w: 82, h: 82, kind: 'tree' },
  { x: 7685, y: 6110, w: 80, h: 80, kind: 'tree' },

  // Scenic wilderness trees & boulders framing the huge 9000×6600 continent
  { x: 420, y: 620, w: 78, h: 78, kind: 'tree' },
  { x: 980, y: 900, w: 76, h: 76, kind: 'tree' },
  { x: 2450, y: 740, w: 76, h: 76, kind: 'tree' },
  { x: 2420, y: 5220, w: 80, h: 80, kind: 'tree' },
  { x: 4220, y: 2480, w: 78, h: 78, kind: 'tree' },
  { x: 4180, y: 5220, w: 78, h: 78, kind: 'tree' },
  { x: 5820, y: 2120, w: 78, h: 78, kind: 'tree' },
  { x: 5920, y: 3560, w: 76, h: 76, kind: 'tree' },
  { x: 6780, y: 2680, w: 80, h: 80, kind: 'tree' },
  { x: 6960, y: 4680, w: 80, h: 80, kind: 'tree' },
  { x: 620, y: 4120, w: 76, h: 76, kind: 'tree' },
  { x: 1120, y: 1840, w: 74, h: 74, kind: 'tree' },
  { x: 8420, y: 3180, w: 80, h: 80, kind: 'rock' },
  { x: 8360, y: 1680, w: 80, h: 80, kind: 'rock' },
  { x: 2460, y: 4520, w: 72, h: 54, kind: 'rock' },
  { x: 4460, y: 3060, w: 76, h: 56, kind: 'rock' },
  { x: 6040, y: 2920, w: 76, h: 56, kind: 'rock' },
  { x: 6580, y: 3680, w: 78, h: 58, kind: 'rock' },
  { x: 7420, y: 1020, w: 78, h: 58, kind: 'rock' },
];

export function generateWorldProps(): WorldProp[] {
  const props: WorldProp[] = [
    // Village crossroads signs
    { x: 2200, y: 3360, kind: 'sign', text: '동쪽: 훈련장·초원 →' },
    { x: 1720, y: 2850, kind: 'sign', text: '북쪽: 성당·언덕·고원 ↑' },
    { x: 1720, y: 3740, kind: 'sign', text: '남쪽: 무대·늪지·숲 ↓' },
    { x: 1340, y: 3250, kind: 'sign', text: '← 서쪽: 뒷골목·고대 숲' },
    // Village lanterns
    { x: 1735, y: 3310, kind: 'lantern' },
    { x: 1865, y: 3310, kind: 'lantern' },
    { x: 2110, y: 3215, kind: 'lantern' },
    { x: 2000, y: 3215, kind: 'lantern' },
  ];

  // Hunting ground signposts showing name & recommended level cleanly on two lines
  for (const hg of HUNTING_GROUNDS) {
    props.push({
      x: hg.x,
      y: hg.y - hg.radius * 0.56,
      kind: 'sign',
      text: `${hg.name}\nLv.${hg.minLv} ~ ${hg.maxLv}`,
    });
  }

  // Add themed props around every single Job Sanctuary
  for (const s of JOB_SANCTUARIES) {
    props.push({ x: s.x, y: s.y - 125, kind: 'sign', text: s.name });
    props.push({ x: s.x - 140, y: s.y + 85, kind: 'lantern' });
    props.push({ x: s.x + 140, y: s.y + 85, kind: 'lantern' });
    if (s.theme === 'arena' || s.theme === 'archery') {
      props.push({ x: s.x - 115, y: s.y - 45, kind: 'scarecrow' });
      props.push({ x: s.x + 115, y: s.y - 45, kind: 'scarecrow' });
    }
    if (s.theme === 'bastion' || s.theme === 'dojo' || s.theme === 'cursed') {
      props.push({ x: s.x - 150, y: s.y - 70, kind: 'banner', color: s.accentColor });
      props.push({ x: s.x + 150, y: s.y - 70, kind: 'banner', color: s.accentColor });
    }
    if (s.theme === 'cursed') {
      props.push({ x: s.x - 95, y: s.y + 70, kind: 'bone_pile', scale: 1.2 });
      props.push({ x: s.x + 95, y: s.y + 60, kind: 'bone_pile', scale: 1.1 });
    }
    if (s.theme === 'grove' || s.theme === 'stage') {
      props.push({ x: s.x - 110, y: s.y - 35, kind: 'flower', color: '#F7D65A', scale: 1.3 });
      props.push({ x: s.x + 110, y: s.y - 35, kind: 'flower', color: '#F49D95', scale: 1.3 });
    }
  }

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Rich wilderness scatter across the massive 9000×6600 continent
  for (let i = 0; i < 820; i++) {
    const x = 140 + rand() * (WORLD_WIDTH - 280);
    const y = 140 + rand() * (WORLD_HEIGHT - 280);
    if (Math.hypot(x - BOSS_ARENA_CENTER.x, y - BOSS_ARENA_CENTER.y) < BOSS_ARENA_RADIUS + 160) {
      if (rand() < 0.45) {
        props.push({ x, y, kind: 'bone_pile', scale: 0.85 + rand() * 0.6 });
      }
      continue;
    }
    const r = rand();
    if (r < 0.62) {
      props.push({ x, y, kind: 'tuft', scale: 0.8 + rand() * 0.65 });
    } else if (r < 0.9) {
      const colors = ['#F7D65A', '#F49D95', '#FFFFFF', '#A9D6F5'];
      props.push({
        x,
        y,
        kind: 'flower',
        color: colors[Math.floor(rand() * colors.length)],
        scale: 0.85 + rand() * 0.45,
      });
    } else {
      props.push({ x, y, kind: 'stump', scale: 0.8 + rand() * 0.35 });
    }
  }

  return props;
}

export function getHuntingGroundAt(x: number, y: number): HuntingGroundDef | null {
  for (const hg of HUNTING_GROUNDS) {
    if (Math.hypot(x - hg.x, y - hg.y) < hg.radius) {
      return hg;
    }
  }
  return null;
}

export function getZoneName(x: number, y: number): string {
  if (Math.hypot(x - VILLAGE_CENTER.x, y - VILLAGE_CENTER.y) < VILLAGE_SAFE_RADIUS + 130) {
    return '시작의 마을';
  }
  if (Math.hypot(x - BOSS_ARENA_CENTER.x, y - BOSS_ARENA_CENTER.y) < BOSS_ARENA_RADIUS + 180) {
    return '깊은 돌골짜기';
  }
  for (const s of JOB_SANCTUARIES) {
    if (Math.hypot(x - s.x, y - s.y) < s.radius + 95) {
      return s.name;
    }
  }
  const hg = getHuntingGroundAt(x, y);
  if (hg) {
    return `${hg.name} (Lv.${hg.minLv}~${hg.maxLv})`;
  }
  if (x > 6400) return '동부 화산 황무지';
  if (y < 2000) return '북부 고원 지대';
  if (y > 4800) return '남부 깊은 숲';
  if (x < 1300) return '서부 외곽 지대';
  return '중앙 초원 들판';
}

// Progressively steeper RPG leveling curve
export function getExpNeeded(level: number): number {
  const n = Math.max(0, level - 1);
  return Math.round(45 + n * 42 + Math.pow(n, 2.05) * 18 + Math.pow(1.075, n) * 20);
}
