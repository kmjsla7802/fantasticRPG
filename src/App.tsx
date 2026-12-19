/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from 'firebase/auth';
import { Crown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BuildingModal } from './components/BuildingModal';
import { DialogueModal } from './components/DialogueModal';
import { EndModal } from './components/EndModal';
import { HudOverlay } from './components/HudOverlay';
import { InventoryModal } from './components/InventoryModal';
import { JobModal } from './components/JobModal';
import { SkillFusionModal } from './components/SkillFusionModal';
import { NicknameCheckStatus, TitleScreen } from './components/TitleScreen';
import { HwanjangGameEngine } from './game/engine';
import { HudSnapshot } from './game/types';
import {
  ADMIN_RESERVED_NAME,
  DEFAULT_SERVER_CONFIG,
  ServerConfig,
  checkNicknameAvailable,
  isUserAdmin,
  loadPlayerProfile,
  loadServerConfig,
  reserveNicknameAtomically,
  signInWithGoogle,
  signOutPlayer,
  subscribeAuth,
} from './lib/firebase';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HwanjangGameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [serverConfig, setServerConfig] = useState<ServerConfig>(DEFAULT_SERVER_CONFIG);
  const [isBusy, setIsBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkStatus, setCheckStatus] = useState<NicknameCheckStatus>({ state: 'idle' });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new HwanjangGameEngine(canvas, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAuth((nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      setCheckStatus({ state: 'idle' });
      setAdminOpen(false);

      if (!nextUser) {
        setIsAdmin(false);
        setServerConfig(DEFAULT_SERVER_CONFIG);
        engineRef.current?.setServerRates(1, 1);
        engineRef.current?.syncAccountNickname('', false);
        setAuthReady(true);
        return;
      }

      void (async () => {
        setIsBusy(true);
        try {
          const [adminStatus, profile, cfg] = await Promise.all([
            isUserAdmin(nextUser),
            loadPlayerProfile(nextUser.uid),
            loadServerConfig(),
          ]);
          setIsAdmin(adminStatus);
          setServerConfig(cfg);
          engineRef.current?.setServerRates(cfg.expRate, cfg.goldRate);

          if (profile) {
            engineRef.current?.syncAccountNickname(profile.nickname, true);
          } else {
            engineRef.current?.syncAccountNickname(adminStatus ? ADMIN_RESERVED_NAME : '', false);
          }
        } catch {
          setAuthError('계정 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.');
        } finally {
          setIsBusy(false);
          setAuthReady(true);
        }
      })();
    });

    return unsubscribe;
  }, []);

  const engine = engineRef.current;

  const handleSignIn = async () => {
    setAuthError(null);
    setIsBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Google 로그인에 실패했습니다. 팝업 차단 여부를 확인하고 다시 시도해주세요.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setCheckStatus({ state: 'idle' });
    setAdminOpen(false);
    setIsBusy(true);
    try {
      await signOutPlayer();
    } catch {
      setAuthError('로그아웃 중 오류가 발생했습니다.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckNickname = async () => {
    if (!snap || !user) return;
    setCheckStatus({ state: 'checking' });
    setAuthError(null);
    try {
      const res = await checkNicknameAvailable(snap.nickname, isAdmin);
      if (res.available) {
        setCheckStatus({ state: 'available', name: res.displayName });
      } else {
        setCheckStatus({
          state: 'taken',
          message: res.error || '이미 사용 중인 닉네임입니다.',
        });
      }
    } catch {
      setCheckStatus({
        state: 'error',
        message: '중복 확인 중 오류가 발생했습니다. 다시 시도해주세요.',
      });
    }
  };

  const handleStart = async () => {
    if (!engine || !snap || !user) return;
    if (serverConfig.maintenanceMode && !isAdmin) return;
    setAuthError(null);

    if (snap.nicknameLocked) {
      engine.startGame(false);
      return;
    }

    setIsBusy(true);
    setCheckStatus({ state: 'checking' });
    try {
      const reserved = await reserveNicknameAtomically(user.uid, snap.nickname, isAdmin);
      engine.syncAccountNickname(reserved.nickname, true);
      setCheckStatus({ state: 'idle' });
      engine.startGame(false);
    } catch (error) {
      if (error instanceof Error && error.message === 'NICKNAME_TAKEN') {
        setCheckStatus({
          state: 'taken',
          message: '이미 사용 중인 닉네임입니다. 다른 이름을 입력해주세요.',
        });
      } else if (error instanceof Error && error.message.includes('닉네임')) {
        setCheckStatus({ state: 'error', message: error.message });
      } else {
        setCheckStatus({
          state: 'error',
          message: '닉네임 등록에 실패했습니다. 잠시 후 다시 시도해주세요.',
        });
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#23201B]">
      {/* Isolated full-viewport Canvas container */}
      <div className="absolute inset-0">
        <canvas
          ref={canvasRef}
          className="rpg-cursor block h-full w-full touch-none"
        />
      </div>

      {/* Title Screen */}
      {snap && snap.phase === 'TITLE' && engine && (
        <div className="absolute inset-0 z-20">
          <TitleScreen
            nickname={snap.nickname}
            nicknameLocked={snap.nicknameLocked}
            authReady={authReady}
            userEmail={user?.email ?? null}
            isAdmin={isAdmin}
            maintenanceMode={serverConfig.maintenanceMode}
            announcement={serverConfig.announcement}
            isBusy={isBusy}
            authError={authError}
            checkStatus={checkStatus}
            bestLevel={snap.bestLevel}
            bossDefeatedCount={snap.bossDefeatedCount}
            muted={snap.muted}
            onChangeNickname={(val) => {
              setCheckStatus({ state: 'idle' });
              engine.setNickname(val);
            }}
            onCheckNickname={() => {
              void handleCheckNickname();
            }}
            onSignIn={() => {
              void handleSignIn();
            }}
            onSignOut={() => {
              void handleSignOut();
            }}
            onOpenAdmin={() => setAdminOpen(true)}
            onStart={() => {
              void handleStart();
            }}
            onToggleMute={() => engine.toggleMute()}
          />
        </div>
      )}

      {/* Active Play Low-Occlusion HUD */}
      {snap && snap.phase !== 'TITLE' && engine && (
        <HudOverlay
          snap={snap}
          onSelectPrimary={(id) => engine.setPrimarySkill(id)}
          onOpenFusion={() => engine.openFusionMenu()}
          onOpenJobs={() => engine.openJobMenu()}
          onOpenInventory={() => engine.openInventory()}
          onTogglePause={() => engine.togglePause()}
          onToggleMute={() => engine.toggleMute()}
          onCastFusion={() => engine.triggerFusionCast()}
          onDash={() => engine.triggerDash()}
          onInteract={() => engine.triggerInteract()}
        />
      )}

      {/* Discreet floating Admin button during active gameplay (admin only) */}
      {snap && snap.phase === 'PLAYING' && isAdmin && user && (
        <button
          type="button"
          onClick={() => setAdminOpen(true)}
          className="rpg-btn fixed bottom-4 left-4 z-30 flex items-center gap-1.5 rounded-xl bg-[#C48F2D] px-3 py-1.5 text-xs font-bold text-[#FFFDF7] cursor-pointer hover:bg-[#D49C35]"
        >
          <Crown className="h-3.5 w-3.5" />
          관리자
        </button>
      )}

      {/* NPC Dialogue */}
      {snap && snap.phase === 'DIALOGUE' && snap.dialogue && engine && (
        <DialogueModal
          dialogue={snap.dialogue}
          onAction={(act) => engine.triggerDialogueAction(act)}
        />
      )}

      {/* Enterable Village Building Modal (Inn, General Store, Lv.10 Guild Hall) */}
      {snap && snap.phase === 'BUILDING_MENU' && snap.activeBuilding && engine && (
        <BuildingModal
          buildingId={snap.activeBuilding}
          level={snap.level}
          hp={snap.hp}
          maxHp={snap.maxHp}
          mp={snap.mp}
          maxMp={snap.maxMp}
          gold={snap.gold}
          kills={snap.kills}
          bossDefeatedCount={snap.bossDefeatedCount}
          bossDiscovered={snap.bossDiscovered}
          unlockedSkills={snap.unlockedSkills}
          experiencedJobs={snap.experiencedJobs}
          guildBountyActive={snap.guildBountyActive}
          inventory={snap.inventory}
          onRestInn={(tier) => engine.restAtInn(tier)}
          onBuyShopItem={(itemId) => engine.buyShopItem(itemId)}
          onSellShopItem={(itemId, count) => engine.sellShopItem(itemId, count)}
          onSellAllMaterials={() => engine.sellAllMaterials()}
          onClaimGuildBounty={() => engine.claimGuildBounty()}
          onBuyGuildElixir={() => engine.buyGuildElixir()}
          onClose={() => engine.closeBuilding()}
        />
      )}

      {/* Inventory & Equipment Bag Modal (In-Game [I]) */}
      {snap && engine && snap.phase === 'INVENTORY_MENU' && (
        <InventoryModal
          level={snap.level}
          gold={snap.gold}
          inventory={snap.inventory}
          equippedWeaponId={snap.equippedWeaponId}
          equippedArmorId={snap.equippedArmorId}
          bonusAtk={snap.bonusAtk}
          bonusDef={snap.bonusDef}
          bonusMaxHp={snap.bonusMaxHp}
          onEquipItem={(id) => engine.equipItem(id)}
          onUnequipItem={(slot) => engine.unequipItem(slot)}
          onUseItem={(id) => engine.useItem(id)}
          onClose={() => engine.openInventory()}
        />
      )}

      {/* Skill Fusion & Codex Modal (strictly only accessible as hidden super_novice) */}
      {snap && snap.phase === 'FUSION_MENU' && snap.canFuse && engine && (
        <SkillFusionModal
          unlockedSkills={snap.unlockedSkills}
          slotA={snap.fusionSlotA}
          slotB={snap.fusionSlotB}
          discoveredFusions={snap.discoveredFusions}
          onSetSlots={(a, b) => engine.setFusionSlots(a, b)}
          onClose={() => engine.togglePause()}
        />
      )}

      {/* Job Overview Modal (In-Game [C]) */}
      {snap && engine && snap.phase === 'JOB_MENU' && (
        <JobModal
          level={snap.level}
          currentJobId={snap.jobId}
          unlockedJobs={snap.unlockedJobs}
          experiencedJobs={snap.experiencedJobs}
          activeJobQuest={snap.activeJobQuest}
          onSelectJob={(id) => engine.selectJob(id)}
          onAbandonQuest={() => engine.abandonJobQuest()}
          onAbandonJob={() => engine.abandonJob()}
          onClose={() => engine.togglePause()}
        />
      )}

      {/* Pause / Victory / Game Over Modal */}
      {snap &&
        (snap.phase === 'PAUSED' || snap.phase === 'VICTORY' || snap.phase === 'GAME_OVER') &&
        engine && (
          <EndModal
            snap={snap}
            onResume={() => engine.togglePause()}
            onRestart={() => engine.startGame(false)}
            onContinueEndless={() => engine.continueEndless()}
            onReturnTitle={() => engine.returnToTitle()}
          />
        )}

      {/* Admin Panel Modal (strictly only accessible to verified admin) */}
      {adminOpen && isAdmin && user && engine && snap && (
        <AdminPanel
          adminUid={user.uid}
          adminEmail={user.email ?? ''}
          inGame={snap.phase === 'PLAYING'}
          serverConfig={serverConfig}
          onConfigSaved={(next) => {
            setServerConfig(next);
            engine.setServerRates(next.expRate, next.goldRate);
          }}
          onPlayersChanged={(updatedUid, newNickname) => {
            if (updatedUid === user.uid) {
              engine.syncAccountNickname(newNickname ?? ADMIN_RESERVED_NAME, Boolean(newNickname));
            }
          }}
          onHealFull={() => engine.adminHealFull()}
          onGrantGold={(amt) => engine.adminGrantGold(amt)}
          onGrantExp={(amt) => engine.adminGrantExp(amt)}
          onTeleport={(target) => engine.adminTeleport(target)}
          onOpenBossGate={() => engine.adminOpenBossGate()}
          onClose={() => setAdminOpen(false)}
        />
      )}
    </div>
  );
}
