import { HudSnapshot } from '../game/types';

interface EndModalProps {
  snap: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onReturnTitle: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function EndModal({
  snap,
  onResume,
  onRestart,
  onContinueEndless,
  onReturnTitle,
}: EndModalProps) {
  const isPause = snap.phase === 'PAUSED';
  const isVictory = snap.phase === 'VICTORY';

  const title = isPause
    ? '잠시 쉬는 중'
    : isVictory
    ? '본드래곤 토벌 완료!'
    : '환장하게 쓰러졌다…';

  const subtitle = isPause
    ? `"${snap.calledName}"님, 커피 한 잔 하고 오시겠습니까?`
    : isVictory
    ? `"${snap.calledName}"님의 엉터리 융합 스킬이 칼슘 드래곤을 이겼습니다!`
    : `"${snap.calledName}"님이 시작의 마을 바닥과 친구가 되었습니다.`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1D1813]/72 p-4">
      <div className="rpg-panel animate-pop-in w-full max-w-md rounded-2xl p-6 text-center">
        <h2
          className={`font-display mb-2 text-3xl ${
            isVictory ? 'text-[#C27B16]' : isPause ? 'text-[#2A241E]' : 'text-[#B83928]'
          }`}
        >
          {title}
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-[#5C4C3D]">{subtitle}</p>

        <div className="mb-6 grid grid-cols-2 gap-2.5 rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] p-3.5 text-sm">
          <div>
            <div className="text-[11px] text-[#7A6652]">도달 레벨</div>
            <div className="font-mono-num text-lg font-bold text-[#2A241E]">
              Lv.{snap.level}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#7A6652]">처치 수</div>
            <div className="font-mono-num text-lg font-bold text-[#2A241E]">{snap.kills}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#7A6652]">발견한 융합</div>
            <div className="font-mono-num text-lg font-bold text-[#2A241E]">
              {snap.discoveredFusions.length}/10
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#7A6652]">플레이 시간</div>
            <div className="font-mono-num text-lg font-bold text-[#2A241E]">
              {formatTime(snap.elapsedSec)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isPause && (
            <button
              type="button"
              onClick={onResume}
              className="rpg-btn w-full rounded-xl bg-[#3D9B62] py-2.5 text-base text-[#FFFDF7] cursor-pointer"
            >
              계속하기
            </button>
          )}
          {isVictory && (
            <button
              type="button"
              onClick={onContinueEndless}
              className="rpg-btn w-full rounded-xl bg-[#E5A32E] py-2.5 text-base text-[#2A241E] cursor-pointer"
            >
              무한 환장 모드 (Lv.50 도전)
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="rpg-btn w-full rounded-xl bg-[#D94A38] py-2.5 text-base text-[#FFF9EE] cursor-pointer"
          >
            다시 시작
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="rpg-btn w-full rounded-xl bg-[#E8DEC5] py-2 text-sm text-[#2A241E] cursor-pointer"
          >
            타이틀 화면으로
          </button>
        </div>
      </div>
    </div>
  );
}
