import { Crown, Lock, LogIn, LogOut, Search, Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from '../game/worldData';

export type NicknameCheckStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available'; name: string }
  | { state: 'taken'; message: string }
  | { state: 'error'; message: string };

interface TitleScreenProps {
  nickname: string;
  nicknameLocked: boolean;
  authReady: boolean;
  userEmail: string | null;
  isAdmin: boolean;
  maintenanceMode: boolean;
  announcement: string;
  isBusy: boolean;
  authError: string | null;
  checkStatus: NicknameCheckStatus;
  bestLevel: number;
  bossDefeatedCount: number;
  muted: boolean;
  onChangeNickname: (val: string) => void;
  onCheckNickname: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
  onStart: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  nickname,
  nicknameLocked,
  authReady,
  userEmail,
  isAdmin,
  maintenanceMode,
  announcement,
  isBusy,
  authError,
  checkStatus,
  bestLevel,
  bossDefeatedCount,
  muted,
  onChangeNickname,
  onCheckNickname,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onStart,
  onToggleMute,
}: TitleScreenProps) {
  const isSignedIn = Boolean(userEmail);
  const blockedByMaintenance = maintenanceMode && !isAdmin;
  const canStart =
    authReady &&
    isSignedIn &&
    !isBusy &&
    !blockedByMaintenance &&
    (nicknameLocked || nickname.trim().length > 0);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#5D7C4D]">
      {/* Illustrated Key-Art Backdrop with slow ambient camera pan */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={ASSETS.titleBackdrop}
          alt="환장 온라인 시작의 마을"
          referrerPolicy="no-referrer"
          className="animate-title-pan h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1F1A14]/76 via-[#1F1A14]/38 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1F1A14]/65 to-transparent" />
      </div>

      {/* Top right controls: Admin button (admin only) + Mute */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="rpg-btn flex h-11 items-center gap-1.5 rounded-xl bg-[#C48F2D] px-3.5 text-sm font-bold text-[#FFFDF7] cursor-pointer hover:bg-[#D49C35]"
          >
            <Crown className="h-4 w-4" />
            관리자
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '소리 켜기' : '소리 끄기'}
          className="rpg-btn flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4ECD8] text-[#2A241E] cursor-pointer"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Main Left-Side Lockup over calm negative space */}
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col justify-center px-8 sm:px-14">
        <p className="mb-2 text-sm tracking-wide text-[#FFE9B8] drop-shadow-[0_2px_0_rgba(26,20,14,0.9)]">
          2D 판타지 액션 RPG · 모험과 전직
        </p>

        {/* Bespoke inline SVG Title Lockup */}
        <div className="mb-3 max-w-[440px]">
          <svg
            viewBox="0 0 460 112"
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label="환장 온라인"
          >
            <text
              x="4"
              y="84"
              fontFamily="'Bagel Fat One', 'Jua', sans-serif"
              fontSize="78"
              fill="#2A241E"
              stroke="#2A241E"
              strokeWidth="14"
              strokeLinejoin="round"
            >
              환장 온라인
            </text>
            <text
              x="4"
              y="78"
              fontFamily="'Bagel Fat One', 'Jua', sans-serif"
              fontSize="78"
              fill="#F8E7B4"
              stroke="#2A241E"
              strokeWidth="9"
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              환장 온라인
            </text>
          </svg>
        </div>

        <p className="mb-4 max-w-md text-sm sm:text-base leading-relaxed text-[#F7F1E2] drop-shadow-[0_2px_0_rgba(26,20,14,0.8)]">
          원하는 이름으로 모험을 떠나고, 여관·잡화점·교관들을 찾아 Lv.5부터 전직 퀘스트에 도전하세요.
        </p>

        {announcement.trim().length > 0 && (
          <div className="mb-4 max-w-md rounded-xl border-2 border-[#C48F2D] bg-[#FFF6DE]/95 px-3.5 py-2 text-xs font-bold leading-relaxed text-[#5C410C]">
            [공지] {announcement}
          </div>
        )}

        {/* Compact Setup Card: Auth & Unique Permanent Nickname */}
        <div className="rpg-panel mb-5 flex max-w-md flex-col gap-2.5 rounded-2xl p-4">
          {!authReady ? (
            <div className="py-2 text-center text-sm text-[#5C4C3D]">계정 상태 확인 중...</div>
          ) : !isSignedIn ? (
            <>
              <p className="text-xs leading-relaxed text-[#5C4C3D]">
                중복 없는 고유 닉네임 등록과 온라인 연동을 위해 Google 계정 로그인이 필요합니다.
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={onSignIn}
                className="rpg-btn flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#465B75] px-4 text-sm font-bold text-[#FFF9EE] cursor-pointer hover:bg-[#536B88] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {isBusy ? '로그인 중...' : 'Google 로그인'}
              </button>
              {authError && <p className="text-xs font-bold text-[#B8432F]">{authError}</p>}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B5A48]">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="character-name-input">캐릭터 이름</label>
                  {isAdmin && (
                    <span className="flex items-center gap-0.5 rounded bg-[#F8E7B4] px-1.5 py-0.5 text-[10px] font-bold text-[#7A540E]">
                      <Crown className="h-2.5 w-2.5" />
                      관리자
                    </span>
                  )}
                </div>
                <span
                  className={
                    nicknameLocked ? 'flex items-center gap-1 font-bold text-[#9C4B38]' : ''
                  }
                >
                  {nicknameLocked ? (
                    <>
                      <Lock className="h-3 w-3" />
                      변경 불가
                    </>
                  ) : (
                    '중복 불가 · 확정 후 변경 불가'
                  )}
                </span>
              </div>

              {nicknameLocked ? (
                <div className="flex h-11 w-full items-center gap-2 rounded-xl border-2 border-[#2A241E]/60 bg-[#E9E0CC] px-3.5 text-base font-bold text-[#2A241E]">
                  <Lock className="h-4 w-4 text-[#6B5A48]" />
                  <span>{nickname}</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      id="character-name-input"
                      type="text"
                      value={nickname}
                      maxLength={12}
                      disabled={isBusy}
                      placeholder="이름을 입력하세요"
                      onChange={(e) => onChangeNickname(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && canStart) onStart();
                      }}
                      aria-label="캐릭터 이름"
                      className="h-11 flex-1 rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] px-3.5 text-base text-[#2A241E] focus:border-[#D94A38] focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={isBusy || nickname.trim().length === 0}
                      onClick={onCheckNickname}
                      className="rpg-btn flex h-11 items-center gap-1 rounded-xl bg-[#E8DEC5] px-3 text-xs font-bold text-[#2A241E] whitespace-nowrap cursor-pointer hover:bg-[#DFD2B2] disabled:opacity-50"
                    >
                      <Search className="h-3.5 w-3.5" />
                      중복 확인
                    </button>
                  </div>

                  {checkStatus.state === 'checking' && (
                    <p className="text-xs text-[#6B5A48]">닉네임 중복 확인 중...</p>
                  )}
                  {checkStatus.state === 'available' && (
                    <p className="text-xs font-bold text-[#3E6B42]">
                      &quot;{checkStatus.name}&quot; 사용 가능한 닉네임입니다.
                    </p>
                  )}
                  {(checkStatus.state === 'taken' || checkStatus.state === 'error') && (
                    <p className="text-xs font-bold text-[#B8432F]">{checkStatus.message}</p>
                  )}
                </>
              )}

              {blockedByMaintenance && (
                <p className="text-xs font-bold text-[#B8432F]">현재 서버 점검 중입니다.</p>
              )}

              <div className="flex items-center justify-between pt-0.5 text-[11px] text-[#6B5A48]">
                <span className="truncate">{userEmail}</span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onSignOut}
                  className="ml-2 flex shrink-0 items-center gap-1 font-bold text-[#5C4C3D] underline decoration-dotted underline-offset-2 cursor-pointer hover:text-[#2A241E]"
                >
                  <LogOut className="h-3 w-3" />
                  로그아웃
                </button>
              </div>
              {authError && <p className="text-xs font-bold text-[#B8432F]">{authError}</p>}
            </>
          )}
        </div>

        {/* Primary Start CTA */}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={!canStart}
            onClick={onStart}
            className="rpg-btn rounded-2xl bg-[#D94A38] px-10 py-3.5 text-2xl text-[#FFF9EE] whitespace-nowrap cursor-pointer hover:bg-[#E45542] disabled:cursor-not-allowed disabled:bg-[#8E7C6B] disabled:opacity-75"
          >
            {blockedByMaintenance ? '점검 중' : isBusy && isSignedIn ? '등록 중...' : '게임 시작'}
          </button>
          {(bestLevel > 1 || bossDefeatedCount > 0) && (
            <div className="text-sm text-[#F4ECD8] drop-shadow-[0_2px_0_rgba(26,20,14,0.85)] font-mono-num">
              최고 Lv.{bestLevel}
              {bossDefeatedCount > 0 ? ` · 보스 처치 ${bossDefeatedCount}회` : ''}
            </div>
          )}
        </div>
      </div>

      {/* Single flat control-hint line at bottom */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 text-center text-sm tracking-wide text-[#F4ECD8]/95 drop-shadow-[0_2px_0_rgba(26,20,14,0.9)]">
        WASD 이동 · 마우스/J 기본 공격 · Space 구르기 · C 직업 · F 대화·입장
      </div>
    </div>
  );
}
