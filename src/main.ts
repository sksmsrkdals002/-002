import { Player }       from './characters/Player';
import { Enemy }        from './characters/Enemy';
import { BossEnemy }    from './characters/BossEnemy';
import { BattleManager }from './battle/BattleManager';
import { BattleUI }     from './ui/BattleUI';
import { ShopUI }       from './ui/ShopUI';
import { WaveManager }  from './systems/WaveManager';
import { RunManager }   from './roguelike/RunManager';
import { battleEvents } from './core/BattleEvents';
import {
  MeditateAction, ProvokeAction, PrayAction,
  ObserveAction, DefendAction,
} from './actions/ActionAction';
import type { MonsterConfig, BossConfig } from './types/GameTypes';

// ── Singletons ─────────────────────────────────────────────────────────────
const runManager  = new RunManager();
const waveManager = new WaveManager();
const battleUI    = new BattleUI();
const shopUI      = new ShopUI();

// DOM refs
const bulletCanvas  = document.getElementById('bullet-canvas') as HTMLCanvasElement;
const resultOverlay = document.getElementById('result-overlay')!;
const resultTitle   = document.getElementById('result-title')!;
const resultSub     = document.getElementById('result-subtitle')!;
const resultStats   = document.getElementById('result-stats')!;

document.getElementById('restart-btn')!.addEventListener('click', () => {
  resultOverlay.classList.remove('visible');
  runManager.startNewRun();
  waveManager.reset();
  openShop();
});

// ── Player (persistent across waves per run) ──────────────────────────────
let player: Player;

function createPlayer(): Player {
  const el = document.getElementById('player-sprite')!;
  el.style.opacity = '';
  el.style.filter  = '';
  const p = new Player(el);
  p.applyRunData(runManager.current);
  return p;
}

// ── Shop → Wave loop ──────────────────────────────────────────────────────

function openShop(): void {
  if (!player) player = createPlayer();
  shopUI.show(player, startNextWave);
}

async function startNextWave(): Promise<void> {
  const wave = waveManager.advance();
  battleUI.setWaveLabel(wave.waveNumber, wave.isBoss);
  battleEvents.emit('log', { message: `— 웨이브 ${wave.waveNumber} 준비 —`, type: 'system' });

  // Instantiate enemy objects
  const enemies = wave.enemies.map((cfg, i) => {
    const spriteEl = getOrCreateEnemySprite(i);
    if ((cfg as BossConfig).isBoss) {
      return new BossEnemy(cfg as BossConfig, spriteEl);
    }
    return new Enemy(cfg as MonsterConfig, spriteEl);
  });

  // Action instances (fresh each wave)
  const actions = {
    meditate: new MeditateAction(),
    provoke:  new ProvokeAction(),
    pray:     new PrayAction(),
    observe:  new ObserveAction(),
    defend:   new DefendAction(),
  };

  // Wire defend action so BattleManager can check it
  const battle = new BattleManager(player, bulletCanvas, runManager);
  battle.setDefendAction(actions.defend);

  battleUI.mount(player, enemies, battle, actions);

  const result = await battle.startWave(wave, enemies);

  battleUI.unmount();

  if (result === 'defeat') {
    showResult(false, wave.waveNumber);
    runManager.onRunEnded(false);
  } else {
    runManager.onRunEnded(true);   // partial victory logged each wave
    // Short delay then back to shop
    await delay(800);
    openShop();
  }
}

// ── Enemy sprite helpers ───────────────────────────────────────────────────

function getOrCreateEnemySprite(idx: number): HTMLElement {
  // Sprites live inside enemy-card elements rendered by BattleUI
  // We return a placeholder; BattleUI sets textContent after mount
  const id = `enemy-sprite-${idx}`;
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.className = 'character-sprite';
    document.getElementById('enemy-container')!.appendChild(el);
  }
  el.style.opacity = '';
  el.style.filter  = '';
  return el;
}

// ── Result screen ──────────────────────────────────────────────────────────

function showResult(victory: boolean, waveNumber: number): void {
  resultTitle.className   = victory ? 'victory' : 'defeat';
  resultTitle.textContent = victory ? '승리' : '패배';
  resultSub.textContent   = victory
    ? '루프가 약해진다… 하지만 아직 끝나지 않았다.'
    : '어둠이 당신을 삼킨다. 루프는 계속된다.';
  resultStats.textContent = `웨이브 ${waveNumber} 도달 | 총 사망: ${runManager.current.totalDeaths + 1}회`;
  resultOverlay.classList.add('visible');
}

// ── Util ──────────────────────────────────────────────────────────────────

function delay(ms: number): Promise<void> {
  return new Promise(res => setTimeout(res, ms));
}

// ── Start ─────────────────────────────────────────────────────────────────
player = createPlayer();
openShop();
