import { Coins, Compass, Crown, Heart, RefreshCw, Save, Search, ShieldAlert, Sparkles, Trash2, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ADMIN_RESERVED_NAME,
  ANNOUNCEMENT_MAX_LENGTH,
  AdminPlayerRecord,
  ServerConfig,
  adminDeletePlayerAndNickname,
  adminRenamePlayer,
  listAllPlayers,
  saveServerConfig,
} from '../lib/firebase';

interface AdminPanelProps {
  adminUid: string;
  adminEmail: string;
  inGame: boolean;
  serverConfig: ServerConfig;
  onConfigSaved: (next: ServerConfig) => void;
  onPlayersChanged: (updatedUid: string, newNickname: string | null) => void;
  onHealFull: () => void;
  onGrantGold: (amount: number) => void;
  onGrantExp: (amount: number) => void;
  onTeleport: (target: 'village' | 'east_ruins') => void;
  onOpenBossGate: () => void;
  onClose: () => void;
}

type AdminTab = 'server' | 'players' | 'tools';

export function AdminPanel({
  adminUid,
  adminEmail,
  inGame,
  serverConfig,
  onConfigSaved,
  onPlayersChanged,
  onHealFull,
  onGrantGold,
  onGrantExp,
  onTeleport,
  onOpenBossGate,
  onClose,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('server');

  // Server Config state
  const [announcement, setAnnouncement] = useState(serverConfig.announcement);
  const [expRate, setExpRate] = useState(String(serverConfig.expRate));
  const [goldRate, setGoldRate] = useState(String(serverConfig.goldRate));
  const [maintenanceMode, setMaintenanceMode] = useState(serverConfig.maintenanceMode);
  const [savingConfig, setSavingConfig] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  // Players state
  const [players, setPlayers] = useState<AdminPlayerRecord[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const loadPlayers = async () => {
    setLoadingPlayers(true);
    setStatusMsg(null);
    try {
      const list = await listAllPlayers(50);
      setPlayers(list);
    } catch {
      setStatusMsg({ text: '플레이어 목록을 불러오지 못했습니다.', tone: 'err' });
    } finally {
      setLoadingPlayers(false);
    }
  };

  useEffect(() => {
    if (tab === 'players' && players.length === 0) {
      void loadPlayers();
    }
  }, [tab]);

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setStatusMsg(null);
    try {
      const next = await saveServerConfig(adminUid, {
        announcement,
        expRate: Number(expRate) || 1,
        goldRate: Number(goldRate) || 1,
        maintenanceMode,
      });
      setAnnouncement(next.announcement);
      setExpRate(String(next.expRate));
      setGoldRate(String(next.goldRate));
      setMaintenanceMode(next.maintenanceMode);
      onConfigSaved(next);
      setStatusMsg({ text: '서버 설정이 저장되었습니다.', tone: 'ok' });
    } catch {
      setStatusMsg({ text: '서버 설정 저장에 실패했습니다.', tone: 'err' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRename = async (p: AdminPlayerRecord) => {
    setBusyUid(p.uid);
    setStatusMsg(null);
    try {
      const updated = await adminRenamePlayer(p.uid, p.nicknameKey, editName);
      setPlayers((prev) =>
        prev.map((row) =>
          row.uid === p.uid ? { ...row, nickname: updated.nickname, nicknameKey: updated.nicknameKey } : row
        )
      );
      onPlayersChanged(p.uid, updated.nickname);
      setEditingUid(null);
      setEditName('');
      setStatusMsg({ text: `닉네임을 "${updated.nickname}"(으)로 변경했습니다.`, tone: 'ok' });
    } catch (error) {
      if (error instanceof Error && error.message === 'NICKNAME_TAKEN') {
        setStatusMsg({ text: '이미 사용 중인 닉네임입니다.', tone: 'err' });
      } else {
        setStatusMsg({ text: '닉네임 변경에 실패했습니다.', tone: 'err' });
      }
    } finally {
      setBusyUid(null);
    }
  };

  const handleDelete = async (p: AdminPlayerRecord) => {
    setBusyUid(p.uid);
    setStatusMsg(null);
    try {
      await adminDeletePlayerAndNickname(p.uid, p.nicknameKey);
      setPlayers((prev) => prev.filter((row) => row.uid !== p.uid));
      onPlayersChanged(p.uid, null);
      setStatusMsg({ text: `"${p.nickname}" 닉네임과 계정을 해제했습니다.`, tone: 'ok' });
    } catch {
      setStatusMsg({ text: '닉네임 해제에 실패했습니다.', tone: 'err' });
    } finally {
      setBusyUid(null);
    }
  };

  const filtered = players.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return p.nickname.toLowerCase().includes(q) || p.uid.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#181410]/70 p-4 backdrop-blur-[2px]">
      <div className="rpg-panel flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl p-5 sm:p-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b-2 border-[#D2C5AC] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#2A241E] bg-[#C48F2D] text-[#FFFDF7]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#2A241E]">
                관리자 패널 ({ADMIN_RESERVED_NAME})
              </h2>
              <p className="text-xs text-[#6B5A48]">{adminEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rpg-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8DEC5] text-[#2A241E] cursor-pointer hover:bg-[#DFD2B2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('server');
              setStatusMsg(null);
            }}
            className={`rpg-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
              tab === 'server' ? 'bg-[#465B75] text-[#FFF9EE]' : 'bg-[#E8DEC5] text-[#2A241E]'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            서버 설정
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('players');
              setStatusMsg(null);
            }}
            className={`rpg-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
              tab === 'players' ? 'bg-[#465B75] text-[#FFF9EE]' : 'bg-[#E8DEC5] text-[#2A241E]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            유저·닉네임 관리
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('tools');
              setStatusMsg(null);
            }}
            className={`rpg-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold cursor-pointer ${
              tab === 'tools' ? 'bg-[#465B75] text-[#FFF9EE]' : 'bg-[#E8DEC5] text-[#2A241E]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            인게임 도구
          </button>
        </div>

        {statusMsg && (
          <div
            className={`mb-3 rounded-xl border px-3 py-2 text-xs font-bold ${
              statusMsg.tone === 'ok'
                ? 'border-[#3E6B42] bg-[#DCEAD6] text-[#26472A]'
                : 'border-[#B8432F] bg-[#FBE5E1] text-[#8E2B1C]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {/* TAB 1: SERVER CONFIG */}
          {tab === 'server' && (
            <div className="flex flex-col gap-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-[#5C4C3D]">
                  <label htmlFor="admin-announcement">서버 공지사항</label>
                  <span>
                    {announcement.length}/{ANNOUNCEMENT_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="admin-announcement"
                  value={announcement}
                  maxLength={ANNOUNCEMENT_MAX_LENGTH}
                  rows={3}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  placeholder="타이틀 화면에 표시할 공지사항을 입력하세요 (비워두면 숨김)"
                  className="w-full rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] px-3 py-2 text-sm text-[#2A241E] focus:border-[#D94A38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-exp-rate" className="mb-1 block text-xs text-[#5C4C3D]">
                    경험치 배율 (0.5 ~ 10)
                  </label>
                  <input
                    id="admin-exp-rate"
                    type="number"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={expRate}
                    onChange={(e) => setExpRate(e.target.value)}
                    className="h-10 w-full rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] px-3 font-mono-num text-sm text-[#2A241E] focus:border-[#D94A38] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="admin-gold-rate" className="mb-1 block text-xs text-[#5C4C3D]">
                    골드 배율 (0.5 ~ 10)
                  </label>
                  <input
                    id="admin-gold-rate"
                    type="number"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={goldRate}
                    onChange={(e) => setGoldRate(e.target.value)}
                    className="h-10 w-full rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] px-3 font-mono-num text-sm text-[#2A241E] focus:border-[#D94A38] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#C9BEA6] bg-[#FFFDF7] p-3">
                <div>
                  <div className="text-sm font-bold text-[#2A241E]">점검 모드</div>
                  <div className="text-xs text-[#6B5A48]">
                    켜면 관리자만 게임에 접속할 수 있고 일반 유저의 시작이 제한됩니다.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="h-5 w-5 accent-[#D94A38]"
                />
              </label>

              <button
                type="button"
                disabled={savingConfig}
                onClick={() => void handleSaveConfig()}
                className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#D94A38] py-2.5 text-sm font-bold text-[#FFF9EE] cursor-pointer hover:bg-[#E45542] disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingConfig ? '저장 중...' : '서버 설정 저장'}
              </button>
            </div>
          )}

          {/* TAB 2: PLAYERS & NICKNAMES */}
          {tab === 'players' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B5A48]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="닉네임 또는 UID 검색"
                    className="h-10 w-full rounded-xl border-2 border-[#2A241E] bg-[#FFFDF7] pr-3 pl-9 text-sm text-[#2A241E] focus:border-[#D94A38] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={loadingPlayers}
                  onClick={() => void loadPlayers()}
                  className="rpg-btn flex h-10 items-center gap-1 rounded-xl bg-[#E8DEC5] px-3 text-xs font-bold text-[#2A241E] whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingPlayers ? 'animate-spin' : ''}`} />
                  새로고침
                </button>
              </div>

              {loadingPlayers ? (
                <div className="py-8 text-center text-sm text-[#6B5A48]">불러오는 중...</div>
              ) : filtered.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#6B5A48]">등록된 플레이어가 없습니다.</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {filtered.map((p) => (
                    <div
                      key={p.uid}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                          <span>{p.nickname}</span>
                          {p.uid === adminUid && (
                            <span className="rounded bg-[#F8E7B4] px-1.5 py-0.5 text-[10px] font-bold text-[#7A540E]">
                              나
                            </span>
                          )}
                        </div>
                        <div className="truncate font-mono-num text-[11px] text-[#6B5A48]">{p.uid}</div>
                      </div>

                      {editingUid === p.uid ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editName}
                            maxLength={12}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-8 w-28 rounded-lg border border-[#2A241E] bg-white px-2 text-xs text-[#2A241E]"
                          />
                          <button
                            type="button"
                            disabled={busyUid === p.uid || !editName.trim()}
                            onClick={() => void handleRename(p)}
                            className="rpg-btn rounded-lg bg-[#3E6B42] px-2.5 py-1 text-xs text-[#FFF9EE] cursor-pointer disabled:opacity-50"
                          >
                            변경
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUid(null);
                              setEditName('');
                            }}
                            className="rpg-btn rounded-lg bg-[#E8DEC5] px-2 py-1 text-xs text-[#2A241E] cursor-pointer"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyUid === p.uid}
                            onClick={() => {
                              setEditingUid(p.uid);
                              setEditName(p.nickname);
                            }}
                            className="rpg-btn rounded-lg bg-[#E8DEC5] px-2.5 py-1 text-xs font-bold text-[#2A241E] cursor-pointer"
                          >
                            이름 변경
                          </button>
                          <button
                            type="button"
                            disabled={busyUid === p.uid}
                            onClick={() => void handleDelete(p)}
                            className="rpg-btn flex items-center gap-1 rounded-lg bg-[#F4D6D0] px-2.5 py-1 text-xs font-bold text-[#8E2B1C] cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            해제
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: IN-GAME MANAGEMENT TOOLS */}
          {tab === 'tools' && (
            <div className="flex flex-col gap-3">
              {!inGame ? (
                <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-5 text-center text-sm text-[#6B5A48]">
                  게임을 시작한 뒤 사용하면 체력/마나 회복, 자원 지급, 위치 이동 도구를 쓸 수 있습니다.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={onHealFull}
                    className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#DCEAD6] py-3 text-sm font-bold text-[#26472A] cursor-pointer"
                  >
                    <Heart className="h-4 w-4" />
                    HP / MP 전체 회복
                  </button>
                  <button
                    type="button"
                    onClick={() => onGrantGold(500)}
                    className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#FFF3CD] py-3 text-sm font-bold text-[#6E4F0E] cursor-pointer"
                  >
                    <Coins className="h-4 w-4" />
                    +500 G 지급
                  </button>
                  <button
                    type="button"
                    onClick={() => onGrantExp(500)}
                    className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#E3ECF7] py-3 text-sm font-bold text-[#2D4663] cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    +500 EXP 지급
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTeleport('village');
                      onClose();
                    }}
                    className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#E8DEC5] py-3 text-sm font-bold text-[#2A241E] cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    시작의 마을 이동
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTeleport('east_ruins');
                      onClose();
                    }}
                    className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#5C4D5B] py-3 text-sm font-bold text-[#FFF9EE] cursor-pointer"
                  >
                    <Compass className="h-4 w-4" />
                    깊은 돌골짜기 입구 이동
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenBossGate();
                      onClose();
                    }}
                    className="rpg-btn flex items-center justify-center gap-2 rounded-xl bg-[#3D6C7C] py-3 text-sm font-bold text-[#FFF9EE] cursor-pointer"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    봉인된 석문 열기 (테스트)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
