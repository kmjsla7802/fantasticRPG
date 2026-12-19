import {
  Check,
  Flame,
  Heart,
  Package,
  Shield,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { getItemDef, ItemDef } from '../game/items';

interface InventoryModalProps {
  level: number;
  gold: number;
  inventory: Array<{ itemId: string; count: number }>;
  equippedWeaponId: string | null;
  equippedArmorId: string | null;
  bonusAtk: number;
  bonusDef: number;
  bonusMaxHp: number;
  onEquipItem: (itemId: string) => void;
  onUnequipItem: (slot: 'weapon' | 'armor') => void;
  onUseItem: (itemId: string) => void;
  onClose: () => void;
}

type TabType = 'all' | 'gear' | 'material' | 'consumable';

const RARITY_LABELS: Record<string, { label: string; text: string; bg: string; border: string }> = {
  common: { label: '일반', text: '#5C4C3D', bg: '#EDE6D6', border: '#C9BEA6' },
  uncommon: { label: '고급', text: '#2E7D32', bg: '#E8F5E9', border: '#A5D6A7' },
  rare: { label: '희귀', text: '#1565C0', bg: '#E3F2FD', border: '#90CAF9' },
  epic: { label: '영웅', text: '#7B1FA2', bg: '#F3E5F5', border: '#CE93D8' },
  legendary: { label: '전설', text: '#D84315', bg: '#FBE9E7', border: '#FFAB91' },
};

export function InventoryModal({
  level,
  gold,
  inventory,
  equippedWeaponId,
  equippedArmorId,
  bonusAtk,
  bonusDef,
  bonusMaxHp,
  onEquipItem,
  onUnequipItem,
  onUseItem,
  onClose,
}: InventoryModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('all');

  const equippedWeapon = equippedWeaponId ? getItemDef(equippedWeaponId) : null;
  const equippedArmor = equippedArmorId ? getItemDef(equippedArmorId) : null;

  // Filter items
  const resolvedItems = inventory
    .map((slot) => {
      const def = getItemDef(slot.itemId);
      return { ...slot, def };
    })
    .filter((slot): slot is { itemId: string; count: number; def: ItemDef } => Boolean(slot.def))
    .filter((slot) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'gear') return slot.def.type === 'weapon' || slot.def.type === 'armor';
      if (activeTab === 'material') return slot.def.type === 'material';
      if (activeTab === 'consumable') return slot.def.type === 'consumable';
      return true;
    });

  const totalItemSlots = inventory.length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1D1813]/75 p-3 sm:p-5">
      <div className="rpg-panel animate-pop-in flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl p-4 sm:p-6">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between border-b border-[#CFC3A8] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2A241E] bg-[#E8DEC5]">
              <Package className="h-5 w-5 text-[#2A241E]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl text-[#2A241E]">
                  모험가 가방 &amp; 장비
                </h2>
                <span className="rounded bg-[#2A241E] px-1.5 py-0.5 text-[10px] font-bold text-[#F4ECD8]">
                  [I]
                </span>
              </div>
              <p className="text-xs text-[#6B5A48]">
                전투에서 획득한 장비와 전리품을 관리하고 장착합니다.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] px-3 py-1.5 font-mono-num text-xs font-bold text-[#2A241E]">
              {gold} G
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="rpg-btn flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8DEC5] text-[#2A241E] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pr-1">
          {/* Top: Currently Equipped Gear Slots */}
          <div className="mb-4 rounded-xl border-2 border-[#C9BEA6] bg-[#FFFBF0] p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#3D3124]">현재 장착 중인 장비</span>
              <div className="flex items-center gap-3 font-mono-num text-xs">
                <span className="text-[#B8432F] font-bold">
                  공격력 +{bonusAtk}
                </span>
                <span className="text-[#2D7344] font-bold">
                  HP +{bonusMaxHp}
                </span>
                <span className="text-[#245D8A] font-bold">
                  방어력 +{bonusDef}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Weapon Slot */}
              <div className="flex items-center justify-between rounded-xl border border-[#D5CAA8] bg-[#FFFDF7] p-3 shadow-inner">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#2A241E] bg-[#FFECCC]">
                    <Sword className="h-6 w-6 text-[#99582A]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#7E6953]">무기 슬롯</div>
                    {equippedWeapon ? (
                      <>
                        <div
                          className="font-bold text-sm"
                          style={{ color: equippedWeapon.color }}
                        >
                          {equippedWeapon.name}
                        </div>
                        <div className="font-mono-num text-xs text-[#B8432F]">
                          공격력 +{equippedWeapon.atkBonus ?? 0}
                          {equippedWeapon.critBonus
                            ? ` · 치명타 +${Math.round(equippedWeapon.critBonus * 100)}%`
                            : ''}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-[#9E8E7C] italic">무기 미장착</div>
                    )}
                  </div>
                </div>

                {equippedWeapon && (
                  <button
                    type="button"
                    onClick={() => onUnequipItem('weapon')}
                    className="rpg-btn rounded-lg bg-[#E8DEC5] px-2.5 py-1 text-xs font-bold text-[#4F4133] hover:bg-[#D5CAA8] cursor-pointer"
                  >
                    해제
                  </button>
                )}
              </div>

              {/* Armor Slot */}
              <div className="flex items-center justify-between rounded-xl border border-[#D5CAA8] bg-[#FFFDF7] p-3 shadow-inner">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#2A241E] bg-[#E3EDF7]">
                    <Shield className="h-6 w-6 text-[#245D8A]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#7E6953]">방어구 슬롯</div>
                    {equippedArmor ? (
                      <>
                        <div
                          className="font-bold text-sm"
                          style={{ color: equippedArmor.color }}
                        >
                          {equippedArmor.name}
                        </div>
                        <div className="font-mono-num text-xs text-[#2D7344]">
                          HP +{equippedArmor.hpBonus ?? 0} · 방어력 +{equippedArmor.defBonus ?? 0}
                          {equippedArmor.speedBonus
                            ? ` · 이속 +${Math.round(equippedArmor.speedBonus * 100)}%`
                            : ''}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-[#9E8E7C] italic">방어구 미장착</div>
                    )}
                  </div>
                </div>

                {equippedArmor && (
                  <button
                    type="button"
                    onClick={() => onUnequipItem('armor')}
                    className="rpg-btn rounded-lg bg-[#E8DEC5] px-2.5 py-1 text-xs font-bold text-[#4F4133] hover:bg-[#D5CAA8] cursor-pointer"
                  >
                    해제
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bag Filter Tabs */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CAA8] pb-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: 'gear', label: '장비 (무기/방어구)' },
                  { id: 'material', label: '전리품 (판매용)' },
                  { id: 'consumable', label: '소비 (물약/비약)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rpg-btn rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#2A241E] text-[#FFFDF7]'
                      : 'bg-[#EFE7D2] text-[#6B5A48] hover:bg-[#E5DBC1]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="text-xs text-[#7E6953]">
              보유 종류: <span className="font-mono-num font-bold">{totalItemSlots}</span>개
            </div>
          </div>

          {/* Items List */}
          {resolvedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C9BEA6] py-12 text-center text-[#8C7A68]">
              <Package className="mb-2 h-8 w-8 opacity-40" />
              <div className="text-sm font-bold">가방에 해당 아이템이 없습니다.</div>
              <p className="mt-1 text-xs text-[#A39281]">
                필드의 사냥터에서 몬스터를 처치하거나 마을 잡화점에서 구매할 수 있습니다.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {resolvedItems.map(({ itemId, count, def }) => {
                const isEquipped =
                  (def.type === 'weapon' && equippedWeaponId === itemId) ||
                  (def.type === 'armor' && equippedArmorId === itemId);
                const canEquipLevel = !def.levelReq || level >= def.levelReq;
                const rarityInfo = RARITY_LABELS[def.rarity] ?? RARITY_LABELS.common;

                return (
                  <div
                    key={itemId}
                    className={`flex flex-col justify-between rounded-xl border-2 p-3 transition-colors ${
                      isEquipped
                        ? 'border-[#2A241E] bg-[#FFF9E6]'
                        : 'border-[#C9BEA6] bg-[#FFFDF7] hover:border-[#9E8D77]'
                    }`}
                  >
                    <div>
                      {/* Top badge row */}
                      <div className="mb-1 flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: def.color }}
                          />
                          <span className="font-bold text-sm text-[#2A241E]">{def.name}</span>
                          <span
                            className="rounded px-1.5 py-0.2 text-[10px] font-bold"
                            style={{
                              backgroundColor: rarityInfo.bg,
                              color: rarityInfo.text,
                              border: `1px solid ${rarityInfo.border}`,
                            }}
                          >
                            {rarityInfo.label}
                          </span>
                        </div>
                        <span className="font-mono-num rounded-md bg-[#E8DEC5] px-2 py-0.5 text-xs font-bold text-[#2A241E]">
                          x{count}
                        </span>
                      </div>

                      {/* Stat summary */}
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-mono-num">
                        {def.atkBonus && (
                          <span className="text-[#B8432F] font-bold">
                            공격력 +{def.atkBonus}
                          </span>
                        )}
                        {def.hpBonus && (
                          <span className="text-[#2D7344] font-bold">
                            HP +{def.hpBonus}
                          </span>
                        )}
                        {def.defBonus && (
                          <span className="text-[#245D8A] font-bold">
                            방어력 +{def.defBonus}
                          </span>
                        )}
                        {def.critBonus && (
                          <span className="text-[#D97B1E] font-bold">
                            치명타 +{Math.round(def.critBonus * 100)}%
                          </span>
                        )}
                        {def.speedBonus && (
                          <span className="text-[#7E57C2] font-bold">
                            이속 +{Math.round(def.speedBonus * 100)}%
                          </span>
                        )}
                        {def.levelReq && (
                          <span
                            className={`font-bold ${
                              canEquipLevel ? 'text-[#5C4C3D]' : 'text-[#D94A38]'
                            }`}
                          >
                            (착용 Lv.{def.levelReq}{canEquipLevel ? '' : ' 필요'})
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      <p className="mb-2 text-xs leading-relaxed text-[#6B5A48]">{def.desc}</p>
                    </div>

                    {/* Bottom Action row */}
                    <div className="flex items-center justify-between border-t border-[#EDE4D0] pt-2 text-xs">
                      <span className="font-mono-num text-[11px] text-[#7E6953]">
                        판매가: <span className="font-bold text-[#B8892D]">{def.price} G</span>
                      </span>

                      {/* Action buttons */}
                      {def.type === 'weapon' || def.type === 'armor' ? (
                        isEquipped ? (
                          <div className="flex items-center gap-1.5">
                            <span className="flex items-center gap-1 rounded bg-[#4D7C3E] px-2 py-1 text-[11px] font-bold text-[#FFFDF7]">
                              <Check className="h-3 w-3" />
                              장착 중
                            </span>
                            <button
                              type="button"
                              onClick={() => onUnequipItem(def.type as 'weapon' | 'armor')}
                              className="rpg-btn rounded bg-[#E8DEC5] px-2 py-1 text-[11px] font-bold text-[#4F4133] cursor-pointer hover:bg-[#D8CCA8]"
                            >
                              해제
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canEquipLevel}
                            onClick={() => onEquipItem(itemId)}
                            className={`rpg-btn rounded px-3 py-1 text-xs font-bold cursor-pointer ${
                              canEquipLevel
                                ? 'bg-[#2A241E] text-[#FFFDF7] hover:bg-[#43392E]'
                                : 'bg-[#DCD4C0] text-[#8C7E6E] cursor-not-allowed'
                            }`}
                          >
                            {canEquipLevel ? '착용하기' : `Lv.${def.levelReq} 착용`}
                          </button>
                        )
                      ) : def.type === 'consumable' ? (
                        <button
                          type="button"
                          onClick={() => onUseItem(itemId)}
                          className="rpg-btn flex items-center gap-1 rounded bg-[#D94A38] px-3 py-1 text-xs font-bold text-[#FFFDF7] cursor-pointer hover:bg-[#E45542]"
                        >
                          <Zap className="h-3 w-3" />
                          사용하기
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#8C7A68]">
                          잡화점에 판매 가능
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 flex items-center justify-between border-t border-[#CFC3A8] pt-3 text-xs text-[#7E6953]">
          <div>단축키: <span className="font-bold text-[#2A241E]">[I]</span> 로 가방을 열고 닫을 수 있습니다.</div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn rounded-xl bg-[#E8DEC5] px-5 py-2 font-bold text-[#2A241E] cursor-pointer hover:bg-[#DACFAD]"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
