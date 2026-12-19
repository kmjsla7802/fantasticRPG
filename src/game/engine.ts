import { soundEngine } from './audio';
import { renderGameWorld } from './renderer';
import {
  ActiveDialogue,
  ActiveJobQuest,
  BaseSkillId,
  BuildingId,
  DialogueAction,
  Enemy,
  EnemyKind,
  FloatingText,
  FusionKey,
  GamePhase,
  GroundBurst,
  HudSnapshot,
  JobId,
  JobQuestMetric,
  NpcEntity,
  NpcId,
  OrbitShield,
  Particle,
  Pickup,
  Projectile,
  QuestState,
  SaveRecord,
  SlashEffect,
  SpeechBubble,
  WorldProp,
} from './types';
import {
  ITEMS,
  getItemDef,
  rollMonsterDrop,
} from './items';
import {
  BASE_SKILLS,
  BOSS_ARENA_CENTER,
  BOSS_ARENA_RADIUS,
  BOSS_GATE_RECT,
  BOSS_GATE_REQUIRED_LEVEL,
  BUILDING_LIST,
  BUILDINGS,
  FUSED_SKILLS,
  HIDDEN_SEALS,
  HUNTING_GROUNDS,
  INITIAL_NPCS,
  JOBS,
  MAX_LEVEL,
  NORMAL_JOB_IDS,
  NPC_AMBIENT_LINES,
  VILLAGE_CENTER,
  VILLAGE_SAFE_RADIUS,
  WORLD_HEIGHT,
  WORLD_OBSTACLES,
  WORLD_WIDTH,
  generateWorldProps,
  getBaseRadiusForKind,
  getExpNeeded,
  getFusionKey,
  getHuntingGroundAt,
  getJobTitleByLevel,
  getMispronouncedName,
  getMonsterProfileForLevel,
  getZoneName,
  hasHardBatchim,
} from './worldData';

interface MonsterSpawnSlot {
  id: number;
  hgId: string;
  x: number;
  y: number;
  level: number;
  respawnSec: number;
  respawnTimer: number;
  alive: boolean;
}

const SAVE_KEY = 'hwanjang_rpg_save_v1';
const PARTICLE_POOL_SIZE = 220;

export class HwanjangGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTs = 0;
  private simTime = 0;
  private snapshotAccum = 0;
  private nextId = 1;
  private toastId = 1;

  private phase: GamePhase = 'TITLE';
  private nickname = '하늘기사';
  private nicknameLocked = false;
  private calledName = '하늘기사';
  private mispronounceEnabled = false;
  private jobId: JobId = 'novice';
  private unlockedJobs: Set<JobId> = new Set();
  private experiencedJobs: Set<JobId> = new Set();
  private activeJobQuest: ActiveJobQuest | null = null;
  private abandonedJobCount = 0;
  private expRate = 1;
  private goldRate = 1;
  private boilingPotCasts = 0;
  private spellbladeFusionCasts = 0;
  private potionsBought = 0;
  private activeBuilding: BuildingId | null = null;
  private nearbyBuildingId: BuildingId | null = null;
  private bossDiscovered = false;
  private bossGateOpen = false;
  private activatedSeals: Set<number> = new Set();
  private guildBountyActive = false;
  private questCounters: Record<JobQuestMetric, number> = {
    kills: 0,
    wildKills: 0,
    emberCast: 0,
    arrowCast: 0,
    guardCast: 0,
    slashCast: 0,
    fusionCast: 0,
    dash: 0,
    crits: 0,
    goldEarned: 0,
    npcTalks: 0,
  };
  private endlessMode = false;
  private inventory: Map<string, number> = new Map();
  private equippedWeaponId: string | null = null;
  private equippedArmorId: string | null = null;

  // Player state
  private player = {
    x: VILLAGE_CENTER.x - 10,
    y: VILLAGE_CENTER.y + 42,
    vx: 0,
    vy: 0,
    radius: 17,
    facing: 0,
    walkPhase: 0,
    hp: 120,
    maxHp: 120,
    mp: 80,
    maxMp: 80,
    level: 1,
    exp: 0,
    gold: 0,
    kills: 0,
    hitFlash: 0,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    primaryCooldown: 0,
    fusionCooldown: 0,
    squash: 0,
    restBuffTimer: 0,
    elixirBuffTimer: 0,
    swordSwingTimer: 0,
    swordSwingAngle: 0,
  };

  private unlockedSkills: BaseSkillId[] = ['slash', 'ember'];
  private primarySkill: BaseSkillId = 'slash';
  private fusionSlotA: BaseSkillId = 'slash';
  private fusionSlotB: BaseSkillId = 'ember';
  private discoveredFusions: Set<FusionKey> = new Set(['ember+slash']);

  // Entities
  private npcs: NpcEntity[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private slashes: SlashEffect[] = [];
  private bursts: GroundBurst[] = [];
  private orbitShield: OrbitShield | null = null;
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private speechBubbles: SpeechBubble[] = [];
  private props: WorldProp[] = [];

  // Camera & Juice
  private camX = VILLAGE_CENTER.x;
  private camY = VILLAGE_CENTER.y;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private elapsedSec = 0;
  private respawnTimer = 0;
  private spawnSlots: MonsterSpawnSlot[] = [];
  private bossSpawned = false;
  private bossDefeated = false;

  // Input (continuous vs edge-triggered + buffer)
  private heldKeys = new Set<string>();
  private mouseDownLeft = false;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private hasMouseMoved = false;
  private bufferedPrimary = 0;
  private bufferedFusion = 0;
  private bufferedDash = 0;

  // Dialogue & toast
  private activeDialogue: ActiveDialogue | null = null;
  private nearbyNpcId: NpcId | null = null;
  private toast: HudSnapshot['toast'] = null;
  private toastTimer = 0;

  // Save data
  private saveData: SaveRecord = {
    bestLevel: 1,
    bestKills: 0,
    bestTimeSec: null,
    discoveredFusions: ['ember+slash'],
    unlockedJobs: [],
    experiencedJobs: [],
    selectedJobId: 'novice',
    muted: false,
    nickname: '하늘기사',
    nicknameLocked: false,
    mispronounceEnabled: false,
    bossDefeatedCount: 0,
    abandonedJobCount: 0,
  };

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D context unavailable');
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    // Pre-allocate particle pool
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        life: 0,
        maxLife: 1,
        color: '#FFFFFF',
        gravity: 0,
      });
    }

    this.loadSave();
    this.nickname = this.saveData.nickname || '하늘기사';
    this.nicknameLocked = Boolean(this.saveData.nicknameLocked);
    this.mispronounceEnabled = hasHardBatchim(this.nickname);
    this.jobId = 'novice';
    this.calledName = getMispronouncedName(this.nickname, this.mispronounceEnabled);
    soundEngine.setMuted(this.saveData.muted);
    this.props = generateWorldProps();
    this.resetWorldEntities();

    this.bindEvents();
    this.handleResize();
    this.emitSnapshot();
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveRecord>;
        const loadedNickname = parsed.nickname || '하늘기사';
        const loadedExpJobs: JobId[] = Array.isArray(parsed.experiencedJobs)
          ? parsed.experiencedJobs.filter((id): id is JobId => id in JOBS && id !== 'novice')
          : [];
        const hasAllNormalJobs = NORMAL_JOB_IDS.every((id) => loadedExpJobs.includes(id));
        const loadedJobs: JobId[] = Array.isArray(parsed.unlockedJobs)
          ? parsed.unlockedJobs.filter(
              (id): id is JobId =>
                id in JOBS &&
                id !== 'novice' &&
                (id !== 'super_novice' || hasAllNormalJobs),
            )
          : [];
        this.saveData = {
          bestLevel: parsed.bestLevel ?? 1,
          bestKills: parsed.bestKills ?? 0,
          bestTimeSec: parsed.bestTimeSec ?? null,
          discoveredFusions: Array.isArray(parsed.discoveredFusions)
            ? parsed.discoveredFusions
            : ['ember+slash'],
          unlockedJobs: loadedJobs,
          experiencedJobs: loadedExpJobs,
          selectedJobId: 'novice',
          muted: Boolean(parsed.muted),
          nickname: loadedNickname,
          nicknameLocked: Boolean(parsed.nicknameLocked),
          mispronounceEnabled: hasHardBatchim(loadedNickname),
          bossDefeatedCount: parsed.bossDefeatedCount ?? 0,
          abandonedJobCount: parsed.abandonedJobCount ?? 0,
          inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
          equippedWeaponId: parsed.equippedWeaponId ?? null,
          equippedArmorId: parsed.equippedArmorId ?? null,
        };
        this.abandonedJobCount = this.saveData.abandonedJobCount;
        if (Array.isArray(parsed.inventory)) {
          this.inventory.clear();
          for (const it of parsed.inventory) {
            if (it.itemId in ITEMS && it.count > 0) {
              this.inventory.set(it.itemId, it.count);
            }
          }
        }
        if (parsed.equippedWeaponId && parsed.equippedWeaponId in ITEMS) {
          this.equippedWeaponId = parsed.equippedWeaponId;
        }
        if (parsed.equippedArmorId && parsed.equippedArmorId in ITEMS) {
          this.equippedArmorId = parsed.equippedArmorId;
        }
        for (const fk of this.saveData.discoveredFusions) {
          this.discoveredFusions.add(fk);
        }
        for (const jid of loadedJobs) {
          this.unlockedJobs.add(jid);
        }
        for (const jid of loadedExpJobs) {
          this.experiencedJobs.add(jid);
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  private persistSave() {
    this.saveData.bestLevel = Math.max(this.saveData.bestLevel, this.player.level);
    this.saveData.bestKills = Math.max(this.saveData.bestKills, this.player.kills);
    this.saveData.discoveredFusions = Array.from(this.discoveredFusions);
    this.saveData.unlockedJobs = Array.from(this.unlockedJobs);
    this.saveData.experiencedJobs = Array.from(this.experiencedJobs);
    this.saveData.selectedJobId = this.jobId;
    this.saveData.nickname = this.nickname;
    this.saveData.nicknameLocked = this.nicknameLocked;
    this.saveData.mispronounceEnabled = this.mispronounceEnabled;
    this.saveData.muted = soundEngine.isMuted();
    this.saveData.abandonedJobCount = this.abandonedJobCount;
    this.saveData.inventory = Array.from(this.inventory.entries()).map(([itemId, count]) => ({
      itemId,
      count,
    }));
    this.saveData.equippedWeaponId = this.equippedWeaponId;
    this.saveData.equippedArmorId = this.equippedArmorId;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
    } catch {
      // Storage full or blocked
    }
  }

  start() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    soundEngine.stopBgm();
    this.unbindEvents();
  }

  // --- Public UI Controls ---

  setNickname(name: string) {
    if (this.nicknameLocked) return;
    const trimmed = name.slice(0, 12);
    this.nickname = trimmed;
    this.mispronounceEnabled = hasHardBatchim(trimmed);
    this.calledName = getMispronouncedName(this.nickname, this.mispronounceEnabled);
    this.persistSave();
    this.emitSnapshot();
  }

  syncAccountNickname(nickname: string | null, locked: boolean) {
    if (locked && nickname) {
      const clean = nickname.slice(0, 12);
      this.nickname = clean;
      this.nicknameLocked = true;
      this.mispronounceEnabled = hasHardBatchim(clean);
      this.calledName = getMispronouncedName(clean, this.mispronounceEnabled);
    } else {
      this.nickname = (nickname ?? '').slice(0, 12);
      this.nicknameLocked = false;
      this.mispronounceEnabled = hasHardBatchim(this.nickname);
      this.calledName = getMispronouncedName(this.nickname, this.mispronounceEnabled);
    }
    this.persistSave();
    this.emitSnapshot();
  }

  setServerRates(expRate: number, goldRate: number) {
    this.expRate = Math.min(10, Math.max(0.5, expRate || 1));
    this.goldRate = Math.min(10, Math.max(0.5, goldRate || 1));
  }

  adminHealFull() {
    this.player.hp = this.player.maxHp;
    this.player.mp = this.player.maxMp;
    this.addFloatingText(this.player.x, this.player.y - 36, '관리자 회복', '#6EE798', 18);
    this.showToast('[관리자] HP와 MP를 전체 회복했습니다.', 'system');
    this.emitSnapshot();
  }

  adminGrantGold(amount: number) {
    this.player.gold += amount;
    this.addFloatingText(this.player.x, this.player.y - 36, `+${amount}G`, '#FFE066', 18);
    this.showToast(`[관리자] ${amount}G를 지급했습니다.`, 'loot');
    this.emitSnapshot();
  }

  adminGrantExp(amount: number) {
    this.gainExp(amount);
    this.showToast(`[관리자] 경험치 ${amount}을 지급했습니다.`, 'level');
    this.emitSnapshot();
  }

  adminTeleport(target: 'village' | 'east_ruins') {
    if (target === 'village') {
      this.player.x = VILLAGE_CENTER.x;
      this.player.y = VILLAGE_CENTER.y + 80;
      this.showToast('[관리자] 시작의 마을로 이동했습니다.', 'system');
    } else {
      this.player.x = BOSS_ARENA_CENTER.x - 10;
      this.player.y = BOSS_GATE_RECT.y - 80;
      this.showToast('[관리자] 깊은 돌골짜기 입구(석문 앞)로 이동했습니다.', 'system');
    }
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.emitSnapshot();
  }

  adminOpenBossGate() {
    this.activatedSeals = new Set([0, 1, 2]);
    this.bossGateOpen = true;
    this.shakeMag = 10;
    this.burstAt(
      BOSS_GATE_RECT.x + BOSS_GATE_RECT.w / 2,
      BOSS_GATE_RECT.y + BOSS_GATE_RECT.h / 2,
      120,
      '#72D9F0',
      '#FFFFFF',
      true
    );
    this.showToast('[관리자] 봉인된 석문을 개방했습니다.', 'level');
    this.emitSnapshot();
  }

  acceptJobQuest(id: JobId) {
    if (this.player.level < 5) {
      this.showToast('직업 퀘스트는 Lv.5부터 받을 수 있습니다.', 'warn');
      this.emitSnapshot();
      return;
    }
    const job = JOBS[id];
    if (!job || job.tier !== 'normal' || !job.quest) return;
    if (this.unlockedJobs.has(id)) {
      this.selectJob(id);
      return;
    }
    this.activeJobQuest = {
      jobId: id,
      title: job.quest.title,
      metric: job.quest.metric,
      startValue: this.questCounters[job.quest.metric],
      progress: 0,
      target: job.quest.target,
    };
    soundEngine.npcTalk();
    this.showToast(`[전직 퀘스트] ${job.name}: ${job.quest.title}`, 'system');
    this.emitSnapshot();
  }

  abandonJobQuest() {
    if (!this.activeJobQuest) return;
    this.activeJobQuest = null;
    soundEngine.npcTalk();
    this.showToast('진행 중인 전직 퀘스트를 포기했습니다.', 'system');
    this.emitSnapshot();
  }

  abandonJob() {
    if (this.jobId === 'novice') return;
    const prevHpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    const prevMpRatio = this.player.maxMp > 0 ? this.player.mp / this.player.maxMp : 1;
    this.jobId = 'novice';
    this.abandonedJobCount += 1;
    this.recalcDerivedMaxStats();
    this.player.hp = Math.max(1, Math.round(this.player.maxHp * prevHpRatio));
    this.player.mp = Math.round(this.player.maxMp * prevMpRatio);
    soundEngine.npcTalk();
    this.showToast('직업을 포기하고 초보자로 돌아갔습니다.', 'system');
    this.checkSecretJobs();
    this.persistSave();
    this.emitSnapshot();
  }

  selectJob(id: JobId) {
    if (this.player.level < 5) {
      this.showToast('Lv.5가 되어야 직업을 선택할 수 있습니다.', 'warn');
      this.emitSnapshot();
      return;
    }
    const job = JOBS[id];
    if (!job || id === 'novice') return;
    if (!this.unlockedJobs.has(id)) {
      if (job.tier === 'normal') {
        this.acceptJobQuest(id);
      }
      return;
    }
    const prevHpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    const prevMpRatio = this.player.maxMp > 0 ? this.player.mp / this.player.maxMp : 1;
    this.jobId = id;
    this.experiencedJobs.add(id);
    this.recalcDerivedMaxStats();
    this.player.hp = Math.max(1, Math.round(this.player.maxHp * prevHpRatio));
    this.player.mp = Math.round(this.player.maxMp * prevMpRatio);
    if (!this.unlockedSkills.includes(job.startingSkill)) {
      this.unlockedSkills.push(job.startingSkill);
    }
    if (job.startingSecondary && !this.unlockedSkills.includes(job.startingSecondary)) {
      this.unlockedSkills.push(job.startingSecondary);
    }
    this.primarySkill = job.startingSkill;
    if (this.phase === 'PLAYING' || this.phase === 'JOB_MENU') {
      soundEngine.levelUp();
      this.burstAt(this.player.x, this.player.y, 88, job.accent, '#FFF3B0', true);
      this.showToast(
        `${job.tier === 'hidden' ? '[히든] ' : ''}${job.name} 전직 완료!`,
        'level'
      );
    }
    this.checkSuperNoviceUnlock();
    this.persistSave();
    this.emitSnapshot();
  }

  openJobMenu() {
    if (
      this.phase === 'PLAYING' ||
      this.phase === 'DIALOGUE' ||
      this.phase === 'FUSION_MENU' ||
      this.phase === 'BUILDING_MENU'
    ) {
      this.activeDialogue = null;
      this.activeBuilding = null;
      this.phase = 'JOB_MENU';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.emitSnapshot();
    } else if (this.phase === 'JOB_MENU') {
      this.phase = 'PLAYING';
      this.emitSnapshot();
    }
  }

  private bumpMetric(metric: JobQuestMetric, delta = 1) {
    this.questCounters[metric] += delta;
    if (!this.activeJobQuest || this.activeJobQuest.metric !== metric) return;
    const progress = this.questCounters[metric] - this.activeJobQuest.startValue;
    this.activeJobQuest.progress = Math.min(this.activeJobQuest.target, progress);
    if (progress >= this.activeJobQuest.target) {
      const doneJobId = this.activeJobQuest.jobId;
      const doneJob = JOBS[doneJobId];
      this.unlockedJobs.add(doneJobId);
      this.activeJobQuest = null;
      soundEngine.pickup(true);
      this.showToast(`전직 퀘스트 완료! 이제 [${doneJob.name}] 전직이 가능합니다!`, 'level');
      this.persistSave();
      this.emitSnapshot();
    }
  }

  private recalcDerivedMaxStats() {
    const job = JOBS[this.jobId];
    const armor = this.equippedArmorId ? getItemDef(this.equippedArmorId) : null;
    const armorHpBonus = armor?.hpBonus ?? 0;
    const baseMaxHp = 120 + (this.player.level - 1) * 18 + armorHpBonus;
    const baseMaxMp = 80 + (this.player.level - 1) * 8;
    this.player.maxHp = Math.round(baseMaxHp * job.hpMult);
    this.player.maxMp = Math.round(baseMaxMp * job.mpMult);
  }

  private checkSuperNoviceUnlock() {
    if (this.unlockedJobs.has('super_novice')) return;
    const experiencedAll = NORMAL_JOB_IDS.every((id) => this.experiencedJobs.has(id));
    if (experiencedAll) {
      this.unlockedJobs.add('super_novice');
      soundEngine.levelUp();
      this.showToast('모든 일반 직업을 경험했습니다! [초초보자] 직업 선택이 열렸습니다!', 'level');
      this.persistSave();
    }
  }

  private unlockSecretJob(id: JobId) {
    if (this.unlockedJobs.has(id)) return;
    this.unlockedJobs.add(id);
    const job = JOBS[id];
    soundEngine.pickup(true);
    this.showToast(`뜻밖의 전직 각성! [${job.name}]이 조용히 열렸습니다.`, 'level');
    this.persistSave();
  }

  private checkSecretJobs() {
    if (
      this.spellbladeFusionCasts >= 8 ||
      (this.questCounters.slashCast >= 15 && this.questCounters.emberCast >= 15)
    ) {
      this.unlockSecretJob('spellblade');
    }
    if (this.boilingPotCasts >= 5 || this.potionsBought >= 5) {
      this.unlockSecretJob('gukbap_alchemist');
    }
    if (this.abandonedJobCount >= 1 && this.player.level >= 18) {
      this.unlockSecretJob('king_novice');
    }
    if (this.saveData.bossDefeatedCount >= 1) {
      this.unlockSecretJob('calcium_breaker');
    }
  }

  startGame(endless = false) {
    soundEngine.unlock();
    soundEngine.startBgm();
    if (!this.nicknameLocked) {
      const finalized = this.nickname.trim() || '모험가';
      this.nickname = finalized;
      this.nicknameLocked = true;
      this.mispronounceEnabled = hasHardBatchim(finalized);
      this.calledName = getMispronouncedName(finalized, this.mispronounceEnabled);
      this.persistSave();
    }
    this.endlessMode = endless;
    this.resetRun();
    this.phase = 'PLAYING';
    this.showToast(`초보자 "${this.calledName}"님 접속 완료! Lv.5에 직업 퀘스트가 열립니다.`, 'system');
    if (this.mispronounceEnabled) {
      this.addBubble('player', `내 이름 ${this.nickname}인데…`);
    } else {
      this.addBubble('player', `${this.calledName}, 출발하자!`);
    }
    this.emitSnapshot();
  }

  continueEndless() {
    this.endlessMode = true;
    this.phase = 'PLAYING';
    this.player.hp = this.player.maxHp;
    this.player.mp = this.player.maxMp;
    this.spawnFieldWave(7, true);
    this.spawnBoss(true);
    this.showToast('무한 환장 모드! 만렙(Lv.50)까지 뼈드래곤이 강화됩니다!', 'warn');
    this.emitSnapshot();
  }

  togglePause() {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
    } else if (
      this.phase === 'PAUSED' ||
      this.phase === 'FUSION_MENU' ||
      this.phase === 'JOB_MENU' ||
      this.phase === 'INVENTORY_MENU' ||
      this.phase === 'BUILDING_MENU'
    ) {
      this.activeBuilding = null;
      this.phase = 'PLAYING';
    } else if (this.phase === 'DIALOGUE') {
      this.activeDialogue = null;
      this.phase = 'PLAYING';
    }
    this.emitSnapshot();
  }

  openInventory() {
    if (
      this.phase === 'PLAYING' ||
      this.phase === 'JOB_MENU' ||
      this.phase === 'FUSION_MENU' ||
      this.phase === 'BUILDING_MENU' ||
      this.phase === 'DIALOGUE'
    ) {
      this.activeDialogue = null;
      this.activeBuilding = null;
      this.phase = 'INVENTORY_MENU';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.emitSnapshot();
    } else if (this.phase === 'INVENTORY_MENU') {
      this.phase = 'PLAYING';
      this.emitSnapshot();
    }
  }

  equipItem(itemId: string) {
    const item = getItemDef(itemId);
    if (!item) return;
    if (item.levelReq && this.player.level < item.levelReq) {
      this.showToast(`착용 레벨이 부족합니다. (Lv.${item.levelReq} 이상 필요)`, 'warn');
      this.emitSnapshot();
      return;
    }
    const prevHpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    if (item.type === 'weapon') {
      this.equippedWeaponId = itemId;
      soundEngine.pickup(true);
      this.showToast(`무기 [${item.name}] 착용 완료! (공격력 +${item.atkBonus ?? 0})`, 'loot');
    } else if (item.type === 'armor') {
      this.equippedArmorId = itemId;
      this.recalcDerivedMaxStats();
      this.player.hp = Math.max(1, Math.round(this.player.maxHp * prevHpRatio));
      soundEngine.pickup(true);
      this.showToast(
        `방어구 [${item.name}] 착용 완료! (HP +${item.hpBonus ?? 0}, 방어력 +${item.defBonus ?? 0})`,
        'loot'
      );
    }
    this.persistSave();
    this.emitSnapshot();
  }

  unequipItem(slot: 'weapon' | 'armor') {
    const prevHpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    if (slot === 'weapon') {
      this.equippedWeaponId = null;
      this.showToast('무기를 해제했습니다.', 'system');
    } else {
      this.equippedArmorId = null;
      this.recalcDerivedMaxStats();
      this.player.hp = Math.max(1, Math.round(this.player.maxHp * prevHpRatio));
      this.showToast('방어구를 해제했습니다.', 'system');
    }
    this.persistSave();
    this.emitSnapshot();
  }

  useItem(itemId: string) {
    const count = this.inventory.get(itemId) ?? 0;
    if (count <= 0) return;
    if (itemId === 'hp_potion') {
      const next = count - 1;
      if (next <= 0) this.inventory.delete(itemId);
      else this.inventory.set(itemId, next);
      const heal = 80;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      soundEngine.pickup(false);
      this.addFloatingText(this.player.x, this.player.y - 36, `+${heal} HP`, '#6EE798', 17);
      this.showToast('체력 물약을 사용하여 HP 80을 회복했습니다.', 'loot');
    } else if (itemId === 'mp_potion') {
      const next = count - 1;
      if (next <= 0) this.inventory.delete(itemId);
      else this.inventory.set(itemId, next);
      const mp = 55;
      this.player.mp = Math.min(this.player.maxMp, this.player.mp + mp);
      soundEngine.pickup(false);
      this.addFloatingText(this.player.x, this.player.y - 36, `+${mp} MP`, '#6EB4F5', 17);
      this.showToast('마나 물약을 사용하여 MP 55를 회복했습니다.', 'loot');
    } else if (itemId === 'atk_elixir') {
      const next = count - 1;
      if (next <= 0) this.inventory.delete(itemId);
      else this.inventory.set(itemId, next);
      this.player.elixirBuffTimer = 45;
      soundEngine.pickup(true);
      this.showToast('화염 강화 비약 복용! 45초간 공격력 +25%!', 'loot');
    }
    this.persistSave();
    this.emitSnapshot();
  }

  openFusionMenu() {
    if (this.jobId !== 'super_novice') {
      soundEngine.npcTalk();
      this.showToast('지금은 이 제단의 힘을 다룰 수 없습니다.', 'system');
      this.emitSnapshot();
      return;
    }
    if (
      this.phase === 'PLAYING' ||
      this.phase === 'DIALOGUE' ||
      this.phase === 'JOB_MENU' ||
      this.phase === 'BUILDING_MENU'
    ) {
      this.activeDialogue = null;
      this.activeBuilding = null;
      this.phase = 'FUSION_MENU';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.emitSnapshot();
    } else if (this.phase === 'FUSION_MENU') {
      this.phase = 'PLAYING';
      this.emitSnapshot();
    }
  }

  closeBuilding() {
    if (this.phase === 'BUILDING_MENU') {
      this.activeBuilding = null;
      this.phase = 'PLAYING';
      this.emitSnapshot();
    }
  }

  restAtInn(tier: 'bed' | 'stew') {
    const cost = tier === 'bed' ? 30 : 60;
    if (this.player.gold < cost) {
      this.showToast(`골드가 부족합니다. (${cost}G 필요)`, 'warn');
      this.emitSnapshot();
      return;
    }
    this.player.gold -= cost;
    this.player.hp = this.player.maxHp;
    this.player.mp = this.player.maxMp;
    if (tier === 'stew') {
      this.player.restBuffTimer = 60;
    }
    soundEngine.levelUp();
    this.burstAt(this.player.x, this.player.y, 70, '#3D9B62', '#CBEFC8', true);
    this.addFloatingText(this.player.x, this.player.y - 36, '푹 쉬었다!', '#6EE798', 18);
    this.showToast(
      tier === 'stew'
        ? '특제 스튜와 숙면 완료! 체력·마나 회복 및 60초간 공격력 상승!'
        : '따뜻한 침대에서 휴식 완료! 체력과 마나가 모두 회복되었습니다.',
      'loot'
    );
    this.emitSnapshot();
  }

  buyShopItem(itemId: string) {
    const item = getItemDef(itemId);
    if (!item) {
      // Legacy scroll/potion fallback
      if (itemId === 'arrow_scroll') {
        if (this.unlockedSkills.includes('arrow')) {
          this.showToast('이미 보유 중인 스킬입니다.', 'system');
          return;
        }
        if (this.player.gold < 120) {
          this.showToast('골드가 부족합니다. (120G 필요)', 'warn');
          return;
        }
        this.player.gold -= 120;
        this.unlockSkill('arrow');
      } else if (itemId === 'guard_scroll') {
        if (this.unlockedSkills.includes('guard')) {
          this.showToast('이미 보유 중인 스킬입니다.', 'system');
          return;
        }
        if (this.player.gold < 140) {
          this.showToast('골드가 부족합니다. (140G 필요)', 'warn');
          return;
        }
        this.player.gold -= 140;
        this.unlockSkill('guard');
      }
      this.emitSnapshot();
      return;
    }

    const cost = item.buyPrice ?? Math.round(item.price * 2.5);
    if (this.player.gold < cost) {
      this.showToast(`골드가 부족합니다. (${cost}G 필요)`, 'warn');
      this.emitSnapshot();
      return;
    }

    if (itemId === 'hp_potion') {
      this.player.gold -= cost;
      this.potionsBought += 1;
      const cur = this.inventory.get(itemId) ?? 0;
      this.inventory.set(itemId, cur + 1);
      soundEngine.pickup(false);
      this.showToast('체력 물약을 구매하여 가방에 보관했습니다.', 'loot');
      this.checkSecretJobs();
    } else if (itemId === 'mp_potion') {
      this.player.gold -= cost;
      this.potionsBought += 1;
      const cur = this.inventory.get(itemId) ?? 0;
      this.inventory.set(itemId, cur + 1);
      soundEngine.pickup(false);
      this.showToast('마나 물약을 구매하여 가방에 보관했습니다.', 'loot');
      this.checkSecretJobs();
    } else if (itemId === 'atk_elixir') {
      this.player.gold -= cost;
      this.potionsBought += 1;
      const cur = this.inventory.get(itemId) ?? 0;
      this.inventory.set(itemId, cur + 1);
      soundEngine.pickup(true);
      this.showToast('화염 강화 비약을 구매하여 가방에 보관했습니다.', 'loot');
      this.checkSecretJobs();
    } else {
      this.player.gold -= cost;
      const cur = this.inventory.get(itemId) ?? 0;
      this.inventory.set(itemId, cur + 1);
      soundEngine.pickup(true);
      this.showToast(`[${item.name}] 구매 완료! (가방 [I]에서 확인/착용 가능)`, 'loot');
    }
    this.persistSave();
    this.emitSnapshot();
  }

  sellShopItem(itemId: string, count = 1) {
    const item = getItemDef(itemId);
    if (!item) return;
    const current = this.inventory.get(itemId) ?? 0;
    if (current < count) return;
    const totalG = item.price * count;
    const remain = current - count;
    if (remain <= 0) this.inventory.delete(itemId);
    else this.inventory.set(itemId, remain);
    if (this.equippedWeaponId === itemId && remain <= 0) this.equippedWeaponId = null;
    if (this.equippedArmorId === itemId && remain <= 0) {
      this.equippedArmorId = null;
      this.recalcDerivedMaxStats();
    }
    this.player.gold += totalG;
    this.bumpMetric('goldEarned', totalG);
    soundEngine.pickup(false);
    this.addFloatingText(this.player.x, this.player.y - 36, `+${totalG}G`, '#FFE066', 17);
    this.showToast(`[${item.name}] ${count}개를 판매하여 ${totalG}G를 획득했습니다!`, 'loot');
    this.persistSave();
    this.emitSnapshot();
  }

  sellAllMaterials() {
    let totalGain = 0;
    let soldCount = 0;
    for (const [id, count] of Array.from(this.inventory.entries())) {
      const item = getItemDef(id);
      if (item && item.type === 'material') {
        totalGain += item.price * count;
        soldCount += count;
        this.inventory.delete(id);
      }
    }
    if (soldCount === 0) {
      this.showToast('판매할 전리품 재료가 없습니다.', 'system');
      return;
    }
    this.player.gold += totalGain;
    this.bumpMetric('goldEarned', totalGain);
    soundEngine.pickup(true);
    this.addFloatingText(this.player.x, this.player.y - 36, `+${totalGain}G`, '#FFE066', 19);
    this.showToast(`전리품 ${soldCount}개를 모두 판매하여 ${totalGain}G를 획득했습니다!`, 'loot');
    this.persistSave();
    this.emitSnapshot();
  }

  claimGuildBounty() {
    if (this.player.level < 10) return;
    if (!this.bossDiscovered && this.saveData.bossDefeatedCount === 0) return;
    if (this.guildBountyActive) {
      this.showToast('이미 본드래곤 토벌 계약이 진행 중입니다.', 'system');
      return;
    }
    this.guildBountyActive = true;
    soundEngine.pickup(true);
    this.showToast('본드래곤 토벌 계약 수락! 처치 시 150G 추가 보상!', 'loot');
    this.emitSnapshot();
  }

  buyGuildElixir() {
    if (this.player.level < 10) return;
    const cost = 90;
    if (this.player.gold < cost) {
      this.showToast(`골드가 부족합니다. (${cost}G 필요)`, 'warn');
      this.emitSnapshot();
      return;
    }
    this.player.gold -= cost;
    this.gainExp(180);
    soundEngine.pickup(true);
    this.showToast('길드 경험 비약 복용! 경험치 +180 획득!', 'loot');
    this.emitSnapshot();
  }

  returnToTitle() {
    this.phase = 'TITLE';
    this.activeDialogue = null;
    this.heldKeys.clear();
    this.mouseDownLeft = false;
    soundEngine.stopBgm();
    this.emitSnapshot();
  }

  toggleMute() {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    if (!next && this.phase === 'PLAYING') {
      soundEngine.unlock();
      soundEngine.startBgm();
    }
    this.persistSave();
    this.emitSnapshot();
  }

  setPrimarySkill(id: BaseSkillId) {
    if (!this.unlockedSkills.includes(id)) return;
    this.primarySkill = id;
    soundEngine.npcTalk();
    this.emitSnapshot();
  }

  setFusionSlots(a: BaseSkillId, b: BaseSkillId) {
    if (!this.unlockedSkills.includes(a) || !this.unlockedSkills.includes(b)) return;
    this.fusionSlotA = a;
    this.fusionSlotB = b;
    const key = getFusionKey(a, b);
    const isNew = !this.discoveredFusions.has(key);
    this.discoveredFusions.add(key);
    soundEngine.fusion();
    if (isNew) {
      this.showToast(`새 융합 발견! [${FUSED_SKILLS[key].name}]`, 'loot');
      this.persistSave();
    }
    this.emitSnapshot();
  }

  triggerDialogueAction(action: DialogueAction) {
    soundEngine.npcTalk();
    if (action.kind === 'open_fusion') {
      this.activeDialogue = null;
      this.openFusionMenu();
      return;
    } else if (action.kind === 'open_jobs') {
      this.activeDialogue = null;
      this.phase = 'JOB_MENU';
    } else if (action.kind === 'accept_job_quest' && action.jobId) {
      this.activeDialogue = null;
      this.phase = 'PLAYING';
      this.acceptJobQuest(action.jobId);
      return;
    } else if (action.kind === 'select_job' && action.jobId) {
      this.activeDialogue = null;
      this.phase = 'PLAYING';
      this.selectJob(action.jobId);
      return;
    } else if (action.kind === 'abandon_job') {
      this.activeDialogue = null;
      this.phase = 'PLAYING';
      this.abandonJob();
      return;
    } else if (action.kind === 'abandon_job_quest') {
      this.activeDialogue = null;
      this.phase = 'PLAYING';
      this.abandonJobQuest();
      return;
    } else {
      this.activeDialogue = null;
      this.phase = 'PLAYING';
    }
    this.emitSnapshot();
  }

  // Mobile/click quick action triggers
  triggerDash() {
    this.bufferedDash = 0.14;
  }

  triggerFusionCast() {
    if (this.jobId !== 'super_novice') return;
    this.bufferedFusion = 0.14;
  }

  triggerInteract() {
    if (this.phase !== 'PLAYING') return;
    if (this.nearbyBuildingId) {
      const b = BUILDINGS[this.nearbyBuildingId];
      if (this.player.level < b.minLevel) {
        soundEngine.npcTalk();
        this.showToast(
          `${b.name}은 Lv.${b.minLevel}부터 들어갈 수 있습니다. (현재 Lv.${this.player.level})`,
          'warn'
        );
        this.emitSnapshot();
        return;
      }
      soundEngine.npcTalk();
      this.activeBuilding = b.id;
      this.phase = 'BUILDING_MENU';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      this.emitSnapshot();
      return;
    }
    if (this.nearbyNpcId) {
      this.openNpcDialogue(this.nearbyNpcId);
      return;
    }

    // Check 3 silent hidden ancient seal monoliths
    for (const seal of HIDDEN_SEALS) {
      if (Math.hypot(seal.x - this.player.x, seal.y - this.player.y) < 88) {
        if (this.activatedSeals.has(seal.id)) {
          this.showToast(`${seal.name}은 이미 빛나고 있습니다. (${this.activatedSeals.size}/3)`, 'system');
        } else {
          this.activatedSeals.add(seal.id);
          soundEngine.pickup(true);
          this.burstAt(seal.x, seal.y, 95, '#72D9F0', '#E8FCFF', true);
          this.shakeMag = 8;
          this.showToast(
            `${seal.name}이 울리며 깨어났습니다! (${this.activatedSeals.size}/3)`,
            'level'
          );
        }
        this.emitSnapshot();
        return;
      }
    }

    // Check sealed ancient stone gate guarding the hidden canyon
    if (!this.bossGateOpen) {
      const gx = BOSS_GATE_RECT.x + BOSS_GATE_RECT.w / 2;
      const gy = BOSS_GATE_RECT.y + BOSS_GATE_RECT.h / 2;
      if (Math.hypot(gx - this.player.x, gy - this.player.y) < 130) {
        const count = this.activatedSeals.size;
        if (count >= 3 && this.player.level >= BOSS_GATE_REQUIRED_LEVEL) {
          this.bossGateOpen = true;
          soundEngine.levelUp();
          this.burstAt(gx, gy, 160, '#72D9F0', '#FFFFFF', true);
          this.shakeMag = 14;
          this.showToast('3개의 문양이 공명하며 고대 석문이 무너져 열렸습니다!', 'level');
        } else {
          soundEngine.npcTalk();
          this.showToast(
            `단단히 봉인된 고대 석문이다. (문양 ${count}/3 · 권장 기운 Lv.${BOSS_GATE_REQUIRED_LEVEL}+)`,
            'warn'
          );
        }
        this.emitSnapshot();
      }
    }
  }

  // --- Initialization & Resets ---

  private resetRun() {
    this.jobId = 'novice';
    this.activeJobQuest = null;
    this.questCounters = {
      kills: 0,
      wildKills: 0,
      emberCast: 0,
      arrowCast: 0,
      guardCast: 0,
      slashCast: 0,
      fusionCast: 0,
      dash: 0,
      crits: 0,
      goldEarned: 0,
      npcTalks: 0,
    };
    this.player = {
      x: VILLAGE_CENTER.x - 10,
      y: VILLAGE_CENTER.y + 42,
      vx: 0,
      vy: 0,
      radius: 17,
      facing: 0,
      walkPhase: 0,
      hp: 120,
      maxHp: 120,
      mp: 80,
      maxMp: 80,
      level: 1,
      exp: 0,
      gold: 0,
      kills: 0,
      hitFlash: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      primaryCooldown: 0,
      fusionCooldown: 0,
      squash: 0,
      restBuffTimer: 0,
      elixirBuffTimer: 0,
      swordSwingTimer: 0,
      swordSwingAngle: 0,
    };
    this.unlockedSkills = ['slash', 'ember'];
    this.primarySkill = 'slash';
    this.fusionSlotA = 'slash';
    this.fusionSlotB = 'ember';
    this.potionsBought = 0;
    this.activeBuilding = null;
    this.nearbyBuildingId = null;
    this.bossDiscovered = false;
    this.bossGateOpen = false;
    this.activatedSeals.clear();
    this.guildBountyActive = false;
    this.elapsedSec = 0;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.activeDialogue = null;
    this.heldKeys.clear();
    this.mouseDownLeft = false;
    this.calledName = getMispronouncedName(this.nickname, this.mispronounceEnabled);
    this.resetWorldEntities();
  }

  private resetWorldEntities() {
    this.npcs = INITIAL_NPCS.map((n) => ({ ...n }));
    this.enemies = [];
    this.spawnSlots = [];
    this.projectiles = [];
    this.slashes = [];
    this.bursts = [];
    this.pickups = [];
    this.floatingTexts = [];
    this.speechBubbles = [];
    this.orbitShield = null;
    for (const p of this.particles) p.active = false;

    // Early skill scroll pickups placed east of the village along the road
    this.pickups.push({
      id: this.nextId++,
      x: 2580,
      y: 3280,
      vx: 0,
      vy: 0,
      kind: 'scroll',
      value: 1,
      skillId: 'arrow',
      life: 999,
      bobPhase: 0,
    });
    this.pickups.push({
      id: this.nextId++,
      x: 4160,
      y: 3560,
      vx: 0,
      vy: 0,
      kind: 'scroll',
      value: 1,
      skillId: 'guard',
      life: 999,
      bobPhase: 1.5,
    });

    // Populate all 7 tiered hunting grounds with dedicated timed-respawn slots covering EVERY level Lv.1~45
    let slotSeq = 1;
    for (const hg of HUNTING_GROUNDS) {
      const lvSpan = Math.max(1, hg.maxLv - hg.minLv + 1);
      // Ensure every distinct level inside this hunting ground has at least one spawn slot
      const count = Math.max(hg.mobCount, lvSpan);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (hg.x % 7) * 0.25;
        const r = hg.radius * (0.28 + ((i * 37) % 50) / 100);
        const mx = hg.x + Math.cos(a) * r;
        const my = hg.y + Math.sin(a) * r;
        const lv = hg.minLv + (i % lvSpan);
        const slot: MonsterSpawnSlot = {
          id: slotSeq++,
          hgId: hg.id,
          x: mx,
          y: my,
          level: lv,
          respawnSec: hg.respawnSec,
          respawnTimer: 0,
          alive: true,
        };
        this.spawnSlots.push(slot);
        this.spawnEnemyForLevel(lv, mx, my, slot.id);
      }
    }

    // Waiting hidden boss sealed deep inside the southeast canyon labyrinth
    this.spawnBoss(false);

    this.camX = this.player.x;
    this.camY = this.player.y;
  }

  private updateMonsterRespawns(dt: number) {
    for (const slot of this.spawnSlots) {
      if (slot.alive) continue;
      slot.respawnTimer -= dt;
      if (slot.respawnTimer <= 0) {
        const distToPlayer = Math.hypot(this.player.x - slot.x, this.player.y - slot.y);
        let sx = slot.x;
        let sy = slot.y;
        // Gently offset if player happens to stand right on the spawn point
        if (distToPlayer < 85) {
          const a = Math.atan2(slot.y - this.player.y, slot.x - this.player.x);
          sx += Math.cos(a) * 110;
          sy += Math.sin(a) * 110;
        }
        const spawnLv = this.endlessMode ? Math.max(slot.level, this.player.level) : slot.level;
        slot.alive = true;
        slot.respawnTimer = 0;
        this.spawnEnemyForLevel(spawnLv, sx, sy, slot.id);
        this.spawnParticles(sx, sy, 10, '#FFF3B0', 110);
        if (distToPlayer < 520) {
          this.addFloatingText(sx, sy - 34, '리젠!', '#FFF3B0', 13);
        }
      }
    }
  }

  private spawnFieldWave(count: number, scaleForEndless = false) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 560 + Math.random() * 760;
      const x = Math.max(280, Math.min(WORLD_WIDTH - 480, this.player.x + Math.cos(angle) * dist));
      const y = Math.max(280, Math.min(WORLD_HEIGHT - 280, this.player.y + Math.sin(angle) * dist));
      if (Math.hypot(x - VILLAGE_CENTER.x, y - VILLAGE_CENTER.y) < VILLAGE_SAFE_RADIUS + 180) {
        continue;
      }
      // Never spawn wild monsters inside the sealed hidden canyon
      if (Math.hypot(x - BOSS_ARENA_CENTER.x, y - BOSS_ARENA_CENTER.y) < BOSS_ARENA_RADIUS + 200) {
        continue;
      }
      const hg = getHuntingGroundAt(x, y) ?? getHuntingGroundAt(this.player.x, this.player.y);
      const lv = hg
        ? hg.minLv + Math.floor(Math.random() * (hg.maxLv - hg.minLv + 1))
        : Math.max(1, Math.min(45, this.player.level + Math.floor(Math.random() * 5) - 2));
      this.spawnEnemyForLevel(scaleForEndless ? Math.max(lv, this.player.level) : lv, x, y);
    }
  }

  private spawnEnemyForLevel(level: number, x: number, y: number, spawnSlotId?: number) {
    const profile = getMonsterProfileForLevel(level);
    const radius = Math.round(getBaseRadiusForKind(profile.kind) * profile.visualScale);
    this.enemies.push({
      id: this.nextId++,
      kind: profile.kind,
      name: profile.name,
      level: profile.level,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: profile.hp,
      maxHp: profile.hp,
      speed: profile.speed,
      damage: profile.damage,
      expReward: profile.exp,
      goldReward: profile.gold,
      facing: Math.PI,
      state: 'idle',
      stateTimer: 0,
      attackCooldown: 1 + Math.random(),
      hitFlash: 0,
      burnTimer: 0,
      burnTick: 0,
      stunTimer: 0,
      squash: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      homeX: x,
      homeY: y,
      telegraphAngle: 0,
      telegraphRadius: 0,
      telegraphType: 'none',
      bossPatternIndex: 0,
      bodyColor: profile.bodyColor,
      accentColor: profile.accentColor,
      eyeColor: profile.eyeColor,
      visualScale: profile.visualScale,
      accessory: profile.accessory,
      spawnSlotId,
    });
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number, scale = 1, explicitLevel?: number) {
    if (kind !== 'bone_dragon') {
      const lv =
        explicitLevel ??
        (kind === 'slime' ? 2 : kind === 'rabbit' ? 7 : kind === 'boar' ? 13 : 20);
      this.spawnEnemyForLevel(lv, x, y);
      return;
    }
    const level = explicitLevel ?? 35 + this.saveData.bossDefeatedCount * 5;
    this.enemies.push({
      id: this.nextId++,
      kind: 'bone_dragon',
      name: '삐뚤어진 본드래곤',
      level,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 52,
      hp: Math.round(1100 * scale),
      maxHp: Math.round(1100 * scale),
      speed: 72,
      damage: Math.round(26 * Math.sqrt(scale)),
      expReward: Math.round(340 * Math.sqrt(scale)),
      goldReward: Math.round(260 * Math.sqrt(scale)),
      facing: Math.PI,
      state: 'idle',
      stateTimer: 0,
      attackCooldown: 1 + Math.random(),
      hitFlash: 0,
      burnTimer: 0,
      burnTick: 0,
      stunTimer: 0,
      squash: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      homeX: x,
      homeY: y,
      telegraphAngle: 0,
      telegraphRadius: 0,
      telegraphType: 'none',
      bossPatternIndex: 0,
    });
  }

  private spawnBoss(respawn: boolean) {
    const existing = this.enemies.find((e) => e.kind === 'bone_dragon');
    if (existing && !respawn) return;
    if (existing && respawn) {
      this.enemies = this.enemies.filter((e) => e.kind !== 'bone_dragon');
    }
    const mult = this.endlessMode ? 1 + this.saveData.bossDefeatedCount * 0.45 : 1;
    this.spawnEnemy('bone_dragon', BOSS_ARENA_CENTER.x, BOSS_ARENA_CENTER.y, mult);
    this.bossSpawned = true;
    this.bossDefeated = false;
  }

  // --- Event Binding ---

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    ) {
      if (e.code === 'Enter' && this.phase === 'TITLE') {
        target.blur();
        this.startGame(false);
      }
      return;
    }

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }

    if (this.phase === 'TITLE') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame(false);
      }
      return;
    }

    if (code === 'Escape') {
      this.togglePause();
      return;
    }

    if (code === 'Tab') {
      if (this.phase === 'PLAYING' || this.phase === 'FUSION_MENU' || this.phase === 'JOB_MENU') {
        this.openFusionMenu();
      }
      return;
    }

    if (code === 'KeyC') {
      if (
        this.phase === 'PLAYING' ||
        this.phase === 'JOB_MENU' ||
        this.phase === 'FUSION_MENU' ||
        this.phase === 'INVENTORY_MENU'
      ) {
        this.openJobMenu();
      }
      return;
    }

    if (code === 'KeyI') {
      if (
        this.phase === 'PLAYING' ||
        this.phase === 'JOB_MENU' ||
        this.phase === 'FUSION_MENU' ||
        this.phase === 'INVENTORY_MENU'
      ) {
        this.openInventory();
      }
      return;
    }

    if (this.phase !== 'PLAYING') return;

    const firstPress = !this.heldKeys.has(code);
    this.heldKeys.add(code);

    if (firstPress) {
      soundEngine.unlock();
      if (code === 'Space') this.bufferedDash = 0.14;
      if (code === 'KeyJ') this.bufferedPrimary = 0.14;
      if (code === 'KeyK' || code === 'KeyE') this.bufferedFusion = 0.14;
      if (code === 'KeyF') this.triggerInteract();
      if (code === 'Digit1') this.setPrimarySkill('slash');
      if (code === 'Digit2') this.setPrimarySkill('ember');
      if (code === 'Digit3') this.setPrimarySkill('arrow');
      if (code === 'Digit4') this.setPrimarySkill('guard');
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.mouseDownLeft = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.hasMouseMoved = true;
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'PLAYING') return;
    soundEngine.unlock();
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.hasMouseMoved = true;
    if (e.button === 0) {
      this.mouseDownLeft = true;
      this.bufferedPrimary = 0.12;
    } else if (e.button === 2) {
      this.bufferedFusion = 0.14;
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseDownLeft = false;
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (this.phase === 'PLAYING') e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  // --- Simulation Loop ---

  private update(dt: number) {
    this.simTime += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitSnapshot();
      }
    }

    if (this.phase === 'TITLE') {
      // Gentle living world camera drift behind title screen
      this.camX = VILLAGE_CENTER.x + Math.sin(this.simTime * 0.25) * 80;
      this.camY = VILLAGE_CENTER.y + Math.cos(this.simTime * 0.18) * 35;
      return;
    }

    if (this.phase !== 'PLAYING') {
      return;
    }

    // Impact hitstop freeze for juicy crits & heavy slams
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeMag *= Math.pow(0.08, dt);
      return;
    }

    this.elapsedSec += dt;

    this.updatePlayer(dt);
    this.updateNpcs(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateOrbitShield(dt);
    this.updateEffects(dt);
    this.updatePickups(dt);

    // Smooth camera follow
    const lerp = 1 - Math.exp(-8.5 * dt);
    this.camX += (this.player.x - this.camX) * lerp;
    this.camY += (this.player.y - this.camY) * lerp;
    const viewW = this.canvas.parentElement?.clientWidth ?? 1280;
    const viewH = this.canvas.parentElement?.clientHeight ?? 720;
    const minX = Math.min(WORLD_WIDTH / 2, viewW / 2);
    const minY = Math.min(WORLD_HEIGHT / 2, viewH / 2);
    this.camX = Math.max(minX, Math.min(WORLD_WIDTH - minX, this.camX));
    this.camY = Math.max(minY, Math.min(WORLD_HEIGHT - minY, this.camY));

    this.shakeMag *= Math.pow(0.002, dt);
    if (this.shakeMag < 0.2) this.shakeMag = 0;

    // Tick per-slot timed monster respawns across all 7 hunting grounds
    this.updateMonsterRespawns(dt);

    // Extra occasional field wave only during endless mode
    this.respawnTimer += dt;
    const nonBossCount = this.enemies.filter((e) => e.kind !== 'bone_dragon').length;
    if (this.endlessMode && this.respawnTimer >= 12 && nonBossCount < 48) {
      this.respawnTimer = 0;
      this.spawnFieldWave(3, true);
    }

    // Throttled HUD snapshot
    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.08) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }
  }

  private getAimAngle(): number {
    if (this.hasMouseMoved) {
      const viewW = this.canvas.parentElement?.clientWidth ?? 1280;
      const viewH = this.canvas.parentElement?.clientHeight ?? 720;
      const worldX = this.camX - viewW / 2 + this.mouseScreenX;
      const worldY = this.camY - viewH / 2 + this.mouseScreenY;
      return Math.atan2(worldY - this.player.y, worldX - this.player.x);
    }
    return this.player.facing;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.primaryCooldown = Math.max(0, p.primaryCooldown - dt);
    p.fusionCooldown = Math.max(0, p.fusionCooldown - dt);
    p.swordSwingTimer = Math.max(0, p.swordSwingTimer - dt);
    p.restBuffTimer = Math.max(0, p.restBuffTimer - dt);
    p.elixirBuffTimer = Math.max(0, p.elixirBuffTimer - dt);
    p.squash *= Math.pow(0.01, dt);
    this.bufferedPrimary = Math.max(0, this.bufferedPrimary - dt);
    this.bufferedFusion = Math.max(0, this.bufferedFusion - dt);
    this.bufferedDash = Math.max(0, this.bufferedDash - dt);

    // Passive MP regen scaled by job
    const job = JOBS[this.jobId];
    p.mp = Math.min(p.maxMp, p.mp + 11.5 * job.mpRegenMult * dt);

    let ix = 0;
    let iy = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0) {
      ix /= mag;
      iy /= mag;
    }

    // Buffered Dash
    if (this.bufferedDash > 0 && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      this.bufferedDash = 0;
      p.dashTimer = 0.16;
      p.dashCooldown = 0.72;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      p.dashDirX = mag > 0 ? ix : Math.cos(p.facing);
      p.dashDirY = mag > 0 ? iy : Math.sin(p.facing);
      p.squash = 0.35;
      soundEngine.dash();
      this.bumpMetric('dash', 1);
      this.spawnParticles(p.x, p.y + 8, 8, '#D6CEBE', 80);
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpeed = 590;
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;
    } else {
      const armor = this.equippedArmorId ? getItemDef(this.equippedArmorId) : null;
      const speedBonus = armor?.speedBonus ?? 0;
      const speed =
        270 *
        job.speedMult *
        (1 + speedBonus) *
        (1 + Math.min(0.25, (p.level - 1) * 0.006));
      p.vx = ix * speed;
      p.vy = iy * speed;
      if (mag > 0) {
        p.walkPhase += dt * 13;
        if (!this.hasMouseMoved) {
          p.facing = Math.atan2(iy, ix);
        }
      }
    }

    if (this.hasMouseMoved) {
      p.facing = this.getAimAngle();
    }

    // Integrate & resolve world/obstacle collisions
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.resolveObstacleCollision(p);

    // Buffered attacks
    if ((this.bufferedPrimary > 0 || this.mouseDownLeft || this.heldKeys.has('KeyJ')) && p.primaryCooldown <= 0) {
      this.bufferedPrimary = 0;
      this.castPrimarySkill();
    }
    if (this.bufferedFusion > 0 && p.fusionCooldown <= 0) {
      this.bufferedFusion = 0;
      this.castFusedSkill();
    }
  }

  private resolveObstacleCollision(ent: { x: number; y: number; radius: number }) {
    ent.x = Math.max(48 + ent.radius, Math.min(WORLD_WIDTH - 48 - ent.radius, ent.x));
    ent.y = Math.max(48 + ent.radius, Math.min(WORLD_HEIGHT - 48 - ent.radius, ent.y));

    for (const obs of WORLD_OBSTACLES) {
      const closestX = Math.max(obs.x, Math.min(obs.x + obs.w, ent.x));
      const closestY = Math.max(obs.y, Math.min(obs.y + obs.h, ent.y));
      const dx = ent.x - closestX;
      const dy = ent.y - closestY;
      const distSq = dx * dx + dy * dy;
      if (distSq < ent.radius * ent.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = ent.radius - dist;
        ent.x += (dx / dist) * push;
        ent.y += (dy / dist) * push;
      }
    }

    // Physical collision with the sealed ancient gate while locked
    if (!this.bossGateOpen) {
      const g = BOSS_GATE_RECT;
      const closestX = Math.max(g.x, Math.min(g.x + g.w, ent.x));
      const closestY = Math.max(g.y, Math.min(g.y + g.h, ent.y));
      const dx = ent.x - closestX;
      const dy = ent.y - closestY;
      const distSq = dx * dx + dy * dy;
      if (distSq < ent.radius * ent.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = ent.radius - dist;
        ent.x += (dx / dist) * push;
        ent.y += (dy / dist) * push;
      }
    }
  }

  private getAttackPower(): number {
    const restMult = this.player.restBuffTimer > 0 ? 1.18 : 1;
    const elixirMult = this.player.elixirBuffTimer > 0 ? 1.25 : 1;
    const weapon = this.equippedWeaponId ? getItemDef(this.equippedWeaponId) : null;
    const weaponAtk = weapon?.atkBonus ?? 0;
    const weaponMult = 1 + weaponAtk / 40;
    return (
      (1 + (this.player.level - 1) * 0.14) *
      restMult *
      elixirMult *
      JOBS[this.jobId].atkMult *
      weaponMult
    );
  }

  private castPrimarySkill() {
    const skill = BASE_SKILLS[this.primarySkill];
    if (this.player.mp < skill.mpCost) {
      this.addFloatingText(this.player.x, this.player.y - 38, '마나 부족!', '#6EB4F5', 14);
      this.player.primaryCooldown = 0.2;
      return;
    }
    this.player.mp -= skill.mpCost;
    this.player.primaryCooldown = skill.cooldown * JOBS[this.jobId].cooldownMult;
    const angle = this.getAimAngle();
    this.player.facing = angle;
    const power = this.getAttackPower();
    const dmg = Math.round(skill.damage * power);

    if (skill.id === 'slash') this.bumpMetric('slashCast', 1);
    if (skill.id === 'ember') this.bumpMetric('emberCast', 1);
    if (skill.id === 'arrow') this.bumpMetric('arrowCast', 1);
    if (skill.id === 'guard') this.bumpMetric('guardCast', 1);

    if (skill.id === 'slash') {
      soundEngine.slash();
      this.player.swordSwingTimer = 0.16;
      this.player.swordSwingAngle = angle + 0.6;
      this.player.squash = 0.2;
      this.slashes.push({
        x: this.player.x,
        y: this.player.y,
        angle,
        arc: 1.7,
        radius: 68,
        life: 0.15,
        maxLife: 0.15,
        color: skill.color,
        accent: skill.accent,
      });
      this.damageEnemiesInArc(this.player.x, this.player.y, angle, 1.85, 86, dmg, 190, false);
    } else if (skill.id === 'ember') {
      soundEngine.fire();
      this.projectiles.push({
        id: this.nextId++,
        fromPlayer: true,
        x: this.player.x + Math.cos(angle) * 20,
        y: this.player.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * 460,
        vy: Math.sin(angle) * 460,
        radius: 10,
        damage: dmg,
        life: 1.35,
        maxLife: 1.35,
        color: skill.color,
        accent: skill.accent,
        kind: 'ember',
        pierce: 0,
        hitIds: new Set(),
        burn: true,
        explodeRadius: 56,
      });
    } else if (skill.id === 'arrow') {
      soundEngine.arrow();
      this.projectiles.push({
        id: this.nextId++,
        fromPlayer: true,
        x: this.player.x + Math.cos(angle) * 18,
        y: this.player.y + Math.sin(angle) * 18,
        vx: Math.cos(angle) * 680,
        vy: Math.sin(angle) * 680,
        radius: 7,
        damage: dmg,
        life: 1.1,
        maxLife: 1.1,
        color: skill.color,
        accent: skill.accent,
        kind: 'arrow',
        pierce: 1,
        hitIds: new Set(),
      });
    } else if (skill.id === 'guard') {
      soundEngine.shield();
      const heal = Math.round(12 * power);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      this.burstAt(this.player.x, this.player.y, 92, skill.color, skill.accent, true);
      this.addFloatingText(this.player.x, this.player.y - 36, `+${heal}`, '#6EE798', 16);
      this.damageEnemiesInArc(this.player.x, this.player.y, 0, Math.PI * 2, 102, dmg, 260, false);
    }
  }

  private castFusedSkill() {
    if (this.jobId !== 'super_novice') return;
    const key = getFusionKey(this.fusionSlotA, this.fusionSlotB);
    const fused = FUSED_SKILLS[key];
    if (this.player.mp < fused.mpCost) {
      this.addFloatingText(this.player.x, this.player.y - 42, '마나 부족!', '#6EB4F5', 15);
      this.player.fusionCooldown = 0.25;
      return;
    }

    const job = JOBS[this.jobId];
    this.player.mp -= fused.mpCost;
    this.player.fusionCooldown = fused.cooldown * job.cooldownMult;
    this.discoveredFusions.add(key);
    this.bumpMetric('fusionCast', 1);
    if (key === 'ember+ember') this.boilingPotCasts += 1;
    if (key === 'ember+slash' || key === 'arrow+slash') this.spellbladeFusionCasts += 1;
    this.checkSecretJobs();
    soundEngine.fusion();

    const angle = this.getAimAngle();
    this.player.facing = angle;
    this.player.squash = 0.35;
    const baseDmg = Math.round(30 * fused.damageMult * job.fusionDmgMult * this.getAttackPower());
    this.addFloatingText(this.player.x, this.player.y - 48, `${fused.name}!`, fused.accent, 17);

    switch (fused.kind) {
      case 'giant_spin':
        this.slashes.push({
          x: this.player.x,
          y: this.player.y,
          angle: 0,
          arc: Math.PI * 2,
          radius: 122,
          life: 0.26,
          maxLife: 0.26,
          color: fused.color,
          accent: fused.accent,
          spin: true,
        });
        this.damageEnemiesInArc(this.player.x, this.player.y, 0, Math.PI * 2, 138, baseDmg, 280, true);
        this.shakeMag = Math.max(this.shakeMag, 9);
        break;
      case 'fire_wave':
        this.projectiles.push({
          id: this.nextId++,
          fromPlayer: true,
          x: this.player.x + Math.cos(angle) * 24,
          y: this.player.y + Math.sin(angle) * 24,
          vx: Math.cos(angle) * 520,
          vy: Math.sin(angle) * 520,
          radius: 26,
          damage: baseDmg,
          life: 0.9,
          maxLife: 0.9,
          color: fused.color,
          accent: fused.accent,
          kind: 'fire_wave',
          pierce: 6,
          hitIds: new Set(),
          burn: true,
        });
        this.shakeMag = Math.max(this.shakeMag, 6);
        break;
      case 'sword_beam':
        [-0.28, 0, 0.28].forEach((offset) => {
          const a = angle + offset;
          this.projectiles.push({
            id: this.nextId++,
            fromPlayer: true,
            x: this.player.x + Math.cos(a) * 20,
            y: this.player.y + Math.sin(a) * 20,
            vx: Math.cos(a) * 610,
            vy: Math.sin(a) * 610,
            radius: 18,
            damage: baseDmg,
            life: 0.85,
            maxLife: 0.85,
            color: fused.color,
            accent: fused.accent,
            kind: 'sword_beam',
            pierce: 4,
            hitIds: new Set(),
          });
        });
        break;
      case 'iron_counter':
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.75);
        this.burstAt(this.player.x, this.player.y, 130, fused.color, fused.accent, true);
        this.damageEnemiesInArc(this.player.x, this.player.y, 0, Math.PI * 2, 138, baseDmg, 320, true, 1.3);
        this.shakeMag = Math.max(this.shakeMag, 8);
        break;
      case 'boiling_pot': {
        const tx = this.player.x + Math.cos(angle) * 145;
        const ty = this.player.y + Math.sin(angle) * 145;
        this.burstAt(tx, ty, 128, fused.color, fused.accent, false);
        this.spawnParticles(tx, ty, 24, '#FFE07A', 220);
        this.damageEnemiesInArc(tx, ty, 0, Math.PI * 2, 138, baseDmg, 240, true, 0, true);
        this.shakeMag = Math.max(this.shakeMag, 12);
        break;
      }
      case 'firework_volley':
        [-0.36, -0.18, 0, 0.18, 0.36].forEach((offset) => {
          const a = angle + offset;
          this.projectiles.push({
            id: this.nextId++,
            fromPlayer: true,
            x: this.player.x + Math.cos(a) * 18,
            y: this.player.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            radius: 9,
            damage: baseDmg,
            life: 1.0,
            maxLife: 1.0,
            color: fused.color,
            accent: fused.accent,
            kind: 'firework',
            pierce: 0,
            hitIds: new Set(),
            burn: true,
            explodeRadius: 68,
          });
        });
        break;
      case 'warm_orbit':
        this.orbitShield = {
          life: 5.5,
          maxLife: 5.5,
          radius: 62,
          angle: 0,
          damage: Math.round(baseDmg * 0.72),
          hitTimers: new Map(),
          fiery: true,
        };
        break;
      case 'arrow_storm':
        for (let i = -3; i <= 3; i++) {
          const a = angle + i * 0.11;
          this.projectiles.push({
            id: this.nextId++,
            fromPlayer: true,
            x: this.player.x + Math.cos(a) * 18,
            y: this.player.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 760,
            vy: Math.sin(a) * 760,
            radius: 7,
            damage: baseDmg,
            life: 0.9,
            maxLife: 0.9,
            color: fused.color,
            accent: fused.accent,
            kind: 'arrow',
            pierce: 2,
            hitIds: new Set(),
          });
        }
        break;
      case 'safe_shot':
        this.player.x -= Math.cos(angle) * 52;
        this.player.y -= Math.sin(angle) * 52;
        this.resolveObstacleCollision(this.player);
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.35);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 18);
        [-0.22, -0.08, 0.08, 0.22].forEach((offset) => {
          const a = angle + offset;
          this.projectiles.push({
            id: this.nextId++,
            fromPlayer: true,
            x: this.player.x + Math.cos(a) * 18,
            y: this.player.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 680,
            vy: Math.sin(a) * 680,
            radius: 7,
            damage: baseDmg,
            life: 0.95,
            maxLife: 0.95,
            color: fused.color,
            accent: fused.accent,
            kind: 'arrow',
            pierce: 1,
            hitIds: new Set(),
          });
        });
        break;
      case 'king_heal': {
        const healAmt = Math.round(this.player.maxHp * 0.42);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
        this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.9);
        this.burstAt(this.player.x, this.player.y, 150, fused.color, fused.accent, true);
        this.addFloatingText(this.player.x, this.player.y - 36, `+${healAmt} 존버!`, '#6EE798', 19);
        this.damageEnemiesInArc(this.player.x, this.player.y, 0, Math.PI * 2, 156, baseDmg, 340, true, 1.8);
        break;
      }
    }
  }

  private damageEnemiesInArc(
    ox: number,
    oy: number,
    centerAngle: number,
    arcSpan: number,
    radius: number,
    damage: number,
    knockback: number,
    heavy: boolean,
    stunSec = 0,
    burn = false
  ) {
    let hitAny = false;
    for (const e of this.enemies) {
      const dx = e.x - ox;
      const dy = e.y - oy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius + e.radius) continue;
      if (arcSpan < Math.PI * 1.99) {
        let diff = Math.atan2(dy, dx) - centerAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > arcSpan / 2) continue;
      }
      this.applyDamageToEnemy(e, damage, dx / (dist || 1), dy / (dist || 1), knockback, heavy, stunSec, burn);
      hitAny = true;
    }
    if (hitAny && heavy) {
      this.hitstopTimer = 0.045;
    }
  }

  private applyDamageToEnemy(
    e: Enemy,
    rawDmg: number,
    dirX: number,
    dirY: number,
    knockback: number,
    heavy: boolean,
    stunSec = 0,
    burn = false
  ) {
    const weapon = this.equippedWeaponId ? getItemDef(this.equippedWeaponId) : null;
    const weaponCrit = weapon?.critBonus ?? 0;
    const critChance = 0.1 + JOBS[this.jobId].critBonus + weaponCrit;
    const isCrit = Math.random() < critChance;
    if (isCrit) this.bumpMetric('crits', 1);
    const dmg = Math.round(rawDmg * (isCrit ? 1.55 : 1));
    e.hp -= dmg;
    e.hitFlash = 0.12;
    e.squash = 0.38;
    const resist = e.kind === 'bone_dragon' ? 0.12 : 1;
    e.vx += dirX * knockback * resist;
    e.vy += dirY * knockback * resist;
    if (stunSec > 0 && e.kind !== 'bone_dragon') {
      e.stunTimer = Math.max(e.stunTimer, stunSec);
    }
    if (burn) {
      e.burnTimer = 3.2;
    }
    soundEngine.hit(heavy || isCrit);
    this.shakeMag = Math.max(this.shakeMag, heavy || isCrit ? 6.5 : 2.5);
    this.spawnParticles(e.x, e.y, isCrit ? 10 : 5, isCrit ? '#FFE066' : '#F4ECD8', 160);
    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 20,
      e.y - e.radius - 10,
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? '#FFE066' : '#FFFFFF',
      isCrit ? 22 : 16
    );
  }

  private updateNpcs(dt: number) {
    let closestNpc: NpcEntity | null = null;
    let closestNpcDist = 80;
    for (const npc of this.npcs) {
      npc.ambientTimer -= dt;
      if (npc.ambientTimer <= 0) {
        npc.ambientTimer = 10 + Math.random() * 10;
        const lines = NPC_AMBIENT_LINES[npc.id];
        if (lines && lines.length > 0 && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 360) {
          const line = lines[Math.floor(Math.random() * lines.length)];
          this.addBubble(npc.id, line);
        }
      }
      const dist = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
      if (dist < closestNpcDist) {
        closestNpcDist = dist;
        closestNpc = npc;
      }
    }
    this.nearbyNpcId = closestNpc ? closestNpc.id : null;

    let closestBuilding: BuildingId | null = null;
    let closestDoorDist = 78;
    for (const b of BUILDING_LIST) {
      const d = Math.hypot(b.doorX - this.player.x, b.doorY - this.player.y);
      if (d < closestDoorDist) {
        closestDoorDist = d;
        closestBuilding = b.id;
      }
    }
    this.nearbyBuildingId = closestBuilding;
  }

  private openNpcDialogue(npcId: NpcId) {
    soundEngine.npcTalk();
    this.bumpMetric('npcTalks', 1);
    this.calledName = getMispronouncedName(this.nickname, this.mispronounceEnabled);
    this.heldKeys.clear();
    this.mouseDownLeft = false;

    const npc = this.npcs.find((n) => n.id === npcId);
    if (!npc) return;

    const nameNote = this.mispronounceEnabled ? ` (원래 이름: ${this.nickname})` : '';
    let dialogue: ActiveDialogue;

    if (npcId === 'altar') {
      if (this.jobId === 'super_novice') {
        this.openFusionMenu();
        return;
      }
      dialogue = {
        npcId,
        speakerName: '수상한 제단',
        speakerTitle: '오래된 돌 제단',
        text: '제단 위의 수정이 미세하게 울리지만, 지금의 힘으로는 반응을 이끌어낼 수 없다.',
        portrait: 'altar',
        actions: [{ id: 'close', label: '물러나기', kind: 'close' }],
      };
    } else if (npcId === 'chief') {
      dialogue = {
        npcId,
        speakerName: '엉터리 촌장',
        speakerTitle: '시작의 마을 안내원',
        text: `어이구, "${this.calledName}"님! 오셨구만요!${nameNote} 체력 회복은 여관에서, 물약과 두루마리는 잡화점에서 챙기슈. 길드집은 Lv.10부터 들어갈 수 있고, 전직하려면 마을과 초원에 흩어진 각 직업 교관님께 직접 찾아가보슈!`,
        portrait: 'chief',
        actions: [
          { id: 'jobs', label: '직업 현황 보기', kind: 'open_jobs' },
          { id: 'close', label: '닫기', kind: 'close' },
        ],
      };
    } else if (npc.jobId) {
      const job = JOBS[npc.jobId];
      const unlocked = this.unlockedJobs.has(job.id);
      const isCurrent = this.jobId === job.id;
      const isQuestActive = this.activeJobQuest?.jobId === job.id;
      const actions: DialogueAction[] = [];

      let text = '';
      if (isCurrent) {
        text = `잘 지내나, "${this.calledName}"! 현재 [${job.name}]의 길을 걷고 있군. 마음이 바뀌면 언제든 내려놓을 수 있다.`;
        actions.push({ id: 'abandon_job', label: '직업 포기하기', kind: 'abandon_job' });
      } else if (unlocked) {
        text = `다시 찾아왔군, "${this.calledName}". 이미 자격을 얻었으니 원하면 언제든 [${job.name}]으로 전직하게.`;
        actions.push({
          id: 'select_job',
          label: `${job.name}으로 전직`,
          kind: 'select_job',
          jobId: job.id,
        });
      } else if (isQuestActive && this.activeJobQuest) {
        text = `전직 시험이 진행 중이다: "${this.activeJobQuest.title}" (${this.activeJobQuest.progress}/${this.activeJobQuest.target}). 완료하고 오게.`;
        actions.push({
          id: 'abandon_quest',
          label: '전직 퀘스트 포기',
          kind: 'abandon_job_quest',
        });
      } else if (this.player.level < 5) {
        text = `[${job.name}]의 길에 관심이 있나? 아직 Lv.${this.player.level}이군. Lv.5가 되면 시험을 내주겠네.`;
      } else {
        text = `"${this.calledName}", [${job.name}]이 되고 싶다면 시험을 통과해야 하네. 과제: ${job.quest?.title ?? '수련 완료'}. 도전하겠나?`;
        actions.push({
          id: 'accept_quest',
          label: `${job.name} 전직 퀘스트 수락`,
          kind: 'accept_job_quest',
          jobId: job.id,
        });
      }
      actions.push({ id: 'close', label: '닫기', kind: 'close' });

      dialogue = {
        npcId,
        speakerName: npc.name,
        speakerTitle: `${job.name} · ${job.role}`,
        text,
        portrait: 'job_master',
        portraitColor: job.accent,
        portraitJobId: job.id,
        actions,
      };
    } else {
      return;
    }

    this.activeDialogue = dialogue;
    this.phase = 'DIALOGUE';
    this.emitSnapshot();
  }

  private updateEnemies(dt: number) {
    const alive: Enemy[] = [];
    for (const e of this.enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.squash *= Math.pow(0.01, dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.55;
          const bDmg = Math.max(6, Math.round(e.maxHp * 0.04));
          e.hp -= bDmg;
          this.addFloatingText(e.x, e.y - e.radius - 6, `${bDmg}`, '#FF8A2B', 14);
        }
      }

      if (e.hp <= 0) {
        this.handleEnemyDeath(e);
        continue;
      }

      // Apply knockback decay
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= Math.pow(0.008, dt);
      e.vy *= Math.pow(0.008, dt);

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        alive.push(e);
        continue;
      }

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.hypot(dx, dy);
      if (e.kind === 'bone_dragon' && !this.bossDiscovered && dist < 560) {
        this.bossDiscovered = true;
        soundEngine.bossRoar();
        this.shakeMag = 10;
        this.showToast('돌담 유적에서 거대한 본드래곤을 발견했습니다!', 'warn');
      }
      const aggroRange = e.kind === 'bone_dragon' ? 460 : 340;

      if (e.state === 'idle' || e.state === 'chase') {
        if (dist < aggroRange) {
          e.state = 'chase';
          e.facing = Math.atan2(dy, dx);
          const attackDist = e.kind === 'bone_dragon' ? 320 : e.kind === 'boar' ? 210 : e.kind === 'rabbit' ? 145 : 68;
          if (dist <= attackDist && e.attackCooldown <= 0) {
            this.startEnemyWindup(e);
          } else {
            e.x += (dx / (dist || 1)) * e.speed * dt;
            e.y += (dy / (dist || 1)) * e.speed * dt;
          }
        } else {
          // Calm tether back near home
          const hdx = e.homeX - e.x;
          const hdy = e.homeY - e.y;
          const hdist = Math.hypot(hdx, hdy);
          if (hdist > 36) {
            e.x += (hdx / hdist) * (e.speed * 0.45) * dt;
            e.y += (hdy / hdist) * (e.speed * 0.45) * dt;
          }
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          this.executeEnemyAttack(e);
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.telegraphType = 'none';
        }
      }

      this.resolveObstacleCollision(e);

      // Keep enemies politely out of the peaceful starting village
      if (e.kind !== 'bone_dragon') {
        const vdx = e.x - VILLAGE_CENTER.x;
        const vdy = e.y - VILLAGE_CENTER.y;
        const vdist = Math.hypot(vdx, vdy);
        if (vdist < VILLAGE_SAFE_RADIUS) {
          const nx = vdist > 0.01 ? vdx / vdist : 1;
          const ny = vdist > 0.01 ? vdy / vdist : 0;
          e.x = VILLAGE_CENTER.x + nx * VILLAGE_SAFE_RADIUS;
          e.y = VILLAGE_CENTER.y + ny * VILLAGE_SAFE_RADIUS;
        }
      }

      // Soft contact damage
      if (dist < e.radius + this.player.radius - 4 && e.state !== 'windup') {
        this.damagePlayer(e.damage * 0.75, dx / (dist || 1), dy / (dist || 1));
      }

      alive.push(e);
    }
    this.enemies = alive;
  }

  private startEnemyWindup(e: Enemy) {
    e.state = 'windup';
    const angle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    e.telegraphAngle = angle;

    if (e.kind === 'slime') {
      e.stateTimer = 0.55;
      e.telegraphType = 'circle';
      e.telegraphRadius = 56;
    } else if (e.kind === 'rabbit') {
      e.stateTimer = 0.5;
      e.telegraphType = 'line';
      e.telegraphRadius = 155;
    } else if (e.kind === 'boar') {
      e.stateTimer = 0.72;
      e.telegraphType = 'line';
      e.telegraphRadius = 240;
    } else if (e.kind === 'skeleton') {
      e.stateTimer = 0.62;
      e.telegraphType = 'cone';
      e.telegraphRadius = 96;
    } else if (e.kind === 'bone_dragon') {
      const pattern = e.bossPatternIndex % 3;
      e.bossPatternIndex += 1;
      if (pattern === 0) {
        // Bone barrage cone
        e.stateTimer = 0.78;
        e.telegraphType = 'cone';
        e.telegraphRadius = 310;
      } else if (pattern === 1) {
        // Tail slam shockwave
        e.stateTimer = 0.85;
        e.telegraphType = 'circle';
        e.telegraphRadius = 175;
      } else {
        // Fiery bone breath ring
        e.stateTimer = 0.9;
        e.telegraphType = 'ring';
        e.telegraphRadius = 215;
      }
    }
  }

  private executeEnemyAttack(e: Enemy) {
    const angle = e.telegraphAngle;
    const dx = this.player.x - e.x;
    const dy = this.player.y - e.y;
    const dist = Math.hypot(dx, dy);

    if (e.kind === 'slime') {
      e.squash = 0.45;
      this.burstAt(e.x, e.y, 58, '#58B4D1', '#A8E6F5', true);
      if (dist <= 64) this.damagePlayer(e.damage, dx / (dist || 1), dy / (dist || 1));
      e.attackCooldown = 1.6;
      e.stateTimer = 0.35;
    } else if (e.kind === 'rabbit') {
      e.vx = Math.cos(angle) * 520;
      e.vy = Math.sin(angle) * 520;
      e.squash = 0.4;
      e.attackCooldown = 1.7;
      e.stateTimer = 0.45;
    } else if (e.kind === 'boar') {
      e.vx = Math.cos(angle) * 620;
      e.vy = Math.sin(angle) * 620;
      this.shakeMag = Math.max(this.shakeMag, 4);
      e.attackCooldown = 2.1;
      e.stateTimer = 0.55;
    } else if (e.kind === 'skeleton') {
      this.slashes.push({
        x: e.x,
        y: e.y,
        angle,
        arc: 1.5,
        radius: 82,
        life: 0.16,
        maxLife: 0.16,
        color: '#CFC8B8',
        accent: '#FFFFFF',
      });
      if (dist <= 98) this.damagePlayer(e.damage, dx / (dist || 1), dy / (dist || 1));
      e.attackCooldown = 1.8;
      e.stateTimer = 0.4;
    } else if (e.kind === 'bone_dragon') {
      soundEngine.bossRoar();
      this.shakeMag = Math.max(this.shakeMag, 10);
      if (e.telegraphType === 'cone') {
        for (let i = -2; i <= 2; i++) {
          const a = angle + i * 0.22;
          this.projectiles.push({
            id: this.nextId++,
            fromPlayer: false,
            x: e.x + Math.cos(a) * 32,
            y: e.y + Math.sin(a) * 32,
            vx: Math.cos(a) * 340,
            vy: Math.sin(a) * 340,
            radius: 12,
            damage: e.damage,
            life: 1.6,
            maxLife: 1.6,
            color: '#EFE9D8',
            accent: '#FF5A26',
            kind: 'bone',
            pierce: 0,
            hitIds: new Set(),
          });
        }
      } else if (e.telegraphType === 'circle') {
        this.burstAt(e.x, e.y, 178, '#D94A38', '#FFE08A', false);
        if (dist <= 180) this.damagePlayer(e.damage * 1.2, dx / (dist || 1), dy / (dist || 1));
      } else {
        this.burstAt(e.x, e.y, 215, '#E66B22', '#FFE08A', true);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          this.projectiles.push({
            id: this.nextId++,
            fromPlayer: false,
            x: e.x + Math.cos(a) * 36,
            y: e.y + Math.sin(a) * 36,
            vx: Math.cos(a) * 260,
            vy: Math.sin(a) * 260,
            radius: 11,
            damage: e.damage * 0.9,
            life: 1.7,
            maxLife: 1.7,
            color: '#FF5A26',
            accent: '#FFE08A',
            kind: 'breath',
            pierce: 0,
            hitIds: new Set(),
          });
        }
      }
      e.attackCooldown = 2.0;
      e.stateTimer = 0.6;
    }

    e.telegraphType = 'none';
    e.state = 'recover';
  }

  private damagePlayer(rawDmg: number, dirX: number, dirY: number) {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    const armor = this.equippedArmorId ? getItemDef(this.equippedArmorId) : null;
    const def = armor?.defBonus ?? 0;
    const dmg = Math.max(2, Math.round(rawDmg - def));
    p.hp -= dmg;
    p.invulnTimer = 0.65;
    p.hitFlash = 0.18;
    p.squash = 0.35;
    p.x += dirX * 22;
    p.y += dirY * 22;
    this.resolveObstacleCollision(p);
    soundEngine.playerHurt();
    this.shakeMag = Math.max(this.shakeMag, 8);
    this.addFloatingText(p.x, p.y - 36, `-${dmg}`, '#FF6E59', 19);

    if (p.hp <= 0) {
      p.hp = 0;
      this.phase = 'GAME_OVER';
      this.heldKeys.clear();
      this.mouseDownLeft = false;
      soundEngine.gameOver();
      this.persistSave();
      this.emitSnapshot();
    }
  }

  private handleEnemyDeath(e: Enemy) {
    this.player.kills += 1;
    this.bumpMetric('kills', 1);
    if (e.kind === 'rabbit' || e.kind === 'boar') {
      this.bumpMetric('wildKills', 1);
    }
    if (e.spawnSlotId !== undefined) {
      const slot = this.spawnSlots.find((s) => s.id === e.spawnSlotId);
      if (slot) {
        slot.alive = false;
        slot.respawnTimer = slot.respawnSec;
      }
    }
    this.spawnParticles(
      e.x,
      e.y,
      e.kind === 'bone_dragon' ? 40 : 14,
      e.bodyColor ?? (e.kind === 'slime' ? '#58B4D1' : '#F4ECD8'),
      220
    );

    // Rewards
    this.pickups.push({
      id: this.nextId++,
      x: e.x - 10,
      y: e.y,
      vx: (Math.random() - 0.5) * 80,
      vy: -60,
      kind: 'exp',
      value: e.expReward,
      life: 30,
      bobPhase: Math.random() * 6,
    });
    this.pickups.push({
      id: this.nextId++,
      x: e.x + 10,
      y: e.y,
      vx: (Math.random() - 0.5) * 80,
      vy: -60,
      kind: 'gold',
      value: e.goldReward,
      life: 30,
      bobPhase: Math.random() * 6,
    });
    // Monster drop item based on kind & level tier
    const drop = rollMonsterDrop(e.kind, e.level);
    if (drop) {
      this.pickups.push({
        id: this.nextId++,
        x: e.x + (Math.random() - 0.5) * 24,
        y: e.y + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 80,
        vy: -70,
        kind: 'item',
        value: 1,
        itemId: drop.itemId,
        itemName: drop.item.name,
        itemColor: drop.item.color,
        itemRarity: drop.item.rarity,
        life: 45,
        bobPhase: Math.random() * 6,
      });
    }

    if (Math.random() < 0.25) {
      this.pickups.push({
        id: this.nextId++,
        x: e.x,
        y: e.y + 8,
        vx: (Math.random() - 0.5) * 70,
        vy: -50,
        kind: 'potion',
        value: 35,
        life: 30,
        bobPhase: Math.random() * 6,
      });
    }

    if (e.kind === 'bone_dragon') {
      this.bossDefeated = true;
      this.saveData.bossDefeatedCount += 1;
      if (this.guildBountyActive) {
        this.player.gold += 150;
        this.guildBountyActive = false;
      }
      if (this.saveData.bestTimeSec === null || this.elapsedSec < this.saveData.bestTimeSec) {
        this.saveData.bestTimeSec = Math.round(this.elapsedSec);
      }
      this.gainExp(e.expReward);
      this.checkSecretJobs();
      this.persistSave();
      soundEngine.victory();
      this.hitstopTimer = 0.08;
      this.shakeMag = 16;
      this.phase = 'VICTORY';
      this.showToast(`축하합니다 "${this.calledName}"님! 본드래곤을 칼슘으로 분해했습니다!`, 'level');
      this.emitSnapshot();
    }
  }

  private gainExp(amount: number) {
    const p = this.player;
    if (p.level >= MAX_LEVEL) {
      p.exp = getExpNeeded(MAX_LEVEL);
      return;
    }
    p.exp += Math.max(1, Math.round(amount * this.expRate));
    while (p.exp >= getExpNeeded(p.level) && p.level < MAX_LEVEL) {
      p.exp -= getExpNeeded(p.level);
      const prevMaxHp = p.maxHp;
      const prevMaxMp = p.maxMp;
      p.level += 1;
      this.recalcDerivedMaxStats();
      const gainedHp = Math.max(0, p.maxHp - prevMaxHp);
      const gainedMp = Math.max(0, p.maxMp - prevMaxMp);
      p.hp = Math.min(p.maxHp, p.hp + gainedHp);
      p.mp = Math.min(p.maxMp, p.mp + gainedMp);
      soundEngine.levelUp();
      this.calledName = getMispronouncedName(this.nickname, this.mispronounceEnabled);
      this.burstAt(p.x, p.y, 110, '#E5A32E', '#FFF3B0', true);
      this.addFloatingText(p.x, p.y - 48, `Lv.${p.level}!`, '#FFE066', 24);
      if (p.level === 5) {
        this.showToast('Lv.5 달성! 이제 [C] 키에서 전직 퀘스트를 받아 직업을 고를 수 있습니다!', 'level');
      } else {
        this.showToast(`레벨업 Lv.${p.level}! 축하합니다, "${this.calledName}"님!`, 'level');
      }
      this.checkSecretJobs();
      if (p.level === MAX_LEVEL) {
        this.showToast('축하합니다! 서버 만렙(Lv.50) 달성!', 'level');
      }
      this.persistSave();
    }
  }

  private unlockSkill(id: BaseSkillId) {
    if (!this.unlockedSkills.includes(id)) {
      this.unlockedSkills.push(id);
      soundEngine.pickup(true);
      this.showToast(`새 스킬 획득: [${BASE_SKILLS[id].name}] — [1~4] 키로 선택하세요!`, 'loot');
      this.addFloatingText(this.player.x, this.player.y - 48, `+${BASE_SKILLS[id].name}`, '#FFE08A', 20);
      this.emitSnapshot();
    }
  }

  private updateProjectiles(dt: number) {
    const alive: Projectile[] = [];
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.life <= 0) continue;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let expired = false;
      if (pr.fromPlayer) {
        for (const e of this.enemies) {
          if (pr.hitIds.has(e.id)) continue;
          const dist = Math.hypot(e.x - pr.x, e.y - pr.y);
          if (dist < e.radius + pr.radius) {
            pr.hitIds.add(e.id);
            const sp = Math.hypot(pr.vx, pr.vy) || 1;
            if (pr.explodeRadius) {
              this.burstAt(pr.x, pr.y, pr.explodeRadius, pr.color, pr.accent, false);
              this.damageEnemiesInArc(
                pr.x,
                pr.y,
                0,
                Math.PI * 2,
                pr.explodeRadius,
                pr.damage,
                160,
                pr.kind === 'firework',
                0,
                pr.burn
              );
            } else {
              this.applyDamageToEnemy(e, pr.damage, pr.vx / sp, pr.vy / sp, 110, pr.kind === 'fire_wave', 0, pr.burn);
            }
            if (pr.pierce > 0) {
              pr.pierce -= 1;
            } else {
              expired = true;
              break;
            }
          }
        }
      } else {
        const dist = Math.hypot(this.player.x - pr.x, this.player.y - pr.y);
        if (dist < this.player.radius + pr.radius) {
          const sp = Math.hypot(pr.vx, pr.vy) || 1;
          this.damagePlayer(pr.damage, pr.vx / sp, pr.vy / sp);
          expired = true;
        }
      }

      if (!expired && pr.x > 0 && pr.x < WORLD_WIDTH && pr.y > 0 && pr.y < WORLD_HEIGHT) {
        alive.push(pr);
      }
    }
    this.projectiles = alive;
  }

  private updateOrbitShield(dt: number) {
    if (!this.orbitShield) return;
    const sh = this.orbitShield;
    sh.life -= dt;
    sh.angle += dt * 5.2;
    if (sh.life <= 0) {
      this.orbitShield = null;
      return;
    }
    for (const [id, t] of sh.hitTimers) {
      if (t - dt <= 0) sh.hitTimers.delete(id);
      else sh.hitTimers.set(id, t - dt);
    }
    for (let i = 0; i < 3; i++) {
      const a = sh.angle + (i * Math.PI * 2) / 3;
      const sx = this.player.x + Math.cos(a) * sh.radius;
      const sy = this.player.y + Math.sin(a) * sh.radius;
      for (const e of this.enemies) {
        if (sh.hitTimers.has(e.id)) continue;
        if (Math.hypot(e.x - sx, e.y - sy) < e.radius + 16) {
          sh.hitTimers.set(e.id, 0.35);
          this.applyDamageToEnemy(e, sh.damage, (e.x - this.player.x) / 60, (e.y - this.player.y) / 60, 140, false, 0, sh.fiery);
        }
      }
    }
  }

  private updatePickups(dt: number) {
    const alive: Pickup[] = [];
    for (const pk of this.pickups) {
      pk.life -= dt;
      if (pk.life <= 0) continue;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= Math.pow(0.02, dt);
      pk.vy *= Math.pow(0.02, dt);

      const dx = this.player.x - pk.x;
      const dy = this.player.y - pk.y;
      const dist = Math.hypot(dx, dy);

      // Gentle magnetic pull for coins/exp
      if (pk.kind !== 'scroll' && dist < 120) {
        pk.x += (dx / (dist || 1)) * 310 * dt;
        pk.y += (dy / (dist || 1)) * 310 * dt;
      }

        if (dist < 32) {
          if (pk.kind === 'exp') {
            this.gainExp(pk.value);
            soundEngine.pickup(false);
          } else if (pk.kind === 'gold') {
            const gained = Math.max(1, Math.round(pk.value * this.goldRate));
            this.player.gold += gained;
            this.bumpMetric('goldEarned', gained);
            soundEngine.pickup(false);
          } else if (pk.kind === 'potion') {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + pk.value);
            this.addFloatingText(this.player.x, this.player.y - 34, `+${pk.value}`, '#6EE798', 16);
            soundEngine.pickup(false);
          } else if (pk.kind === 'scroll' && pk.skillId) {
            this.unlockSkill(pk.skillId);
          } else if (pk.kind === 'item' && pk.itemId) {
            const item = getItemDef(pk.itemId);
            if (item) {
              const current = this.inventory.get(pk.itemId) ?? 0;
              this.inventory.set(pk.itemId, current + 1);
              soundEngine.pickup(item.type === 'weapon' || item.type === 'armor');
              this.addFloatingText(this.player.x, this.player.y - 36, `+${item.name}`, item.color, 16);
              if (item.type === 'weapon' || item.type === 'armor') {
                this.showToast(`[장비 드랍] ${item.name} 획득! (가방 [I]에서 착용 가능)`, 'loot');
              }
              this.persistSave();
            }
          }
          continue;
        }
      alive.push(pk);
    }
    this.pickups = alive;
  }

  private updateEffects(dt: number) {
    this.slashes = this.slashes.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
    this.bursts = this.bursts.filter((b) => {
      b.life -= dt;
      b.radius += (b.maxRadius - b.radius) * Math.min(1, dt * 14);
      return b.life > 0;
    });
    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.life -= dt;
      ft.y += ft.vy * dt;
      return ft.life > 0;
    });
    this.speechBubbles = this.speechBubbles.filter((b) => {
      b.life -= dt;
      return b.life > 0;
    });
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.vx *= Math.pow(0.25, dt);
    }
  }

  private burstAt(x: number, y: number, maxRadius: number, color: string, accent: string, ringOnly: boolean) {
    this.bursts.push({
      x,
      y,
      radius: maxRadius * 0.2,
      maxRadius,
      life: 0.34,
      maxLife: 0.34,
      color,
      accent,
      ringOnly,
    });
  }

  private spawnParticles(x: number, y: number, count: number, color: string, speed: number) {
    let spawned = 0;
    for (const pt of this.particles) {
      if (pt.active) continue;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(a) * s;
      pt.vy = Math.sin(a) * s - 40;
      pt.size = 3 + Math.random() * 4;
      pt.life = 0.28 + Math.random() * 0.26;
      pt.maxLife = pt.life;
      pt.color = color;
      pt.gravity = 260;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, size: number) {
    this.floatingTexts.push({
      x,
      y,
      vy: -52,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private addBubble(entityId: string, text: string) {
    this.speechBubbles = this.speechBubbles.filter((b) => b.entityId !== entityId);
    this.speechBubbles.push({
      entityId,
      text,
      life: 3.4,
      maxLife: 3.4,
    });
  }

  private showToast(text: string, tone: NonNullable<HudSnapshot['toast']>['tone']) {
    this.toast = { id: this.toastId++, text, tone };
    this.toastTimer = 3.2;
  }

  private getCurrentQuest(): QuestState {
    if (this.endlessMode) {
      return {
        id: 'endless',
        title: '만렙(Lv.50) 도전',
        progress: this.player.level,
        target: MAX_LEVEL,
        rewardText: '명예의 고인물',
      };
    }
    if (this.player.kills < 3) {
      return {
        id: 'slimes',
        title: '동쪽 초원 몬스터 처치',
        progress: this.player.kills,
        target: 3,
        rewardText: '기초 적응',
      };
    }
    if (this.unlockedSkills.length < 4) {
      return {
        id: 'scrolls',
        title: '스킬 두루마리 수집',
        progress: this.unlockedSkills.length,
        target: 4,
        rewardText: '기초 스킬 확보',
      };
    }
    if (this.bossDiscovered) {
      return {
        id: 'boss',
        title: '돌담 유적 본드래곤 처치',
        progress: this.bossDefeated ? 1 : 0,
        target: 1,
        rewardText: '환장 엔딩',
      };
    }
    return {
      id: 'endless',
      title: '대륙 자유 탐험',
      progress: this.player.level,
      target: MAX_LEVEL,
      rewardText: '자유 모험',
    };
  }

  private getArrowTarget(): { x: number; y: number; label: string; color: string } | null {
    if (this.phase !== 'PLAYING') return null;
    const quest = this.getCurrentQuest();
    if (quest.id === 'scrolls') {
      const scroll = this.pickups.find((p) => p.kind === 'scroll');
      if (scroll) return { x: scroll.x, y: scroll.y, label: '스킬 두루마리', color: '#E5A32E' };
    }
    if (quest.id === 'slimes') {
      const nearest = this.enemies.find((e) => e.kind !== 'bone_dragon');
      if (nearest) return { x: nearest.x, y: nearest.y, label: '초원 몬스터', color: '#58B4D1' };
    }
    if (this.bossDiscovered) {
      const boss = this.enemies.find((e) => e.kind === 'bone_dragon');
      if (boss) return { x: boss.x, y: boss.y, label: '본드래곤', color: '#D94A38' };
    }
    return null;
  }

  private render() {
    const viewW = this.canvas.parentElement?.clientWidth ?? 1280;
    const viewH = this.canvas.parentElement?.clientHeight ?? 720;
    const shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
    const shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;

    renderGameWorld(this.ctx, viewW, viewH, {
      time: this.simTime,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      player: {
        ...this.player,
        name: this.nickname.trim() || '모험가',
        level: this.player.level,
      },
      npcs: this.npcs,
      nearbyNpcId: this.phase === 'PLAYING' ? this.nearbyNpcId : null,
      nearbyBuildingId: this.phase === 'PLAYING' ? this.nearbyBuildingId : null,
      enemies: this.enemies,
      projectiles: this.projectiles,
      slashes: this.slashes,
      bursts: this.bursts,
      orbitShield: this.orbitShield,
      pickups: this.pickups,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      speechBubbles: this.speechBubbles,
      props: this.props,
      showWorldArrowTarget: this.getArrowTarget(),
      showBossOnMap: this.bossDiscovered,
      bossGateOpen: this.bossGateOpen,
      activatedSeals: Array.from(this.activatedSeals),
    });
  }

  private emitSnapshot() {
    const bossEnt = this.enemies.find((e) => e.kind === 'bone_dragon');
    const bossActive = bossEnt && this.bossDiscovered
      ? Math.hypot(this.player.x - bossEnt.x, this.player.y - bossEnt.y) < 580
      : false;

    const pSkill = BASE_SKILLS[this.primarySkill];
    const fusedKey = getFusionKey(this.fusionSlotA, this.fusionSlotB);
    const fSkill = FUSED_SKILLS[fusedKey];
    const nearbyNpc = this.npcs.find((n) => n.id === this.nearbyNpcId);
    const nearbyBuilding = this.nearbyBuildingId ? BUILDINGS[this.nearbyBuildingId] : null;
    const nearbySeal = HIDDEN_SEALS.find(
      (s) => Math.hypot(s.x - this.player.x, s.y - this.player.y) < 88
    );
    const gx = BOSS_GATE_RECT.x + BOSS_GATE_RECT.w / 2;
    const gy = BOSS_GATE_RECT.y + BOSS_GATE_RECT.h / 2;
    const nearGate = !this.bossGateOpen && Math.hypot(gx - this.player.x, gy - this.player.y) < 130;

    const nearbyPrompt = nearbyBuilding
      ? this.player.level < nearbyBuilding.minLevel
        ? `${nearbyBuilding.name} (Lv.${nearbyBuilding.minLevel} 필요)`
        : `${nearbyBuilding.name} 들어가기`
      : nearbyNpc
      ? `${nearbyNpc.name} 대화하기`
      : nearbySeal
      ? this.activatedSeals.has(nearbySeal.id)
        ? `${nearbySeal.name} (활성화됨)`
        : `${nearbySeal.name} 만지기`
      : nearGate
      ? `봉인된 석문 조사 (${this.activatedSeals.size}/3)`
      : null;

    const buffParts: string[] = [];
    if (this.player.restBuffTimer > 0) buffParts.push('여관 숙면');
    if (this.player.elixirBuffTimer > 0) buffParts.push('강화 비약');
    const buffActiveLabel = buffParts.length > 0 ? `${buffParts.join(' · ')} 버프 중` : null;

    const job = JOBS[this.jobId];
    const weapon = this.equippedWeaponId ? getItemDef(this.equippedWeaponId) : null;
    const armor = this.equippedArmorId ? getItemDef(this.equippedArmorId) : null;
    const bonusAtk = weapon?.atkBonus ?? 0;
    const bonusDef = armor?.defBonus ?? 0;
    const bonusMaxHp = armor?.hpBonus ?? 0;

    const inventoryList = Array.from(this.inventory.entries()).map(([itemId, count]) => ({
      itemId,
      count,
    }));

    this.onSnapshot({
      phase: this.phase,
      nickname: this.nickname,
      nicknameLocked: this.nicknameLocked,
      calledName: this.calledName,
      mispronounceEnabled: this.mispronounceEnabled,
      jobId: this.jobId,
      jobTitle: getJobTitleByLevel(this.player.level, this.jobId),
      jobTier: job.tier,
      jobAccent: job.accent,
      unlockedJobs: Array.from(this.unlockedJobs),
      experiencedJobs: Array.from(this.experiencedJobs),
      activeJobQuest: this.activeJobQuest ? { ...this.activeJobQuest } : null,
      level: this.player.level,
      maxLevel: MAX_LEVEL,
      exp: Math.floor(this.player.exp),
      expToNext: getExpNeeded(this.player.level),
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      mp: Math.floor(this.player.mp),
      maxMp: this.player.maxMp,
      gold: this.player.gold,
      kills: this.player.kills,
      elapsedSec: Math.floor(this.elapsedSec),
      zoneName: getZoneName(this.player.x, this.player.y),
      unlockedSkills: [...this.unlockedSkills],
      primarySkill: this.primarySkill,
      fusionSlotA: this.fusionSlotA,
      fusionSlotB: this.fusionSlotB,
      fusedSkillKey: fusedKey,
      discoveredFusions: Array.from(this.discoveredFusions),
      canFuse: this.jobId === 'super_novice',
      primaryCooldownPct: Math.min(1, this.player.primaryCooldown / (pSkill.cooldown * job.cooldownMult)),
      fusionCooldownPct: Math.min(1, this.player.fusionCooldown / (fSkill.cooldown * job.cooldownMult)),
      dashCooldownPct: Math.min(1, this.player.dashCooldown / 0.72),
      buffActiveLabel,
      activeBuilding: this.activeBuilding,
      bossDiscovered: this.bossDiscovered,
      guildBountyActive: this.guildBountyActive,
      boss: bossEnt
        ? {
            name: bossEnt.name,
            hp: Math.max(0, Math.ceil(bossEnt.hp)),
            maxHp: bossEnt.maxHp,
            active: bossActive,
          }
        : null,
      quest: this.getCurrentQuest(),
      dialogue: this.activeDialogue,
      nearbyPrompt,
      toast: this.toast,
      muted: soundEngine.isMuted(),
      endlessMode: this.endlessMode,
      bestLevel: this.saveData.bestLevel,
      bestKills: this.saveData.bestKills,
      bossDefeatedCount: this.saveData.bossDefeatedCount,
      inventory: inventoryList,
      equippedWeaponId: this.equippedWeaponId,
      equippedArmorId: this.equippedArmorId,
      bonusAtk,
      bonusDef,
      bonusMaxHp,
    });
  }
}
