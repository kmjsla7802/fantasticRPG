import { X } from 'lucide-react';
import { BaseSkillId, FusionKey } from '../game/types';
import {
  ALL_FUSION_KEYS,
  BASE_SKILLS,
  BASE_SKILL_ORDER,
  FUSED_SKILLS,
  getFusionKey,
} from '../game/worldData';
import { BaseSkillMiniIcon } from './SkillIcon';

interface SkillFusionModalProps {
  unlockedSkills: BaseSkillId[];
  slotA: BaseSkillId;
  slotB: BaseSkillId;
  discoveredFusions: FusionKey[];
  onSetSlots: (a: BaseSkillId, b: BaseSkillId) => void;
  onClose: () => void;
}

export function SkillFusionModal({
  unlockedSkills,
  slotA,
  slotB,
  discoveredFusions,
  onSetSlots,
  onClose,
}: SkillFusionModalProps) {
  const activeKey = getFusionKey(slotA, slotB);
  const fused = FUSED_SKILLS[activeKey];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1D1813]/70 p-4">
      <div className="rpg-panel animate-pop-in max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#CFC3A8] pb-3">
          <div>
            <h2 className="font-display text-2xl text-[#2A241E]">초초보자 스킬 융합</h2>
            <p className="text-xs text-[#6B5A48]">
              기초 스킬 2개를 섞어 [K] / 우클릭 전용 융합 기술을 만드세요. · 발견{' '}
              <span className="font-mono-num font-bold text-[#9C4B38]">
                {discoveredFusions.length}/10
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rpg-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8DEC5] text-[#2A241E] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active Fusion Picker */}
        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] p-4">
            <div className="mb-2 text-xs text-[#6B5A48]">재료 A 선택</div>
            <div className="mb-4 grid grid-cols-4 gap-2">
              {BASE_SKILL_ORDER.map((id) => {
                const sk = BASE_SKILLS[id];
                const unlocked = unlockedSkills.includes(id);
                const selected = slotA === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSetSlots(id, slotB)}
                    className={`flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 text-xs transition-transform cursor-pointer ${
                      selected
                        ? 'border-[#2A241E] bg-[#FFE6A3] -translate-y-0.5'
                        : unlocked
                        ? 'border-[#CFC3A8] bg-[#F8F3E6] hover:border-[#2A241E]'
                        : 'border-[#DDD4BE] bg-[#E8E0CC] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span style={{ color: unlocked ? sk.color : '#8C8170' }}>
                      <BaseSkillMiniIcon id={id} className="h-5 w-5" />
                    </span>
                    <span className="text-[#2A241E]">{unlocked ? sk.name : '잠김'}</span>
                  </button>
                );
              })}
            </div>

            <div className="mb-2 text-xs text-[#6B5A48]">재료 B 선택</div>
            <div className="grid grid-cols-4 gap-2">
              {BASE_SKILL_ORDER.map((id) => {
                const sk = BASE_SKILLS[id];
                const unlocked = unlockedSkills.includes(id);
                const selected = slotB === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSetSlots(slotA, id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 text-xs transition-transform cursor-pointer ${
                      selected
                        ? 'border-[#2A241E] bg-[#FFE6A3] -translate-y-0.5'
                        : unlocked
                        ? 'border-[#CFC3A8] bg-[#F8F3E6] hover:border-[#2A241E]'
                        : 'border-[#DDD4BE] bg-[#E8E0CC] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span style={{ color: unlocked ? sk.color : '#8C8170' }}>
                      <BaseSkillMiniIcon id={id} className="h-5 w-5" />
                    </span>
                    <span className="text-[#2A241E]">{unlocked ? sk.name : '잠김'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview Result */}
          <div
            className="flex flex-col justify-between rounded-xl border-2 border-[#2A241E] p-4 text-[#FFFDF7]"
            style={{ backgroundColor: fused.color }}
          >
            <div>
              <div className="mb-1 text-xs opacity-90">
                현재 장착된 융합 스킬 · {fused.subtitle}
              </div>
              <h3 className="font-display mb-2 text-2xl">{fused.name}</h3>
              <p className="text-sm leading-relaxed opacity-95">{fused.desc}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/25 pt-2.5 text-xs font-mono-num">
              <span>MP {fused.mpCost}</span>
              <span>재사용 {fused.cooldown.toFixed(1)}초</span>
              <span>위력 x{fused.damageMult.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* Codex Grid (10 Fusion Recipes) */}
        <div className="mb-2 text-xs text-[#6B5A48]">융합 도감 (클릭해서 바로 장착)</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ALL_FUSION_KEYS.map((key) => {
            const def = FUSED_SKILLS[key];
            const found = discoveredFusions.includes(key);
            const canEquip =
              unlockedSkills.includes(def.ingredients[0]) &&
              unlockedSkills.includes(def.ingredients[1]);
            const isCurrent = key === activeKey;
            return (
              <button
                key={key}
                type="button"
                disabled={!canEquip}
                onClick={() => onSetSlots(def.ingredients[0], def.ingredients[1])}
                className={`rounded-xl border-2 p-2 text-left transition-transform cursor-pointer ${
                  isCurrent
                    ? 'border-[#2A241E] bg-[#FFE6A3]'
                    : canEquip
                    ? 'border-[#C9BEA6] bg-[#FFFDF7] hover:border-[#2A241E]'
                    : 'border-[#DDD4BE] bg-[#E8E0CC] opacity-55 cursor-not-allowed'
                }`}
              >
                <div className="truncate text-xs text-[#2A241E]">
                  {found || canEquip ? def.name : '???'}
                </div>
                <div className="truncate text-[10px] text-[#6B5A48]">{def.subtitle}</div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn rounded-xl bg-[#D94A38] px-6 py-2 text-sm text-[#FFF9EE] cursor-pointer"
          >
            전투로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}
