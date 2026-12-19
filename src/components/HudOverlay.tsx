import { Package, Pause, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { BaseSkillId, HudSnapshot } from '../game/types';
import { ASSETS, BASE_SKILLS, BASE_SKILL_ORDER, FUSED_SKILLS, JOBS } from '../game/worldData';
import { BaseSkillMiniIcon } from './SkillIcon';

interface HudOverlayProps {
  snap: HudSnapshot;
  onSelectPrimary: (id: BaseSkillId) => void;
  onOpenFusion: () => void;
  onOpenJobs: () => void;
  onOpenInventory: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onCastFusion: () => void;
  onDash: () => void;
  onInteract: () => void;
}

export function HudOverlay({
  snap,
  onSelectPrimary,
  onOpenFusion,
  onOpenJobs,
  onOpenInventory,
  onTogglePause,
  onToggleMute,
  onCastFusion,
  onDash,
  onInteract,
}: HudOverlayProps) {
  const fused = FUSED_SKILLS[snap.fusedSkillKey];
  const primary = BASE_SKILLS[snap.primarySkill];

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left Hero Status · Center Boss Bar · Right Quest & Controls */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Compact Hero Panel */}
        <div className="rpg-panel pointer-events-auto flex items-center gap-3 rounded-2xl p-2.5 pr-4">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-[#2A241E] bg-[#F4ECD8]">
            <img
              src={ASSETS.heroPortrait}
              alt="주인공 초상화"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-[152px] sm:min-w-[178px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-sm text-[#2A241E]">{snap.calledName}님</span>
              <span className="font-mono-num shrink-0 text-xs font-bold text-[#9C4B38]">
                Lv.{snap.level}
              </span>
            </div>
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[#6B5A48]">
              <span className="truncate font-bold" style={{ color: snap.jobAccent }}>
                {snap.jobTitle}
              </span>
              <span className="font-mono-num shrink-0">{snap.gold} G</span>
            </div>

            {/* HP bar */}
            <div className="mb-1 flex items-center gap-1.5">
              <span className="w-5 text-[10px] font-bold text-[#9C3224]">HP</span>
              <div className="relative h-3 flex-1 overflow-hidden rounded-full border border-[#2A241E] bg-[#3E352B]">
                <div
                  className="h-full bg-[#D94A38] transition-[width] duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100))}%` }}
                />
              </div>
              <span className="font-mono-num w-14 text-right text-[10px] text-[#2A241E]">
                {snap.hp}/{snap.maxHp}
              </span>
            </div>

            {/* MP bar */}
            <div className="mb-1 flex items-center gap-1.5">
              <span className="w-5 text-[10px] font-bold text-[#25548A]">MP</span>
              <div className="relative h-2.5 flex-1 overflow-hidden rounded-full border border-[#2A241E] bg-[#3E352B]">
                <div
                  className="h-full bg-[#3374B8] transition-[width] duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (snap.mp / snap.maxMp) * 100))}%` }}
                />
              </div>
              <span className="font-mono-num w-14 text-right text-[10px] text-[#2A241E]">
                {snap.mp}/{snap.maxMp}
              </span>
            </div>

            {/* EXP bar */}
            <div className="flex items-center gap-1.5">
              <span className="w-5 text-[10px] font-bold text-[#996B19]">XP</span>
              <div className="relative h-2 flex-1 overflow-hidden rounded-full border border-[#2A241E] bg-[#3E352B]">
                <div
                  className="h-full bg-[#E5A32E] transition-[width] duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (snap.exp / Math.max(1, snap.expToNext)) * 100))}%`,
                  }}
                />
              </div>
              <span className="font-mono-num w-14 text-right text-[10px] text-[#6B5A48]">
                {Math.min(100, Math.round((snap.exp / Math.max(1, snap.expToNext)) * 100))}%
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center Active Boss Bar */}
        {snap.boss && snap.boss.active && (
          <div className="rpg-panel pointer-events-none hidden sm:flex items-center gap-3 rounded-2xl px-4 py-2 min-w-[300px]">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border-2 border-[#2A241E]">
              <img
                src={ASSETS.bossPortrait}
                alt="본드래곤"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex-1">
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <span className="text-[#2A241E]">{snap.boss.name}</span>
                <span className="font-mono-num text-[#B83928]">
                  {snap.boss.hp}/{snap.boss.maxHp}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full border-2 border-[#2A241E] bg-[#2D251E]">
                <div
                  className="h-full bg-[#D94A38] transition-[width] duration-100"
                  style={{ width: `${Math.max(0, (snap.boss.hp / snap.boss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Top-Right Compact Quest + Utility Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenInventory}
              className="rpg-btn flex h-10 items-center gap-1.5 rounded-xl bg-[#F4ECD8] px-3 text-xs text-[#2A241E] whitespace-nowrap cursor-pointer hover:bg-[#FFECC4]"
            >
              <Package className="h-4 w-4" />
              가방 [I]
            </button>
            <button
              type="button"
              onClick={onOpenJobs}
              className="rpg-btn flex h-10 items-center gap-1.5 rounded-xl bg-[#F4ECD8] px-3 text-xs text-[#2A241E] whitespace-nowrap cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              직업 [C]
            </button>
            {snap.canFuse && (
              <button
                type="button"
                onClick={onOpenFusion}
                className="rpg-btn flex h-10 items-center gap-1.5 rounded-xl bg-[#E5A32E] px-3 text-xs text-[#2A241E] whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                융합 ({snap.discoveredFusions.length}/10)
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={snap.muted ? '소리 켜기' : '소리 끄기'}
              className="rpg-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4ECD8] text-[#2A241E] cursor-pointer"
            >
              {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label="일시정지"
              className="rpg-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4ECD8] text-[#2A241E] cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          <div className="rpg-panel pointer-events-none rounded-xl px-3 py-1.5 text-right text-xs">
            <div className="text-[#6B5A48]">{snap.zoneName}</div>
            <div className="text-[#2A241E]">
              {snap.quest.title}{' '}
              <span className="font-mono-num text-[#B8432F]">
                ({snap.quest.progress}/{snap.quest.target})
              </span>
            </div>
            {snap.activeJobQuest && (
              <div className="mt-0.5 text-[11px] text-[#8F3A2A]">
                전직: {JOBS[snap.activeJobQuest.jobId].name}{' '}
                <span className="font-mono-num">
                  ({snap.activeJobQuest.progress}/{snap.activeJobQuest.target})
                </span>
              </div>
            )}
            {snap.buffActiveLabel && (
              <div className="mt-0.5 text-[11px] text-[#8F6512]">
                {snap.buffActiveLabel}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transient System Gag Toast */}
      {snap.toast && (
        <div
          key={snap.toast.id}
          className="animate-toast-banner pointer-events-none fixed left-1/2 top-20 z-30 max-w-md rounded-xl border-2 border-[#2A241E] bg-[#F4ECD8] px-4 py-2 text-center text-sm text-[#2A241E] shadow-[0_3px_0_#2A241E]"
        >
          {snap.toast.text}
        </div>
      )}

      {/* Bottom Row: Compact Action Bar & Quick Base Skill Picker */}
      <div className="flex flex-col items-center gap-2">
        {snap.nearbyPrompt && snap.phase === 'PLAYING' && (
          <button
            type="button"
            onClick={onInteract}
            className="rpg-btn pointer-events-auto rounded-xl bg-[#F4ECD8] px-4 py-1.5 text-sm text-[#2A241E] cursor-pointer"
          >
            [F] {snap.nearbyPrompt}
          </button>
        )}

        <div className="rpg-panel pointer-events-auto flex items-center gap-2 rounded-2xl p-2">
          {/* Quick base skill selector [1-4] */}
          <div className="hidden sm:flex items-center gap-1 pr-2 border-r border-[#C9BEA6]">
            {BASE_SKILL_ORDER.map((id, idx) => {
              const sk = BASE_SKILLS[id];
              const unlocked = snap.unlockedSkills.includes(id);
              const active = snap.primarySkill === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectPrimary(id)}
                  title={`${sk.name} (${sk.shortDesc})`}
                  className={`relative flex h-11 w-11 flex-col items-center justify-center rounded-xl border-2 transition-transform cursor-pointer ${
                    active
                      ? 'border-[#2A241E] bg-[#FFE6A3] -translate-y-0.5'
                      : unlocked
                      ? 'border-[#9F917A] bg-[#FFFDF7] hover:border-[#2A241E]'
                      : 'border-[#C9BEA6] bg-[#DFD5BE] opacity-50 cursor-not-allowed'
                  }`}
                >
                  <span style={{ color: unlocked ? sk.color : '#8C8170' }}>
                    <BaseSkillMiniIcon id={id} className="h-5 w-5" />
                  </span>
                  <span className="font-mono-num absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded bg-[#2A241E] text-[9px] text-[#F4ECD8]">
                    {idx + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Primary Action Slot */}
          <div className="relative flex h-12 min-w-[82px] flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] px-2.5">
            <span className="text-[10px] text-[#6B5A48]">[J] 기본</span>
            <span className="text-xs text-[#2A241E] whitespace-nowrap">{primary.name}</span>
            {snap.primaryCooldownPct > 0.02 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#2A241E]/40"
                style={{ height: `${snap.primaryCooldownPct * 100}%` }}
              />
            )}
          </div>

          {/* Signature Fused Skill Slot (exclusive to hidden super_novice) */}
          {snap.canFuse && (
            <button
              type="button"
              onClick={onCastFusion}
              className="rpg-btn relative flex h-12 min-w-[126px] flex-col items-center justify-center overflow-hidden rounded-xl px-3 text-[#FFFDF7] cursor-pointer"
              style={{ backgroundColor: fused.color }}
            >
              <span className="text-[10px] opacity-90">[K/우클릭] 융합</span>
              <span className="text-xs whitespace-nowrap">{fused.name}</span>
              {snap.fusionCooldownPct > 0.02 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#1A140E]/55"
                  style={{ height: `${snap.fusionCooldownPct * 100}%` }}
                />
              )}
            </button>
          )}

          {/* Dash Slot */}
          <button
            type="button"
            onClick={onDash}
            className="rpg-btn relative flex h-12 min-w-[74px] flex-col items-center justify-center overflow-hidden rounded-xl bg-[#E8DEC5] px-2.5 text-[#2A241E] cursor-pointer"
          >
            <span className="text-[10px] text-[#6B5A48]">[Space]</span>
            <span className="text-xs whitespace-nowrap">구르기</span>
            {snap.dashCooldownPct > 0.02 && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#2A241E]/35"
                style={{ height: `${snap.dashCooldownPct * 100}%` }}
              />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
