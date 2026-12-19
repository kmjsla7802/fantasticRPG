export type GamePhase =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'FUSION_MENU'
  | 'JOB_MENU'
  | 'INVENTORY_MENU'
  | 'BUILDING_MENU'
  | 'DIALOGUE'
  | 'VICTORY'
  | 'GAME_OVER';

export type BuildingId = 'inn' | 'shop' | 'guild';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  minLevel: number;
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
  roofColor: string;
  subtitle: string;
}

export type JobTier = 'novice' | 'normal' | 'hidden';

export type JobId =
  | 'novice'
  | 'warrior'
  | 'mage'
  | 'archer'
  | 'rogue'
  | 'cleric'
  | 'paladin'
  | 'assassin'
  | 'warlock'
  | 'hunter'
  | 'monk'
  | 'bard'
  | 'druid'
  | 'super_novice'
  | 'king_novice'
  | 'spellblade'
  | 'gukbap_alchemist'
  | 'calcium_breaker';

export type JobQuestMetric =
  | 'kills'
  | 'wildKills'
  | 'emberCast'
  | 'arrowCast'
  | 'guardCast'
  | 'slashCast'
  | 'fusionCast'
  | 'dash'
  | 'crits'
  | 'goldEarned'
  | 'npcTalks';

export interface JobQuestDef {
  title: string;
  metric: JobQuestMetric;
  target: number;
}

export interface ActiveJobQuest {
  jobId: JobId;
  title: string;
  metric: JobQuestMetric;
  startValue: number;
  progress: number;
  target: number;
}

export interface JobDef {
  id: JobId;
  name: string;
  tier: JobTier;
  role: string;
  desc: string;
  accent: string;
  startingSkill: BaseSkillId;
  startingSecondary?: BaseSkillId;
  quest?: JobQuestDef;
  hpMult: number;
  mpMult: number;
  atkMult: number;
  speedMult: number;
  critBonus: number;
  mpRegenMult: number;
  fusionDmgMult: number;
  cooldownMult: number;
}

export type BaseSkillId = 'slash' | 'ember' | 'arrow' | 'guard';

export type FusionKey =
  | 'slash+slash'
  | 'ember+slash'
  | 'arrow+slash'
  | 'guard+slash'
  | 'ember+ember'
  | 'arrow+ember'
  | 'ember+guard'
  | 'arrow+arrow'
  | 'arrow+guard'
  | 'guard+guard';

export interface BaseSkillDef {
  id: BaseSkillId;
  name: string;
  shortDesc: string;
  color: string;
  accent: string;
  mpCost: number;
  cooldown: number;
  damage: number;
  icon: 'sword' | 'flame' | 'bow' | 'shield';
}

export interface FusedSkillDef {
  key: FusionKey;
  ingredients: [BaseSkillId, BaseSkillId];
  name: string;
  subtitle: string;
  desc: string;
  color: string;
  accent: string;
  mpCost: number;
  cooldown: number;
  damageMult: number;
  kind:
    | 'giant_spin'
    | 'fire_wave'
    | 'sword_beam'
    | 'iron_counter'
    | 'boiling_pot'
    | 'firework_volley'
    | 'warm_orbit'
    | 'arrow_storm'
    | 'safe_shot'
    | 'king_heal';
}

export type EnemyKind = 'slime' | 'rabbit' | 'boar' | 'skeleton' | 'bone_dragon';

export interface Vec2 {
  x: number;
  y: number;
}

export interface RectObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'house' | 'rock' | 'ruin' | 'tree' | 'fence' | 'well';
  label?: string;
  roofColor?: string;
  color?: string;
  buildingId?: BuildingId;
}

export interface JobSanctuaryDef {
  jobId: JobId;
  name: string;
  locationHint: string;
  x: number;
  y: number;
  radius: number;
  groundColor: string;
  rimColor: string;
  accentColor: string;
  theme:
    | 'arena'
    | 'bastion'
    | 'dojo'
    | 'chapel'
    | 'stage'
    | 'arcane'
    | 'archery'
    | 'camp'
    | 'grove'
    | 'alley'
    | 'bamboo'
    | 'cursed';
}

export interface WorldProp {
  x: number;
  y: number;
  kind: 'flower' | 'tuft' | 'sign' | 'lantern' | 'stump' | 'bone_pile' | 'scarecrow' | 'banner';
  color?: string;
  text?: string;
  scale?: number;
}

export type MonsterAccessory =
  | 'none'
  | 'sprout'
  | 'bandana'
  | 'crown'
  | 'horns'
  | 'helmet'
  | 'halo'
  | 'flames'
  | 'spikes'
  | 'cape';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  name: string;
  level: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  expReward: number;
  goldReward: number;
  facing: number;
  state: 'idle' | 'chase' | 'windup' | 'attack' | 'recover';
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  burnTimer: number;
  burnTick: number;
  stunTimer: number;
  squash: number;
  wobblePhase: number;
  homeX: number;
  homeY: number;
  telegraphAngle: number;
  telegraphRadius: number;
  telegraphType: 'circle' | 'line' | 'cone' | 'ring' | 'none';
  bossPatternIndex: number;
  dropSkill?: BaseSkillId;
  bodyColor?: string;
  accentColor?: string;
  eyeColor?: string;
  visualScale?: number;
  accessory?: MonsterAccessory;
  spawnSlotId?: number;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  accent: string;
  kind: 'ember' | 'arrow' | 'sword_beam' | 'firework' | 'bone' | 'breath' | 'fire_wave';
  pierce: number;
  hitIds: Set<number>;
  burn?: boolean;
  explodeRadius?: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  arc: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  accent: string;
  spin?: boolean;
}

export interface GroundBurst {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  accent: string;
  ringOnly?: boolean;
}

export interface OrbitShield {
  life: number;
  maxLife: number;
  radius: number;
  angle: number;
  damage: number;
  hitTimers: Map<number, number>;
  fiery: boolean;
}

export interface Pickup {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'exp' | 'gold' | 'potion' | 'scroll' | 'item';
  value: number;
  skillId?: BaseSkillId;
  itemId?: string;
  itemName?: string;
  itemColor?: string;
  itemRarity?: string;
  life: number;
  bobPhase: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  stroke?: boolean;
}

export interface SpeechBubble {
  entityId: string;
  text: string;
  life: number;
  maxLife: number;
}

export type NpcId =
  | 'chief'
  | 'altar'
  | 'job_warrior'
  | 'job_mage'
  | 'job_archer'
  | 'job_rogue'
  | 'job_cleric'
  | 'job_paladin'
  | 'job_assassin'
  | 'job_warlock'
  | 'job_hunter'
  | 'job_monk'
  | 'job_bard'
  | 'job_druid';

export interface NpcEntity {
  id: NpcId;
  name: string;
  title: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  jobId?: JobId;
  talkCooldown: number;
  ambientTimer: number;
  bobPhase: number;
}

export interface DialogueAction {
  id: string;
  label: string;
  kind:
    | 'open_fusion'
    | 'open_jobs'
    | 'accept_job_quest'
    | 'select_job'
    | 'abandon_job'
    | 'abandon_job_quest'
    | 'close';
  jobId?: JobId;
}

export interface ActiveDialogue {
  npcId: NpcId;
  speakerName: string;
  speakerTitle: string;
  text: string;
  portrait: 'chief' | 'altar' | 'job_master' | 'hero' | 'boss';
  portraitColor?: string;
  portraitJobId?: JobId;
  actions: DialogueAction[];
}

export interface QuestState {
  id: 'slimes' | 'scrolls' | 'boss' | 'endless';
  title: string;
  progress: number;
  target: number;
  rewardText: string;
}

export interface SaveRecord {
  bestLevel: number;
  bestKills: number;
  bestTimeSec: number | null;
  discoveredFusions: FusionKey[];
  unlockedJobs: JobId[];
  experiencedJobs: JobId[];
  selectedJobId: JobId;
  muted: boolean;
  nickname: string;
  nicknameLocked: boolean;
  mispronounceEnabled: boolean;
  bossDefeatedCount: number;
  abandonedJobCount: number;
  inventory?: Array<{ itemId: string; count: number }>;
  equippedWeaponId?: string | null;
  equippedArmorId?: string | null;
}

export interface HudSnapshot {
  phase: GamePhase;
  nickname: string;
  nicknameLocked: boolean;
  calledName: string;
  mispronounceEnabled: boolean;
  jobId: JobId;
  jobTitle: string;
  jobTier: JobTier;
  jobAccent: string;
  unlockedJobs: JobId[];
  experiencedJobs: JobId[];
  activeJobQuest: ActiveJobQuest | null;
  level: number;
  maxLevel: number;
  exp: number;
  expToNext: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  gold: number;
  kills: number;
  elapsedSec: number;
  zoneName: string;
  unlockedSkills: BaseSkillId[];
  primarySkill: BaseSkillId;
  fusionSlotA: BaseSkillId;
  fusionSlotB: BaseSkillId;
  fusedSkillKey: FusionKey;
  discoveredFusions: FusionKey[];
  canFuse: boolean;
  primaryCooldownPct: number;
  fusionCooldownPct: number;
  dashCooldownPct: number;
  buffActiveLabel: string | null;
  activeBuilding: BuildingId | null;
  bossDiscovered: boolean;
  guildBountyActive: boolean;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    active: boolean;
  } | null;
  quest: QuestState;
  dialogue: ActiveDialogue | null;
  nearbyPrompt: string | null;
  toast: { id: number; text: string; tone: 'system' | 'level' | 'loot' | 'warn' } | null;
  muted: boolean;
  endlessMode: boolean;
  bestLevel: number;
  bestKills: number;
  bossDefeatedCount: number;
  inventory: Array<{ itemId: string; count: number }>;
  equippedWeaponId: string | null;
  equippedArmorId: string | null;
  bonusAtk: number;
  bonusDef: number;
  bonusMaxHp: number;
}
