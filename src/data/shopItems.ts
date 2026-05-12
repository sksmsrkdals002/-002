import type { ShopItemDef } from '../types/GameTypes';

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    id: 'hp_potion',     name: '회복 물약',    icon: '🧪',
    description: 'HP를 40 즉시 회복합니다.',
    price: 30, maxStock: 3,
  },
  {
    id: 'iron_will',     name: '강철 의지',    icon: '🔩',
    description: '최대 HP +20. 절망 저항이 높아집니다.',
    price: 50, maxStock: 2,
  },
  {
    id: 'rage_charm',    name: '광전사 부적',  icon: '🔴',
    description: '분노 상태 시 공격력 추가 +15%.',
    price: 40, maxStock: 1,
  },
  {
    id: 'soul_barrier',  name: '영혼 방벽',    icon: '🛡️',
    description: '탄막 페이즈 히트박스 -25%. 방어력 +3.',
    price: 65, maxStock: 1,
  },
  {
    id: 'focus_gem',     name: '집중의 보석',  icon: '💎',
    description: '전투 시작 시 자동으로 집중 상태 진입.',
    price: 55, maxStock: 1,
  },
  {
    id: 'ghost_step',    name: '허깨비 발걸음',icon: '👟',
    description: '탄막 페이즈 이동속도 +30%.',
    price: 45, maxStock: 1,
  },
  {
    id: 'calm_tea',      name: '평온의 차',    icon: '🍵',
    description: '사용 시 즉시 평온 상태로 전환.',
    price: 25, maxStock: 3,
  },
  {
    id: 'berserker_blood',name: '광전사의 피', icon: '🩸',
    description: 'HP 30% 이하 시 공격력 +25% 자동 발동.',
    price: 70, maxStock: 1,
  },
];
