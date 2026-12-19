import {
  Award,
  BedDouble,
  Check,
  Coins,
  Compass,
  Flame,
  Heart,
  Package,
  Shield,
  ShoppingBag,
  Sparkles,
  Sword,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { getItemDef, SHOP_ARMORS, SHOP_WEAPONS } from '../game/items';
import { BaseSkillId, BuildingId } from '../game/types';
import { BUILDINGS, JOB_NPC_LOCATION_HINTS, JOBS, NORMAL_JOB_IDS } from '../game/worldData';

interface BuildingModalProps {
  buildingId: BuildingId;
  level: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  gold: number;
  kills: number;
  bossDefeatedCount: number;
  bossDiscovered: boolean;
  unlockedSkills: BaseSkillId[];
  experiencedJobs: string[];
  guildBountyActive: boolean;
  inventory?: Array<{ itemId: string; count: number }>;
  onRestInn: (tier: 'bed' | 'stew') => void;
  onBuyShopItem: (itemId: string) => void;
  onSellShopItem?: (itemId: string, count?: number) => void;
  onSellAllMaterials?: () => void;
  onClaimGuildBounty: () => void;
  onBuyGuildElixir: () => void;
  onClose: () => void;
}

export function BuildingModal({
  buildingId,
  level,
  hp,
  maxHp,
  mp,
  maxMp,
  gold,
  kills,
  bossDefeatedCount,
  bossDiscovered,
  unlockedSkills,
  experiencedJobs,
  guildBountyActive,
  inventory = [],
  onRestInn,
  onBuyShopItem,
  onSellShopItem,
  onSellAllMaterials,
  onClaimGuildBounty,
  onBuyGuildElixir,
  onClose,
}: BuildingModalProps) {
  const [shopTab, setShopTab] = useState<'buy' | 'sell'>('buy');
  const [buyCategory, setBuyCategory] = useState<'consumable' | 'weapon' | 'armor'>('consumable');

  const b = BUILDINGS[buildingId];
  const hasArrow = unlockedSkills.includes('arrow');
  const hasGuard = unlockedSkills.includes('guard');
  const expNormalCount = NORMAL_JOB_IDS.filter((id) => experiencedJobs.includes(id)).length;
  const guildRank =
    bossDefeatedCount >= 3 || level >= 40
      ? '전설 모험가'
      : bossDefeatedCount >= 1 || level >= 25
      ? '금급 모험가'
      : level >= 15
      ? '은급 모험가'
      : '동급 모험가';

  // Calculate total material sell value for one-click sell
  const resolvedSellItems = inventory
    .map((slot) => {
      const def = getItemDef(slot.itemId);
      return { ...slot, def };
    })
    .filter((slot): slot is { itemId: string; count: number; def: NonNullable<typeof slot.def> } =>
      Boolean(slot.def)
    );

  const totalMaterialValue = resolvedSellItems
    .filter((slot) => slot.def.type === 'material')
    .reduce((sum, slot) => sum + slot.def.price * slot.count, 0);

  const totalMaterialCount = resolvedSellItems
    .filter((slot) => slot.def.type === 'material')
    .reduce((sum, slot) => sum + slot.count, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1D1813]/72 p-3 sm:p-5">
      <div className="rpg-panel animate-pop-in max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-4 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#CFC3A8] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full border border-[#2A241E]"
                style={{ backgroundColor: b.roofColor }}
              />
              <h2 className="font-display text-2xl text-[#2A241E]">{b.name}</h2>
            </div>
            <p className="mt-0.5 text-xs text-[#6B5A48]">{b.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] px-3 py-1.5 text-xs font-mono-num font-bold text-[#2A241E]">
              {gold} G
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="나가기"
              className="rpg-btn flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8DEC5] text-[#2A241E] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* INN (Lv.1+) */}
        {buildingId === 'inn' && (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-[#C9BEA6] bg-[#FFF8E8] px-4 py-2.5 text-xs text-[#4F4133] font-mono-num">
              현재 상태: HP {hp}/{maxHp} · MP {mp}/{maxMp}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border-2 border-[#C9BEA6] bg-[#FFFDF7] p-4">
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                    <BedDouble className="h-4 w-4 text-[#9C4B38]" />
                    따뜻한 침대 휴식
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-[#5C4C3D]">
                    HP와 MP를 끝까지 회복합니다.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={gold < 30}
                  onClick={() => onRestInn('bed')}
                  className={`rpg-btn w-full rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    gold >= 30
                      ? 'bg-[#D94A38] text-[#FFF9EE] hover:bg-[#E45542]'
                      : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                  }`}
                >
                  30 G · 휴식하기
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-xl border-2 border-[#B8892D] bg-[#FFF6DE] p-4">
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                    <Flame className="h-4 w-4 text-[#D97B1E]" />
                    특제 스튜 &amp; 숙면
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-[#5C4C3D]">
                    HP/MP 완전 회복 + 60초간 공격력 18% 상승!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={gold < 60}
                  onClick={() => onRestInn('stew')}
                  className={`rpg-btn w-full rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    gold >= 60
                      ? 'bg-[#B8892D] text-[#FFF9EE] hover:bg-[#C99634]'
                      : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                  }`}
                >
                  60 G · 숙면하기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GENERAL STORE (Lv.1+) */}
        {buildingId === 'shop' && (
          <div className="flex flex-col gap-3">
            {/* Main Tabs: Buy vs Sell */}
            <div className="flex rounded-xl border border-[#C9BEA6] bg-[#E8DEC5] p-1">
              <button
                type="button"
                onClick={() => setShopTab('buy')}
                className={`rpg-btn flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                  shopTab === 'buy'
                    ? 'bg-[#2A241E] text-[#FFFDF7]'
                    : 'text-[#6B5A48] hover:text-[#2A241E]'
                }`}
              >
                상점 물품 구매
              </button>
              <button
                type="button"
                onClick={() => setShopTab('sell')}
                className={`rpg-btn flex-1 rounded-lg py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                  shopTab === 'sell'
                    ? 'bg-[#2A241E] text-[#FFFDF7]'
                    : 'text-[#6B5A48] hover:text-[#2A241E]'
                }`}
              >
                아이템 및 전리품 판매
              </button>
            </div>

            {/* TAB: BUY */}
            {shopTab === 'buy' && (
              <div className="flex flex-col gap-3">
                {/* Subcategory Filter */}
                <div className="flex items-center gap-1.5 border-b border-[#D5CAA8] pb-2">
                  <button
                    type="button"
                    onClick={() => setBuyCategory('consumable')}
                    className={`rpg-btn rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                      buyCategory === 'consumable'
                        ? 'bg-[#2A241E] text-[#FFFDF7]'
                        : 'bg-[#FFFDF7] text-[#6B5A48] hover:bg-[#F2EAD8]'
                    }`}
                  >
                    소비품 / 비법서
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyCategory('weapon')}
                    className={`rpg-btn rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                      buyCategory === 'weapon'
                        ? 'bg-[#2A241E] text-[#FFFDF7]'
                        : 'bg-[#FFFDF7] text-[#6B5A48] hover:bg-[#F2EAD8]'
                    }`}
                  >
                    무기 상점
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyCategory('armor')}
                    className={`rpg-btn rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                      buyCategory === 'armor'
                        ? 'bg-[#2A241E] text-[#FFFDF7]'
                        : 'bg-[#FFFDF7] text-[#6B5A48] hover:bg-[#F2EAD8]'
                    }`}
                  >
                    방어구 상점
                  </button>
                </div>

                {/* Subcategory: Consumables & Scrolls */}
                {buyCategory === 'consumable' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {[
                      {
                        id: 'hp_potion',
                        name: '체력 물약',
                        desc: 'HP를 즉시 80 회복합니다.',
                        price: 25,
                        icon: <Heart className="h-4 w-4 text-[#D94A38]" />,
                        owned: false,
                      },
                      {
                        id: 'mp_potion',
                        name: '마나 물약',
                        desc: 'MP를 즉시 55 회복합니다.',
                        price: 20,
                        icon: <Sparkles className="h-4 w-4 text-[#3374B8]" />,
                        owned: false,
                      },
                      {
                        id: 'atk_elixir',
                        name: '화염 강화 비약',
                        desc: '45초간 공격력이 25% 상승합니다.',
                        price: 45,
                        icon: <Flame className="h-4 w-4 text-[#E0531F]" />,
                        owned: false,
                      },
                      {
                        id: 'arrow_scroll',
                        name: '활 두루마리',
                        desc: '기초 스킬 [화살]을 영구히 익힙니다.',
                        price: 120,
                        icon: <ShoppingBag className="h-4 w-4 text-[#3D9B62]" />,
                        owned: hasArrow,
                      },
                      {
                        id: 'guard_scroll',
                        name: '방패 두루마리',
                        desc: '기초 스킬 [보호]를 영구히 익힙니다.',
                        price: 140,
                        icon: <Shield className="h-4 w-4 text-[#2D8CA8]" />,
                        owned: hasGuard,
                      },
                    ].map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-xl border-2 border-[#C9BEA6] bg-[#FFFDF7] p-3.5"
                      >
                        <div>
                          <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                            {item.icon}
                            {item.name}
                          </div>
                          <p className="mb-3 text-xs text-[#5C4C3D]">{item.desc}</p>
                        </div>
                        {item.owned ? (
                          <div className="flex items-center justify-center gap-1 rounded-lg border border-[#4D7C3E]/40 bg-[#E6F1E2] py-1.5 text-xs font-bold text-[#4D7C3E]">
                            <Check className="h-3.5 w-3.5" />
                            보유 중
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={gold < item.price}
                            onClick={() => onBuyShopItem(item.id)}
                            className={`rpg-btn w-full rounded-lg py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                              gold >= item.price
                                ? 'bg-[#2A241E] text-[#FFF9EE] hover:bg-[#3F352B]'
                                : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                            }`}
                          >
                            {item.price} G · 구매
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Subcategory: Weapons */}
                {buyCategory === 'weapon' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SHOP_WEAPONS.map((item) => {
                      const cost = item.buyPrice ?? Math.round(item.price * 2.5);
                      const canAfford = gold >= cost;
                      const meetsLevel = !item.levelReq || level >= item.levelReq;

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-xl border-2 border-[#C9BEA6] bg-[#FFFDF7] p-3.5"
                        >
                          <div>
                            <div className="mb-1 flex items-center justify-between">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                                <Sword className="h-4 w-4 text-[#99582A]" />
                                <span style={{ color: item.color }}>{item.name}</span>
                              </div>
                              {item.levelReq && (
                                <span
                                  className={`font-mono-num text-[11px] font-bold ${
                                    meetsLevel ? 'text-[#6B5A48]' : 'text-[#D94A38]'
                                  }`}
                                >
                                  Lv.{item.levelReq} 이상
                                </span>
                              )}
                            </div>
                            <div className="mb-1 font-mono-num text-xs font-bold text-[#B8432F]">
                              공격력 +{item.atkBonus ?? 0}
                              {item.critBonus
                                ? ` · 치명타 +${Math.round(item.critBonus * 100)}%`
                                : ''}
                            </div>
                            <p className="mb-3 text-xs leading-relaxed text-[#5C4C3D]">{item.desc}</p>
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyShopItem(item.id)}
                            className={`rpg-btn w-full rounded-lg py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                              canAfford
                                ? 'bg-[#2A241E] text-[#FFF9EE] hover:bg-[#3F352B]'
                                : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                            }`}
                          >
                            {cost} G · 구매
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Subcategory: Armors */}
                {buyCategory === 'armor' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SHOP_ARMORS.map((item) => {
                      const cost = item.buyPrice ?? Math.round(item.price * 2.5);
                      const canAfford = gold >= cost;
                      const meetsLevel = !item.levelReq || level >= item.levelReq;

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-xl border-2 border-[#C9BEA6] bg-[#FFFDF7] p-3.5"
                        >
                          <div>
                            <div className="mb-1 flex items-center justify-between">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                                <Shield className="h-4 w-4 text-[#245D8A]" />
                                <span style={{ color: item.color }}>{item.name}</span>
                              </div>
                              {item.levelReq && (
                                <span
                                  className={`font-mono-num text-[11px] font-bold ${
                                    meetsLevel ? 'text-[#6B5A48]' : 'text-[#D94A38]'
                                  }`}
                                >
                                  Lv.{item.levelReq} 이상
                                </span>
                              )}
                            </div>
                            <div className="mb-1 font-mono-num text-xs font-bold text-[#2D7344]">
                              HP +{item.hpBonus ?? 0} · 방어력 +{item.defBonus ?? 0}
                              {item.speedBonus
                                ? ` · 이속 +${Math.round(item.speedBonus * 100)}%`
                                : ''}
                            </div>
                            <p className="mb-3 text-xs leading-relaxed text-[#5C4C3D]">{item.desc}</p>
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyShopItem(item.id)}
                            className={`rpg-btn w-full rounded-lg py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                              canAfford
                                ? 'bg-[#2A241E] text-[#FFF9EE] hover:bg-[#3F352B]'
                                : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                            }`}
                          >
                            {cost} G · 구매
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: SELL */}
            {shopTab === 'sell' && (
              <div className="flex flex-col gap-3">
                {/* One-Click Quick Sell All Materials Banner */}
                <div className="flex items-center justify-between rounded-xl border-2 border-[#B8892D] bg-[#FFF8E8] p-3.5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                      <Coins className="h-4 w-4 text-[#B8892D]" />
                      전리품 잡템 일괄 판매
                    </div>
                    <p className="text-xs text-[#6B5A48]">
                      가방에 보관 중인 모든 몬스터 드랍 전리품(재료)을 한 번에 매각합니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={totalMaterialCount === 0 || !onSellAllMaterials}
                    onClick={() => onSellAllMaterials?.()}
                    className={`rpg-btn rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      totalMaterialCount > 0
                        ? 'bg-[#B8892D] text-[#FFF9EE] hover:bg-[#C99634]'
                        : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                    }`}
                  >
                    {totalMaterialCount > 0
                      ? `${totalMaterialCount}개 일괄 판매 (+${totalMaterialValue} G)`
                      : '판매할 전리품 없음'}
                  </button>
                </div>

                {/* Sell Items List */}
                {resolvedSellItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C9BEA6] py-10 text-center text-[#8C7A68]">
                    <Package className="mb-2 h-7 w-7 opacity-40" />
                    <div className="text-sm font-bold">가방에 판매할 아이템이 없습니다.</div>
                    <p className="mt-1 text-xs text-[#A39281]">
                      사냥터의 몬스터를 처치하면 다양한 전리품과 장비가 드랍됩니다!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {resolvedSellItems.map(({ itemId, count, def }) => {
                      const totalEarn = def.price * count;
                      return (
                        <div
                          key={itemId}
                          className="flex items-center justify-between rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3"
                        >
                          <div className="flex-1 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: def.color }}
                              />
                              <span className="font-bold text-xs text-[#2A241E]">{def.name}</span>
                              <span className="font-mono-num text-[11px] font-bold text-[#8C7A68]">
                                x{count}
                              </span>
                            </div>
                            <div className="mt-0.5 font-mono-num text-[11px] text-[#B8892D]">
                              개당 {def.price} G · 총 {totalEarn} G
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {count > 1 && (
                              <button
                                type="button"
                                onClick={() => onSellShopItem?.(itemId, 1)}
                                className="rpg-btn rounded bg-[#E8DEC5] px-2 py-1 text-[11px] font-bold text-[#2A241E] hover:bg-[#D8CCA8] cursor-pointer"
                              >
                                1개 판매
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onSellShopItem?.(itemId, count)}
                              className="rpg-btn rounded bg-[#2A241E] px-2.5 py-1 text-[11px] font-bold text-[#FFFDF7] hover:bg-[#3F352B] cursor-pointer"
                            >
                              전부 판매
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* GUILD HALL (Lv.10+) */}
        {buildingId === 'guild' && (
          <div className="flex flex-col gap-4">
            <div
              className={`grid grid-cols-2 gap-2.5 ${
                bossDiscovered || bossDefeatedCount > 0 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
              }`}
            >
              <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3 text-center">
                <div className="text-[11px] text-[#6B5A48]">길드 등급</div>
                <div className="mt-0.5 text-sm font-bold text-[#465B75]">{guildRank}</div>
              </div>
              <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3 text-center">
                <div className="text-[11px] text-[#6B5A48]">몬스터 처치</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[#2A241E]">{kills}</div>
              </div>
              <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3 text-center">
                <div className="text-[11px] text-[#6B5A48]">경험한 직업</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[#2A241E]">
                  {expNormalCount}/{NORMAL_JOB_IDS.length}
                </div>
              </div>
              {(bossDiscovered || bossDefeatedCount > 0) && (
                <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3 text-center">
                  <div className="text-[11px] text-[#6B5A48]">보스 토벌</div>
                  <div className="mt-0.5 font-mono-num text-sm font-bold text-[#B8432F]">
                    {bossDefeatedCount}회
                  </div>
                </div>
              )}
            </div>

            <div
              className={`grid grid-cols-1 gap-3 ${
                bossDiscovered || bossDefeatedCount > 0 ? 'sm:grid-cols-2' : ''
              }`}
            >
              {(bossDiscovered || bossDefeatedCount > 0) && (
                <div className="flex flex-col justify-between rounded-xl border-2 border-[#465B75] bg-[#EDF2F7] p-4">
                  <div>
                    <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                      <Compass className="h-4 w-4 text-[#465B75]" />
                      본드래곤 토벌 계약
                    </div>
                    <p className="mb-3 text-xs leading-relaxed text-[#4A5563]">
                      발견한 본드래곤 처치 시 길드 추가 포상금 150G를 받습니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={guildBountyActive}
                    onClick={onClaimGuildBounty}
                    className={`rpg-btn w-full rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      guildBountyActive
                        ? 'bg-[#C7D3DF] text-[#3F5166] cursor-default'
                        : 'bg-[#465B75] text-[#FFF9EE] hover:bg-[#536B88]'
                    }`}
                  >
                    {guildBountyActive ? '토벌 계약 진행 중' : '무료 계약 수락'}
                  </button>
                </div>
              )}

              <div className="flex flex-col justify-between rounded-xl border-2 border-[#B8892D] bg-[#FFF6DE] p-4">
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-[#2A241E]">
                    <Award className="h-4 w-4 text-[#B8892D]" />
                    길드 경험 비약
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-[#5C4C3D]">
                    모험가 길드 회원 전용 농축 비약. 즉시 경험치 180을 얻습니다.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={gold < 90}
                  onClick={onBuyGuildElixir}
                  className={`rpg-btn w-full rounded-xl py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    gold >= 90
                      ? 'bg-[#B8892D] text-[#FFF9EE] hover:bg-[#C99634]'
                      : 'bg-[#CFC5B0] text-[#6B5A48] cursor-not-allowed'
                  }`}
                >
                  90 G · 구매하기
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#C9BEA6] bg-[#FFFDF7] p-3.5">
              <div className="mb-2 text-xs font-bold text-[#4A3B2C]">직업 교관 위치 안내</div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#5C4C3D] sm:grid-cols-3">
                {NORMAL_JOB_IDS.map((id) => (
                  <div key={id} className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2A241E]">{JOBS[id].name}</span>
                    <span className="truncate">{JOB_NPC_LOCATION_HINTS[id]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn rounded-xl bg-[#E8DEC5] px-6 py-2 text-sm font-bold text-[#2A241E] cursor-pointer"
          >
            나가기
          </button>
        </div>
      </div>
    </div>
  );
}
