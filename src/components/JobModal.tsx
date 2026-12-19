import { Check, Lock, Sparkles, X } from 'lucide-react';
import { ActiveJobQuest, JobId } from '../game/types';
import { JOB_NPC_LOCATION_HINTS, JOBS, NORMAL_JOB_IDS } from '../game/worldData';

const SECRET_OPTIONAL_JOB_IDS: JobId[] = [
  'spellblade',
  'gukbap_alchemist',
  'king_novice',
  'calcium_breaker',
];

interface JobModalProps {
  level: number;
  currentJobId: JobId;
  unlockedJobs: JobId[];
  experiencedJobs: JobId[];
  activeJobQuest: ActiveJobQuest | null;
  onSelectJob: (id: JobId) => void;
  onAbandonQuest: () => void;
  onAbandonJob: () => void;
  onClose: () => void;
}

export function JobModal({
  level,
  currentJobId,
  unlockedJobs,
  experiencedJobs,
  activeJobQuest,
  onSelectJob,
  onAbandonQuest,
  onAbandonJob,
  onClose,
}: JobModalProps) {
  const current = JOBS[currentJobId];
  const canChangeJob = level >= 5;
  const superNoviceUnlocked = unlockedJobs.includes('super_novice');
  const discoveredSecrets = SECRET_OPTIONAL_JOB_IDS.filter((id) => unlockedJobs.includes(id));

  const renderNormalCard = (id: JobId) => {
    const job = JOBS[id];
    const unlocked = unlockedJobs.includes(id);
    const active = currentJobId === id;
    const experienced = experiencedJobs.includes(id);
    const questActive = activeJobQuest?.jobId === id;
    const questPct =
      questActive && activeJobQuest
        ? Math.min(100, Math.round((activeJobQuest.progress / Math.max(1, activeJobQuest.target)) * 100))
        : 0;

    return (
      <div
        key={id}
        className={`flex flex-col justify-between rounded-xl border-2 p-3 text-left ${
          active
            ? 'border-[#2A241E] bg-[#FFE6A3]'
            : unlocked
            ? 'border-[#C9BEA6] bg-[#FFFDF7]'
            : questActive
            ? 'border-[#B8432F] bg-[#FFF3DF]'
            : 'border-[#D8CEB6] bg-[#EDE5D2]'
        }`}
      >
        <div>
          <div className="mb-1 flex w-full items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-sm text-[#2A241E]">
              {!unlocked && !questActive && <Lock className="h-3.5 w-3.5 shrink-0 text-[#7A6A57]" />}
              <span>{job.name}</span>
            </span>
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#2A241E]"
              style={{ backgroundColor: job.accent }}
              aria-hidden="true"
            />
          </div>
          <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[#7A6652]">
            <span>{job.role}</span>
            {experienced && (
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-[#4D7C3E]">
                <Check className="h-3 w-3" />
                경험함
              </span>
            )}
          </div>
          <p className="mb-2 text-[11px] leading-snug text-[#4F4133]">
            {unlocked ? job.desc : job.quest ? `전직 퀘스트: ${job.quest.title}` : job.desc}
          </p>

          {questActive && activeJobQuest && (
            <div className="mb-2">
              <div className="mb-1 flex justify-between text-[10px] text-[#8F3A2A] font-mono-num">
                <span>진행 중</span>
                <span>
                  {activeJobQuest.progress}/{activeJobQuest.target}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full border border-[#2A241E] bg-[#3E352B]">
                <div
                  className="h-full bg-[#D94A38] transition-[width] duration-150"
                  style={{ width: `${questPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="pt-1">
          {active ? (
            <div className="w-full rounded-lg border border-[#2A241E]/30 bg-[#F2CF70] py-1.5 text-center text-[11px] font-bold text-[#2A241E]">
              현재 직업
            </div>
          ) : unlocked ? (
            <button
              type="button"
              disabled={!canChangeJob}
              onClick={() => onSelectJob(id)}
              className={`rpg-btn w-full rounded-lg py-1.5 text-[11px] whitespace-nowrap cursor-pointer ${
                canChangeJob
                  ? 'bg-[#2A241E] text-[#FFF9EE] hover:bg-[#3F352B]'
                  : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
              }`}
            >
              {canChangeJob ? '전직하기' : 'Lv.5 필요'}
            </button>
          ) : questActive ? (
            <button
              type="button"
              onClick={onAbandonQuest}
              className="rpg-btn w-full rounded-lg bg-[#E8DEC5] py-1.5 text-[11px] text-[#8F3A2A] whitespace-nowrap cursor-pointer hover:bg-[#DFD0B0]"
            >
              퀘스트 포기
            </button>
          ) : (
            <div className="w-full rounded-lg border border-[#C9BEA6] bg-[#E3DAC6] px-2 py-1.5 text-center text-[10px] leading-tight text-[#5C4C3D]">
              {canChangeJob ? `${JOB_NPC_LOCATION_HINTS[id]} 교관 방문` : 'Lv.5 · 교관 방문'}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSpecialCard = (id: JobId) => {
    const job = JOBS[id];
    const active = currentJobId === id;

    return (
      <div
        key={id}
        className={`flex flex-col justify-between rounded-xl border-2 p-3 text-left ${
          active ? 'border-[#2A241E] bg-[#FFE6A3]' : 'border-[#B8892D] bg-[#FFF8E6]'
        }`}
      >
        <div>
          <div className="mb-1 flex w-full items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-sm text-[#2A241E]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#B8892D]" />
              <span>{job.name}</span>
            </span>
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#2A241E]"
              style={{ backgroundColor: job.accent }}
              aria-hidden="true"
            />
          </div>
          <div className="mb-1 text-[11px] text-[#8F6512]">{job.role}</div>
          <p className="mb-2 text-[11px] leading-snug text-[#4F4133]">{job.desc}</p>
        </div>

        <div className="pt-1">
          {active ? (
            <div className="w-full rounded-lg border border-[#2A241E]/30 bg-[#F2CF70] py-1.5 text-center text-[11px] font-bold text-[#2A241E]">
              현재 직업
            </div>
          ) : (
            <button
              type="button"
              disabled={!canChangeJob}
              onClick={() => onSelectJob(id)}
              className={`rpg-btn w-full rounded-lg py-1.5 text-[11px] whitespace-nowrap cursor-pointer ${
                canChangeJob
                  ? 'bg-[#B8892D] text-[#FFF9EE] hover:bg-[#C99634]'
                  : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
              }`}
            >
              {canChangeJob ? '전직하기' : 'Lv.5 필요'}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1D1813]/72 p-4">
      <div className="rpg-panel animate-pop-in max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#CFC3A8] pb-3">
          <div>
            <h2 className="font-display text-2xl text-[#2A241E]">직업 및 전직 퀘스트</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B5A48]">
              <span>
                현재 직업:{' '}
                <strong style={{ color: current.accent }}>{current.name}</strong> · {current.role}
              </span>
              {currentJobId !== 'novice' && (
                <button
                  type="button"
                  onClick={onAbandonJob}
                  className="rpg-btn rounded-lg bg-[#E8DEC5] px-2.5 py-0.5 text-[11px] text-[#8F3A2A] whitespace-nowrap cursor-pointer hover:bg-[#DFD0B0]"
                >
                  직업 포기
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rpg-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8DEC5] text-[#2A241E] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Lv.5 Gate Banner */}
        {!canChangeJob && (
          <div className="mb-4 rounded-xl border-2 border-[#C9BEA6] bg-[#EDE5D2] px-4 py-3 text-xs sm:text-sm text-[#4A3B2C]">
            Lv.5부터 직업을 선택하고 전직 퀘스트를 받을 수 있습니다 · 현재{' '}
            <span className="font-mono-num font-bold text-[#9C4B38]">Lv.{level}</span> (Lv.5까지{' '}
            <span className="font-mono-num font-bold">{5 - level}</span>레벨 남음)
          </div>
        )}

        {/* Active Job Quest Tracker */}
        {activeJobQuest && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#B8432F] bg-[#FFF3DF] px-4 py-3">
            <div className="min-w-[200px] flex-1">
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <span className="font-bold text-[#8F3A2A]">
                  진행 중인 전직 퀘스트: {JOBS[activeJobQuest.jobId].name}
                </span>
                <span className="font-mono-num text-[#8F3A2A]">
                  {activeJobQuest.progress}/{activeJobQuest.target}
                </span>
              </div>
              <p className="mb-1.5 text-xs text-[#4F4133]">{activeJobQuest.title}</p>
              <div className="h-2 overflow-hidden rounded-full border border-[#2A241E] bg-[#3E352B]">
                <div
                  className="h-full bg-[#D94A38] transition-[width] duration-150"
                  style={{
                    width: `${Math.min(100, (activeJobQuest.progress / Math.max(1, activeJobQuest.target)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={onAbandonQuest}
              className="rpg-btn shrink-0 rounded-lg bg-[#E8DEC5] px-3 py-1.5 text-xs text-[#8F3A2A] whitespace-nowrap cursor-pointer"
            >
              퀘스트 포기
            </button>
          </div>
        )}

        {/* Super Novice prompt ONLY appears once all 12 normal jobs have been experienced */}
        {superNoviceUnlocked && (
          <div className="mb-5">
            <div className="mb-2 text-xs font-bold text-[#9C4B38]">
              모든 일반 직업을 경험한 모험가에게 열린 직업
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {renderSpecialCard('super_novice')}
            </div>
          </div>
        )}

        {/* 12 Normal Classic RPG Jobs */}
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-[#4A3B2C]">일반 직업 ({NORMAL_JOB_IDS.length}종)</span>
            <span className="text-[#6B5A48]">퀘스트를 완료해 해금한 직업은 언제든 다시 전직 가능</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {NORMAL_JOB_IDS.map(renderNormalCard)}
          </div>
        </div>

        {/* Unexpected optional jobs: rendered ONLY if already accidentally discovered */}
        {discoveredSecrets.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 text-xs font-bold text-[#8F6512]">뜻밖의 전직</div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {discoveredSecrets.map(renderSpecialCard)}
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn rounded-xl bg-[#D94A38] px-6 py-2 text-sm text-[#FFF9EE] cursor-pointer"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
