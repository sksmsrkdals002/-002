import { battleEvents, BattleState, type LogType } from '../core/BattleEvents';
import { EMOTION_INFO } from '../systems/EmotionSystem';
import type { Player }    from '../characters/Player';
import type { Enemy }     from '../characters/Enemy';
import type { BossEnemy } from '../characters/BossEnemy';
import type { BattleManager } from '../battle/BattleManager';
import type { BattleAction }  from '../actions/BattleAction';
import type { MeditateAction, ProvokeAction, PrayAction, ObserveAction, DefendAction } from '../actions/ActionAction';

type AnyEnemy = Enemy | BossEnemy;

const $ = (id: string) => document.getElementById(id)!;

export class BattleUI {
  private screen   = $('screen-battle');
  private log      = $('battle-log');
  private vignette = $('hp-vignette');
  private unsubs:  Array<() => void> = [];

  // ── Mount / Unmount ───────────────────────────────────────────────────

  mount(
    player:  Player,
    enemies: AnyEnemy[],
    battle:  BattleManager,
    actions: {
      meditate: MeditateAction; provoke: ProvokeAction;
      pray: PrayAction; observe: ObserveAction; defend: DefendAction;
    },
  ): void {
    this.screen.classList.remove('hidden');
    this.clearLog();
    this.renderEnemies(enemies, battle);
    this.renderPlayerInventory(player, battle);
    this.setupTabs();
    this.setupTargetButtons(enemies, battle);
    this.setupActionButtons(player, battle, actions);
    this.updateEmotion(player.emotion.type, player.emotion.intensity);

    this.unsubs = [
      battleEvents.on('damageDealt',       () => { this.updateAllHp(player, enemies); this.updateVignette(player); }),
      battleEvents.on('healReceived',      () => { this.updateAllHp(player, enemies); this.updateVignette(player); }),
      battleEvents.on('bodyPartDestroyed', ({ partName }) => this.onPartDestroyed(partName, enemies)),
      battleEvents.on('stateChanged',      ({ state }) => this.onStateChanged(state, enemies, battle)),
      battleEvents.on('playerTurnStarted', ({ skills }) => this.updateSkillCooldowns(skills)),
      battleEvents.on('emotionChanged',    ({ emotion, intensity }) => this.updateEmotion(emotion, intensity)),
      battleEvents.on('goldEarned',        ({ total }) => { ($('hud-gold').textContent = `${total}G`); }),
      battleEvents.on('log',               ({ message, type }) => this.addLog(message, type)),
    ];

    this.updateAllHp(player, enemies);
    this.updateVignette(player);
    $('hud-gold').textContent = `${player.gold}G`;
  }

  unmount(): void {
    this.unsubs.forEach(u => u());
    this.unsubs = [];
    this.screen.classList.add('hidden');
  }

  clearLog(): void { this.log.innerHTML = ''; }

  addLog(msg: string, type: LogType = 'normal'): void {
    const d = document.createElement('div');
    d.className = `log-line ${type}`;
    d.textContent = msg;
    this.log.appendChild(d);
    this.log.scrollTop = this.log.scrollHeight;
  }

  setWaveLabel(wave: number, isBoss: boolean): void {
    $('hud-wave').textContent = `Wave ${wave}${isBoss ? ' 👑 BOSS' : ''}`;
  }

  // ── Enemy rendering ───────────────────────────────────────────────────

  private renderEnemies(enemies: AnyEnemy[], _battle: BattleManager): void {
    const container = $('enemy-container');
    container.innerHTML = '';

    enemies.forEach((e, idx) => {
      const isBoss = (e as any).bodyParts !== undefined;
      const card   = document.createElement('div');
      card.className = `enemy-card ${isBoss ? 'boss-card' : ''}`;
      card.id        = `enemy-card-${idx}`;
      card.dataset['idx'] = String(idx);

      if (isBoss) {
        const boss = e as BossEnemy;
        const partsHtml = boss.bodyParts.map(p => `
          <div class="body-part-row ${p.destroyed ? 'destroyed' : ''}" id="bp-${p.id}">
            <span class="bp-name">${p.name}</span>
            <div class="bp-bar-track"><div class="bp-bar-fill" id="bpf-${p.id}"
              style="width:100%"></div></div>
            <span class="bp-hp" id="bph-${p.id}">${p.currentHp}/${p.maxHp}</span>
          </div>`).join('');
        card.innerHTML = `
          <div class="enemy-sprite" id="enemy-sprite-${idx}">${boss.config.sprite}</div>
          <div class="enemy-name">${boss.name} <span class="boss-tag">BOSS</span></div>
          <div class="boss-body-parts">${partsHtml}</div>`;
      } else {
        card.innerHTML = `
          <div class="enemy-sprite" id="enemy-sprite-${idx}">${(e as Enemy).config.sprite}</div>
          <div class="enemy-name">${e.name}</div>
          <div class="hp-bar-wrapper">
            <div class="hp-label"><span>HP</span><span id="ehp-${idx}">—</span></div>
            <div class="hp-bar-track"><div class="hp-bar-fill enemy" id="ehpf-${idx}"></div></div>
          </div>`;
      }
      container.appendChild(card);
    });
  }

  private setupTargetButtons(enemies: AnyEnemy[], battle: BattleManager): void {
    const bar = $('target-bar');
    bar.innerHTML = '';
    if (enemies.length <= 1) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    enemies.forEach((e, i) => {
      const btn = document.createElement('button');
      btn.className = 'target-btn';
      btn.textContent = e.name;
      btn.dataset['idx'] = String(i);
      btn.addEventListener('click', () => {
        battle.setTarget(i);
        bar.querySelectorAll('.target-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
      if (i === 0) btn.classList.add('active');
      bar.appendChild(btn);
    });
  }

  private updateAllHp(_player: Player, enemies: AnyEnemy[]): void {
    enemies.forEach((e, i) => {
      const isBoss = (e as any).bodyParts !== undefined;
      if (isBoss) {
        const boss = e as BossEnemy;
        for (const p of boss.bodyParts) {
          const fill = document.getElementById(`bpf-${p.id}`);
          const hp   = document.getElementById(`bph-${p.id}`);
          if (fill) fill.style.width = `${(p.currentHp / p.maxHp) * 100}%`;
          if (hp)   hp.textContent   = `${p.currentHp}/${p.maxHp}`;
        }
      } else {
        const fill = document.getElementById(`ehpf-${i}`);
        const txt  = document.getElementById(`ehp-${i}`);
        const pct  = (e.stats.currentHp / e.stats.maxHp) * 100;
        if (fill) fill.style.width = `${pct}%`;
        if (txt)  txt.textContent  = `${e.stats.currentHp}/${e.stats.maxHp}`;
        if (!e.isAlive) document.getElementById(`enemy-card-${i}`)?.classList.add('dead');
      }
    });
  }

  private onPartDestroyed(partName: string, enemies: AnyEnemy[]): void {
    for (const e of enemies) {
      const boss = e as BossEnemy;
      if (!boss.bodyParts) continue;
      const part = boss.bodyParts.find(p => p.name === partName);
      if (part) document.getElementById(`bp-${part.id}`)?.classList.add('destroyed');
    }
  }

  // ── Player HP vignette (hidden HP concept) ────────────────────────────

  private updateVignette(player: Player): void {
    const hp = player.hpPercent;
    let opacity = 0;
    if      (hp < 0.20) opacity = 0.85;
    else if (hp < 0.40) opacity = 0.5;
    else if (hp < 0.60) opacity = 0.25;
    else if (hp < 0.80) opacity = 0.08;
    this.vignette.style.opacity = String(opacity);

    // Pulse when very low
    this.vignette.classList.toggle('pulse', hp < 0.20);
  }

  // ── Emotion display ───────────────────────────────────────────────────

  private updateEmotion(type: string, intensity: number): void {
    const info = EMOTION_INFO[type as keyof typeof EMOTION_INFO];
    if (!info) return;
    $('emotion-icon').textContent   = info.icon;
    $('emotion-name').textContent   = info.label;
    $('emotion-desc').textContent   = info.description;
    $('emotion-bar-fill').style.width = `${intensity}%`;
    ($('emotion-bar-fill') as HTMLElement).style.background = info.color;
    $('emotion-bar-fill').style.boxShadow = `0 0 8px ${info.color}`;
  }

  // ── Tab system ────────────────────────────────────────────────────────

  private setupTabs(): void {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = (btn as HTMLElement).dataset['tab']!;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.action-tab').forEach(t => t.classList.add('hidden'));
        btn.classList.add('active');
        $(`tab-${tab}`).classList.remove('hidden');
      });
    });
  }

  // ── Action buttons ────────────────────────────────────────────────────

  private setupActionButtons(
    _player: Player,
    battle: BattleManager,
    a: { meditate: MeditateAction; provoke: ProvokeAction; pray: PrayAction; observe: ObserveAction; defend: DefendAction },
  ): void {
    const wire = (id: string, action: BattleAction) => {
      const btn = document.getElementById(id) as HTMLButtonElement;
      if (!btn) return;
      btn.onclick = () => battle.submitAction(action);
    };

    wire('btn-attack',       battle.player['attackActions'][0]);
    wire('btn-power-strike', battle.player['attackActions'][1]);
    wire('btn-healing-wave', battle.player['attackActions'][2]);
    wire('btn-meditate',     a.meditate);
    wire('btn-provoke',      a.provoke);
    wire('btn-pray',         a.pray);
    wire('btn-observe',      a.observe);
    wire('btn-defend',       a.defend);
  }

  private renderPlayerInventory(player: Player, battle: BattleManager): void {
    const tab = $('tab-item');
    tab.innerHTML = '';
    if (player.inventory.length === 0) {
      tab.innerHTML = '<div class="empty-inv">보유 아이템 없음</div>';
      return;
    }
    for (const slot of player.inventory) {
      const btn = document.createElement('button');
      btn.className   = 'action-btn item-btn';
      btn.innerHTML   = `<span class="btn-name">${slot.def.icon} ${slot.def.name}</span>
                         <span class="btn-sub">x${slot.quantity} — ${slot.def.description}</span>`;
      btn.addEventListener('click', () => {
        const action = {
          name: slot.def.name, description: slot.def.description,
          execute: (user: any, _t: any) => (user as Player).useItem(slot.def.id),
          canUse: (user: any) => {
            const p = user as Player;
            if (p.emotion.type === 'rage') return false; // rage blocks items
            return (p.inventory.find(i => i.def.id === slot.def.id)?.quantity ?? 0) > 0;
          },
        } as BattleAction;
        battle.submitAction(action);
        this.renderPlayerInventory(player, battle);
      });
      tab.appendChild(btn);
    }
  }

  // ── Turn state ────────────────────────────────────────────────────────

  private onStateChanged(state: BattleState, _enemies: AnyEnemy[], _battle: BattleManager): void {
    const ind = $('turn-indicator');
    const btns = document.querySelectorAll('.action-btn') as NodeListOf<HTMLButtonElement>;
    ind.className = '';

    switch (state) {
      case BattleState.PlayerTurn:
        ind.textContent = '▶ 당신의 턴';
        ind.classList.add('player');
        btns.forEach(b => b.disabled = false);
        break;
      case BattleState.EnemyTurn:
      case BattleState.BulletPhase:
        ind.textContent = state === BattleState.BulletPhase ? '⚡ 탄막 회피!' : '▶ 적의 턴';
        ind.classList.add('enemy');
        btns.forEach(b => b.disabled = true);
        break;
    }
  }

  private updateSkillCooldowns(skills: Array<{ buttonId: string; cdLabelId: string; cooldown: number }>): void {
    for (const s of skills) {
      const btn = document.getElementById(s.buttonId) as HTMLButtonElement;
      const lbl = document.getElementById(s.cdLabelId);
      if (!btn || !lbl) continue;
      const ready = s.cooldown === 0;
      btn.classList.toggle('on-cooldown', !ready);
      lbl.textContent = ready ? 'Ready' : `쿨다운: ${s.cooldown}`;
    }
  }
}
