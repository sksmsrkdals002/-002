import { SHOP_ITEMS } from '../data/shopItems';
import type { Player } from '../characters/Player';

export class ShopUI {
  private el = document.getElementById('screen-shop')!;

  show(player: Player, onStart: () => void): void {
    this.el.classList.remove('hidden');
    this.render(player, onStart);
  }

  hide(): void { this.el.classList.add('hidden'); }

  private render(player: Player, onStart: () => void): void {
    document.getElementById('shop-gold')!.textContent = String(player.gold);

    const grid = document.getElementById('shop-grid')!;
    grid.innerHTML = '';

    for (const def of SHOP_ITEMS) {
      const owned = player.inventory.find(i => i.def.id === def.id);
      const count = owned?.quantity ?? 0;
      const canAfford = player.gold >= def.price;

      const card = document.createElement('div');
      card.className = `shop-card ${!canAfford ? 'cant-afford' : ''}`;
      card.innerHTML = `
        <div class="shop-icon">${def.icon}</div>
        <div class="shop-name">${def.name}</div>
        <div class="shop-desc">${def.description}</div>
        <div class="shop-price">${def.price}G ${count > 0 ? `<span class="owned">보유: ${count}</span>` : ''}</div>
        <button class="shop-buy-btn" ${!canAfford ? 'disabled' : ''}>구매</button>
      `;

      card.querySelector('.shop-buy-btn')!.addEventListener('click', () => {
        if (!player.spendGold(def.price)) return;
        player.addToInventory(def);
        this.render(player, onStart);
      });

      grid.appendChild(card);
    }

    document.getElementById('shop-start-btn')!.onclick = () => {
      this.hide();
      onStart();
    };
  }
}
