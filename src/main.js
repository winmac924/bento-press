import Matter from 'matter-js';
import { FOODS, FOOD_MAP, drawFoodSprite, evaluateCombos, pickRandomFood, preloadSprites } from './foods.js';
import { sound } from './sound.js';

const { Engine, World, Bodies, Body, Events } = Matter;

const MIN_ITEMS_TO_CLOSE = 3;
const LOCK_DURATION_MS = 1400;
const BEST_KEY = 'bentopress_best_by_stage_v1';
const CLEARED_KEY = 'bentopress_cleared_stages_v1';

const STAGES = [
  {
    id: 0,
    shortName: '1 かんたん',
    difficulty: '平和わっぱ',
    title: 'ピクニックわっぱ',
    minItems: 4,
    targetFill: 100,
    widthScale: 1.0,
    heightScale: 1.12,
    chaosEnabled: false,
    chaosFirst: 99,
    chaosInterval: 99,
    megaEvery: 0,
    turnSeconds: 0,
    squishFactor: 0.80,
    burstFillThreshold: 220,
    rankThresholds: { A: 115, 'A+': 135, S: 155, 'S+': 175, 'S++': 200 },
    rankTitles: {
      B: 'ほのぼの芝生ランチ',
      A: '公園の人気ピクニック職人',
      'A+': '桜も二度見する花見山盛り',
      S: 'レジャーシートを制した爆盛り王',
      'S+': '春風すら跳ね返す限界わっぱ',
      'S++': 'ピクニックの概念を壊した伝説'
    },
    theme: {
      wallLeft: '#c99457',
      wallMid: '#e6b77d',
      wallRight: '#b88042',
      wallStroke: '#5c3818',
      innerTop: '#efe0be',
      innerBot: '#dcc496',
      matColor: '#3a6b4c',
      bandColor: '#d9480f'
    }
  },
  {
    id: 1,
    shortName: '2 ふつう',
    difficulty: '特盛ランチ',
    title: '漆黒の特盛弁当',
    minItems: 5,
    targetFill: 135,
    widthScale: 0.96,
    heightScale: 1.0,
    chaosEnabled: true,
    chaosFirst: 4,
    chaosInterval: 5,
    megaEvery: 6,
    turnSeconds: 9.0,
    squishFactor: 0.82,
    burstFillThreshold: 230,
    rankThresholds: { A: 148, 'A+': 162, S: 178, 'S+': 195, 'S++': 215 },
    rankTitles: {
      B: '堅実な昼休みサラリーマン',
      A: 'コンビニ店長も認める特盛',
      'A+': 'レンジが悲鳴を上げる重量級',
      S: '漆黒のフタをねじ伏せた職人',
      'S+': '昼休みの物理法則を粉砕した漢',
      'S++': '伝説のデカ盛り番長'
    },
    theme: {
      wallLeft: '#2b2421',
      wallMid: '#423732',
      wallRight: '#1f1917',
      wallStroke: '#120e0d',
      innerTop: '#c43227',
      innerBot: '#992119',
      matColor: '#334d66',
      bandColor: '#f0b429'
    }
  },
  {
    id: 2,
    shortName: '3 むずい',
    difficulty: 'スリム箱',
    title: 'スリム曲げわっぱ',
    minItems: 6,
    targetFill: 170,
    widthScale: 0.78,
    heightScale: 0.98,
    chaosEnabled: true,
    chaosFirst: 3,
    chaosInterval: 4,
    megaEvery: 5,
    turnSeconds: 7.5,
    squishFactor: 0.83,
    burstFillThreshold: 245,
    rankThresholds: { A: 182, 'A+': 195, S: 208, 'S+': 222, 'S++': 235 },
    rankTitles: {
      B: 'スマートな細身ランチ',
      A: '隙間ゼロの空間職人',
      'A+': 'スリム箱の限界に挑む猛者',
      S: '夕焼けの下町が誇る詰め名人',
      'S+': '空間圧縮を極めた曲げわっぱ師',
      'S++': '四次元ポケット弁当の創造主'
    },
    theme: {
      wallLeft: '#b57b3d',
      wallMid: '#d69f62',
      wallRight: '#a66b2f',
      wallStroke: '#4e2d10',
      innerTop: '#e5cfa7',
      innerBot: '#caa770',
      matColor: '#5c3d66',
      bandColor: '#c92a2a'
    }
  },
  {
    id: 3,
    shortName: '4 カオス',
    difficulty: '極限お重',
    title: '地獄の金縁お重',
    minItems: 7,
    targetFill: 210,
    widthScale: 0.84,
    heightScale: 0.86,
    chaosEnabled: true,
    chaosFirst: 2,
    chaosInterval: 3,
    megaEvery: 4,
    turnSeconds: 6.0,
    squishFactor: 0.84,
    burstFillThreshold: 270,
    rankThresholds: { A: 220, 'A+': 230, S: 240, 'S+': 250, 'S++': 260 },
    rankTitles: {
      B: '料亭の門をくぐった見習い',
      A: '金屏風に映える豪傑お重',
      'A+': '女将も腰を抜かす超絶山盛り',
      S: '紅白水引が軋む極限の匠',
      'S+': '重力を飼い慣らした料亭総長',
      'S++': '宇宙の理を破壊した弁当神'
    },
    theme: {
      wallLeft: '#1f1612',
      wallMid: '#36261e',
      wallRight: '#17100c',
      wallStroke: '#e6b422',
      innerTop: '#7a1914',
      innerBot: '#4d0e0b',
      matColor: '#6b1d2f',
      bandColor: '#e6b422'
    }
  }
];

let currentStageIndex = 0;
let bestByStage = JSON.parse(localStorage.getItem(BEST_KEY) || '{}');
let clearedStages = new Set(JSON.parse(localStorage.getItem(CLEARED_KEY) || '[]'));

function getStage() {
  return STAGES[currentStageIndex];
}

// DOM references
const openingScreenEl = document.getElementById('opening-screen');
const btnOpeningEnter = document.getElementById('btn-opening-enter');
const homeScreenEl = document.getElementById('home-screen');
const homeBgImgEl = document.getElementById('home-bg-img');
const homeStageListEl = document.getElementById('home-stage-list');
const homeClearCountEl = document.getElementById('home-clear-count');
const btnStartGame = document.getElementById('btn-start-game');
const btnHomeSound = document.getElementById('btn-home-sound');
const homeSoundIconEl = document.getElementById('home-sound-icon');

const playHudEl = document.getElementById('play-hud');
const playStageEl = document.getElementById('play-stage');
const playControlsEl = document.getElementById('play-controls');
const btnHome = document.getElementById('btn-home');
const hudStageNameEl = document.getElementById('hud-stage-name');
const hudTargetTextEl = document.getElementById('hud-target-text');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const statFillEl = document.getElementById('stat-fill');
const nextFoodPillEl = document.getElementById('next-food-pill');
const nextFoodImgEl = document.getElementById('next-food-img');
const floatingHintEl = document.getElementById('floating-hint');
const megaBannerEl = document.getElementById('mega-banner');
const megaBannerTextEl = document.getElementById('mega-banner-text');
const dangerVignetteEl = document.getElementById('danger-vignette');
const turnTimerWrapEl = document.getElementById('turn-timer-wrap');
const turnTimerFillEl = document.getElementById('turn-timer-fill');
const pressureBannerEl = document.getElementById('pressure-banner');
const pressureTextEl = document.getElementById('pressure-text');
const pressureFillEl = document.getElementById('pressure-fill');

const btnSound = document.getElementById('btn-sound');
const btnReset = document.getElementById('btn-reset');
const btnRotate = document.getElementById('btn-rotate');
const btnLid = document.getElementById('btn-lid');
const btnLidLabel = document.getElementById('btn-lid-label');
const btnLidSub = document.getElementById('btn-lid-sub');

const resultOverlay = document.getElementById('result-overlay');
const resultCardEl = document.getElementById('result-card');
const resPhotoPinEl = document.getElementById('res-photo-pin');
const resBentoPhotoEl = document.getElementById('res-bento-photo');
const burstSplashSvgEl = document.getElementById('burst-splash-svg');
const resultBadge = document.getElementById('result-badge');
const resultRank = document.getElementById('result-rank');
const resultTitle = document.getElementById('result-title');
const resScoreEl = document.getElementById('res-score');
const resBestEl = document.getElementById('res-best');
const resFillEl = document.getElementById('res-fill');
const resCountEl = document.getElementById('res-count');
const resCombosEl = document.getElementById('res-combos');
const btnNextStage = document.getElementById('btn-next-stage');
const btnShareCard = document.getElementById('btn-share-card');
const btnShareSns = document.getElementById('btn-share-sns');
const SHARE_URL = 'https://winmac924.github.io/bento-press/';
const btnResultHome = document.getElementById('btn-result-home');
const btnRetry = document.getElementById('btn-retry');

// Extra scene sprites (4 photorealistic stage backdrops & real tabby cat paw!)
const STAGE_BG_PATHS = [
  './sprites/bg_picnic.jpg',
  './sprites/kitchen_bg.jpg',
  './sprites/bg_sunset.jpg',
  './sprites/bg_ryotei.jpg'
];
const stageBgImages = STAGE_BG_PATHS.map((src) => {
  const img = new Image();
  img.src = src;
  return img;
});

const catPawImg = new Image();
catPawImg.src = './sprites/cat_paw.png';
const momHandImg = new Image();
momHandImg.src = './sprites/mom_hand.png';
const ufoImg = new Image();
ufoImg.src = './sprites/ufo.png';
const sesameOilImg = new Image();
sesameOilImg.src = './sprites/sesame_oil.png';

const bentoBoxImages = [0, 1, 2, 3].map((i) => {
  const img = new Image();
  img.src = `./sprites/bento_box_${i}.png`;
  return img;
});
const bentoLidImages = [0, 1, 2, 3].map((i) => {
  const img = new Image();
  img.src = `./sprites/bento_lid_${i}.png`;
  return img;
});

const hankoImg = new Image();
hankoImg.src = './sprites/hanko_kiwami.png';

// Game state
let width = 390;
let height = 560;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

let engine;
let world;
let bentoRect = { x: 32, y: 290, w: 326, h: 148, wall: 17 };
let lidBody = null;
let lidRestY = 74;
let lidClosedY = 280;
let lidCurrentY = 74;
let lidSpinAngle = 0;
let lidFlying = false;
let lidFlyVy = 0;
let lidFlyVx = 0;

let state = 'HOME'; // HOME | PLAYING | PRESSING | WON | BURST
let foodItems = []; // { body, food, isMega, scale, squashTimer, awakened }
let dropTotalCount = 0;
let currentPick = pickRandomFood(null, 0);
let nextPick = pickRandomFood(currentPick.food.id, 1);
let aimX = 195;
let aimAngle = 0;
let currentDropY = 120;
let dropCooldown = 0;
let hasDroppedOnce = false;

let isHoldingLid = false;
let lockElapsedMs = 0;
let creakAccumulator = 0;
let rubberBandProgress = 0;

let shakeMagnitude = 0;
let hitstopFrames = 0;
let particles = [];
let floatingTexts = [];
let steamParticles = [];
let ambientParticles = []; // Sakura petals (Stage 1), lantern sparks (Stage 3), gold leaf (Stage 4)
let cameraZoom = 1.0;

// Thrill & Suspense state
let turnTimeLeftMs = 0;
let lastUrgentSecond = -1;
let heartbeatCooldownMs = 0;
let dangerLevel = 0; // 0..1 drives red vignette + heartbeat
let balanceBonusTotal = 0;
let teeteringItem = null;
let teeterDurationMs = 0;

// Unpredictable Chaos Event System
let activeChaos = null; // { type, elapsedMs, durationMs, ... }
let dropsUntilNextChaos = 4; // First chaos hits around 4-5 drops when you feel confident!
let lastChaosType = null;
let chaosSurvivedCount = 0;

let lastWinSnapshot = null;

const STAGE_KANJI = ['壱', '弐', '参', '四'];
const STAGE_BADGES = ['易', '並', '難', '極'];

function syncHomeBackdrop() {
  const nextSrc = STAGE_BG_PATHS[currentStageIndex];
  if (!homeBgImgEl || homeBgImgEl.getAttribute('src') === nextSrc) return;
  homeBgImgEl.classList.add('switching');
  setTimeout(() => {
    homeBgImgEl.setAttribute('src', nextSrc);
    homeBgImgEl.classList.remove('switching');
  }, 110);
}

function renderHomeScreen() {
  syncHomeBackdrop();
  homeClearCountEl.textContent = `${clearedStages.size} / ${STAGES.length}`;
  homeStageListEl.innerHTML = '';
  for (const st of STAGES) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `home-stage-card bg-stage-${st.id}${st.id === currentStageIndex ? ' selected' : ''}`;
    const best = Number(bestByStage[st.id] || 0);
    const diffBadgeHtml = st.id === 3
      ? '<img src="./sprites/hanko_kiwami.png" alt="極" class="stage-diff-kiwami" />'
      : `<span class="stage-diff-stamp">${STAGE_BADGES[st.id]}</span>`;
    card.innerHTML = `
      <div class="stage-card-top">
        <span class="stage-kanji">${STAGE_KANJI[st.id]}</span>
        ${diffBadgeHtml}
      </div>
      ${clearedStages.has(st.id) ? '<span class="home-stage-stamp">完封</span>' : ''}
      <div class="stage-card-bottom">
        <span class="home-stage-name">${st.title}</span>
        ${best > 0 ? `<span class="home-stage-best">${best.toLocaleString()} 点</span>` : ''}
      </div>
    `;
    card.addEventListener('click', () => {
      sound.ensureContext();
      sound.playTaikoSlam(1.15);
      currentStageIndex = st.id;
      renderHomeScreen();
    });
    homeStageListEl.appendChild(card);
  }
}

function showHomeScreen() {
  if (activeChaos) endActiveChaos();
  sound.stopBgm();
  state = 'HOME';
  isHoldingLid = false;
  dangerVignetteEl.style.opacity = '0';
  openingScreenEl.classList.add('hidden');
  homeScreenEl.classList.remove('hidden');
  playStageEl.classList.add('hidden');
  renderHomeScreen();
}

function enterPlayScreen() {
  openingScreenEl.classList.add('hidden');
  homeScreenEl.classList.add('hidden');
  playStageEl.classList.remove('hidden');
  resetGame();
}

function getDynamicDropY() {
  const baseDropY = Math.max(104, bentoRect.y - 108);
  if (foodItems.length === 0) return baseDropY;
  const highestY = getHighestFoodY();
  // Smoothly lift drop point above the stacked mountain while clearing the floating HUD
  return Math.max(92, Math.min(baseDropY, highestY - 76));
}

function computeLayout() {
  const st = getStage();
  const rect = canvas.parentElement.getBoundingClientRect();
  width = Math.max(300, Math.floor(rect.width));
  height = Math.max(380, Math.floor(rect.height));
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const baseW = Math.min(340, Math.max(264, width - 44));
  const baseH = Math.min(182, Math.max(148, Math.floor(height * 0.24)));
  const boxW = Math.round(baseW * st.widthScale);
  const boxH = Math.round(baseH * st.heightScale);
  const boxX = (width - boxW) / 2;
  // Leave clean space at bottom for the floating wooden knob & lid press button!
  const boxY = height - boxH - Math.max(114, Math.floor(height * 0.16));

  bentoRect = { x: boxX, y: boxY, w: boxW, h: boxH, wall: 17 };
  lidRestY = Math.max(96, boxY - 178);
  lidClosedY = boxY - 8;
  if (state === 'PLAYING') {
    lidCurrentY = lidRestY;
    aimX = Math.min(boxX + boxW - 34, Math.max(boxX + 34, aimX || width / 2));
  }
}

function buildWorld() {
  if (engine) {
    World.clear(engine.world, false);
    Engine.clear(engine);
  }
  engine = Engine.create({
    gravity: { x: 0, y: 1.55 },
    positionIterations: 10,
    velocityIterations: 8
  });
  world = engine.world;

  const { x, y, w, h, wall } = bentoRect;
  const wallOpts = {
    isStatic: true,
    friction: 0.78,
    restitution: 0.1,
    label: 'bento:wall'
  };

  const floor = Bodies.rectangle(x + w / 2, y + h + wall / 2, w + wall * 2, wall, wallOpts);
  const leftWall = Bodies.rectangle(x - wall / 2, y + h / 2, wall, h + wall, wallOpts);
  const rightWall = Bodies.rectangle(x + w + wall / 2, y + h / 2, wall, h + wall, wallOpts);

  lidBody = Bodies.rectangle(x + w / 2, lidRestY, w + wall * 1.45, 24, {
    isStatic: true,
    friction: 0.75,
    restitution: 0.04,
    collisionFilter: { category: 0x0002, mask: 0x0001 },
    label: 'bento:lid'
  });

  World.add(world, [floor, leftWall, rightWall]);

  Events.on(engine, 'collisionStart', (event) => {
    if (state === 'WON' || state === 'BURST') return;
    for (const pair of event.pairs) {
      const speed = Math.hypot(
        pair.bodyA.velocity.x - pair.bodyB.velocity.x,
        pair.bodyA.velocity.y - pair.bodyB.velocity.y
      );
      if (speed > 2.4) {
        const lblA = pair.bodyA.label || '';
        const lblB = pair.bodyB.label || '';
        const foodLbl = lblA.startsWith('food:') ? lblA : lblB.startsWith('food:') ? lblB : '';
        const foodId = foodLbl ? foodLbl.slice(5) : '';
        const hitBox = lblA.startsWith('bento:') || lblB.startsWith('bento:');
        const boxMat = (currentStageIndex === 1 || currentStageIndex === 3) ? 'lacquer' : 'wood';
        sound.playKnock(Math.min(1, speed / 11), foodId, hitBox, boxMat);
        for (const it of foodItems) {
          if (it.body === pair.bodyA || it.body === pair.bodyB) {
            it.squashTimer = Math.min(1, speed / 9);
          }
        }
        if (speed > 5.0) {
          const midX = (pair.bodyA.position.x + pair.bodyB.position.x) / 2;
          const midY = (pair.bodyA.position.y + pair.bodyB.position.y) / 2;
          spawnPuff(midX, midY, 5, 'rgba(255, 248, 232, 0.9)');
        }
      }
    }
  });
}

function resetGame() {
  const st = getStage();
  computeLayout();
  buildWorld();
  state = 'PLAYING';
  foodItems = [];
  dropTotalCount = 0;
  currentPick = pickRandomFood(null, 0, st.megaEvery);
  nextPick = pickRandomFood(currentPick.food.id, 1, st.megaEvery);
  aimX = width / 2;
  aimAngle = 0;
  currentDropY = Math.max(58, bentoRect.y - 108);
  dropCooldown = 0;
  isHoldingLid = false;
  lockElapsedMs = 0;
  rubberBandProgress = 0;
  lidCurrentY = lidRestY;
  lidFlying = false;
  lidSpinAngle = 0;
  shakeMagnitude = 0;
  hitstopFrames = 0;
  particles = [];
  floatingTexts = [];
  steamParticles = [];
  ambientParticles = [];
  cameraZoom = 1.0;
  turnTimeLeftMs = st.turnSeconds * 1000;
  lastUrgentSecond = -1;
  heartbeatCooldownMs = 0;
  dangerLevel = 0;
  balanceBonusTotal = 0;
  teeteringItem = null;
  teeterDurationMs = 0;
  activeChaos = null;
  dropsUntilNextChaos = st.chaosEnabled ? st.chaosFirst : 999;
  chaosSurvivedCount = 0;
  sound.startBgm(st.id);
  lastWinSnapshot = null;

  dangerVignetteEl.style.opacity = '0';
  turnTimerWrapEl.classList.toggle('hidden', st.turnSeconds <= 0);
  resultOverlay.classList.add('hidden');
  pressureBannerEl.classList.add('hidden');
  btnLid.classList.remove('pressing');
  updateHUD();
}

// ======================================================
// UNPREDICTABLE BAKA-GAME HAPPENINGS (Show, Don't Tell!)
// ======================================================
function triggerRandomChaos() {
  if (state !== 'PLAYING' || activeChaos || foodItems.length < 2) return;

  const types = ['cat', 'zerog', 'mom', 'awaken', 'oil'].filter((t) => t !== lastChaosType);
  const chosen = types[Math.floor(Math.random() * types.length)];
  lastChaosType = chosen;

  if (chosen === 'cat') {
    const fromRight = Math.random() < 0.5;
    let target = foodItems[0];
    for (const it of foodItems) {
      if (it.body.position.y < target.body.position.y) target = it;
    }
    activeChaos = {
      type: 'cat',
      elapsedMs: 0,
      durationMs: 2100,
      fromRight,
      targetY: Math.max(bentoRect.y - 30, target.body.position.y),
      swiped: false
    };
  } else if (chosen === 'zerog') {
    sound.playZeroG();
    engine.gravity.y = -0.22;
    for (const it of foodItems) {
      Body.setVelocity(it.body, {
        x: (Math.random() - 0.5) * 1.4,
        y: -1.6 - Math.random() * 1.6
      });
      Body.setAngularVelocity(it.body, (Math.random() - 0.5) * 0.14);
    }
    activeChaos = {
      type: 'zerog',
      elapsedMs: 0,
      durationMs: 2900
    };
  } else if (chosen === 'mom') {
    sound.playMomPop();
    const fromRight = Math.random() < 0.5;
    const momLines = [
      'まだ隙間あるじゃん！',
      'あら、すきま発見♡',
      '野菜も入れとくね〜',
      '彩りにトマト足すわよ！'
    ];
    const line = momLines[Math.floor(Math.random() * momLines.length)];
    // Sweep 5 drop positions across the bento box from entry side to far side
    const dropXs = [];
    for (let i = 0; i < 5; i++) {
      const frac = 0.14 + (i / 4) * 0.72 + (Math.random() - 0.5) * 0.06;
      const clamped = Math.max(0.12, Math.min(0.88, fromRight ? 1 - frac : frac));
      dropXs.push(bentoRect.x + bentoRect.w * clamped);
    }
    const baseY = Math.max(108, Math.min(currentDropY - 8, bentoRect.y - 108));
    activeChaos = {
      type: 'mom',
      elapsedMs: 0,
      durationMs: 2450,
      spawned: 0,
      fromRight,
      line,
      dropXs,
      handX: fromRight ? width + 90 : -90,
      handY: baseY,
      baseY,
      lastDropTime: -999
    };
  } else if (chosen === 'awaken') {
    const target = foodItems.find((it) => it.food.id === 'tako') || foodItems[foodItems.length - 1];
    target.awakened = true;
    sound.playBoing();
    activeChaos = {
      type: 'awaken',
      elapsedMs: 0,
      durationMs: 2500,
      target,
      hopTimer: 0
    };
  } else if (chosen === 'oil') {
    const savedProps = foodItems.map((it) => ({
      item: it,
      friction: it.body.friction,
      restitution: it.body.restitution
    }));
    sound.playOilPour();
    activeChaos = {
      type: 'oil',
      elapsedMs: 0,
      durationMs: 3600,
      savedProps,
      oilApplied: false,
      dropTimer: 0
    };
  }
}

function updateActiveChaos(dtMs) {
  if (!activeChaos) return;
  activeChaos.elapsedMs += dtMs;

  if (activeChaos.type === 'cat') {
    // Paw winds up for 750ms, then SWIPES across the top of the bento!
    if (!activeChaos.swiped && activeChaos.elapsedMs >= 750) {
      activeChaos.swiped = true;
      sound.playCatSwipe();
      shakeMagnitude = Math.max(shakeMagnitude, 8);
      const dir = activeChaos.fromRight ? -1 : 1;
      for (const it of foodItems) {
        if (Math.abs(it.body.position.y - activeChaos.targetY) < 62) {
          Body.setVelocity(it.body, {
            x: dir * (4.2 + Math.random() * 2.4),
            y: -2.5 - Math.random() * 1.8
          });
          Body.setAngularVelocity(it.body, dir * 0.25);
        }
      }
      spawnPuff(bentoRect.x + bentoRect.w / 2, activeChaos.targetY, 10, '#fff5e4');
    }
  } else if (activeChaos.type === 'zerog') {
    // Keep floating gently inside bounds so it doesn't just fly off screen unfairly
    for (const it of foodItems) {
      if (it.body.position.y < bentoRect.y - 95) {
        Body.setVelocity(it.body, { x: it.body.velocity.x * 0.9, y: 0.6 });
      }
      if (it.body.position.x < bentoRect.x + 28) {
        Body.setVelocity(it.body, { x: Math.abs(it.body.velocity.x) + 0.5, y: it.body.velocity.y });
      } else if (it.body.position.x > bentoRect.x + bentoRect.w - 28) {
        Body.setVelocity(it.body, { x: -Math.abs(it.body.velocity.x) - 0.5, y: it.body.velocity.y });
      }
    }
  } else if (activeChaos.type === 'mom') {
    // Mom's hand sweeps across the top of the bento and drops 5 cherry tomatoes from her fingertips!
    const t = activeChaos.elapsedMs;
    const startDropMs = 460;
    const stepMs = 290;
    const endDropsMs = startDropMs + stepMs * 4;
    const entryX = activeChaos.fromRight ? width + 110 : -110;

    let targetX = activeChaos.dropXs[0];
    if (t < startDropMs) {
      const p = Math.min(1, t / startDropMs);
      const ease = 1 - Math.pow(1 - p, 3);
      targetX = entryX + (activeChaos.dropXs[0] - entryX) * ease;
    } else if (t <= endDropsMs + 220) {
      const idx = Math.min(4, Math.floor((t - startDropMs) / stepMs));
      const nextIdx = Math.min(4, idx + 1);
      const localP = Math.min(1, ((t - startDropMs) % stepMs) / stepMs);
      const smoothP = localP * localP * (3 - 2 * localP);
      targetX = activeChaos.dropXs[idx] + (activeChaos.dropXs[nextIdx] - activeChaos.dropXs[idx]) * smoothP;
    } else {
      const p = Math.min(1, (t - (endDropsMs + 220)) / Math.max(1, activeChaos.durationMs - (endDropsMs + 220)));
      const ease = p * p;
      targetX = activeChaos.dropXs[4] + (entryX - activeChaos.dropXs[4]) * ease;
    }

    const dropBounce = Math.max(0, 1 - (t - activeChaos.lastDropTime) / 140);
    activeChaos.handX = targetX;
    activeChaos.handY = activeChaos.baseY + Math.sin(t * 0.012) * 4 + dropBounce * 10;

    if (t >= startDropMs) {
      const desired = Math.min(5, Math.floor((t - startDropMs) / stepMs) + 1);
      while (activeChaos.spawned < desired) {
        const dropIdx = activeChaos.spawned;
        activeChaos.spawned += 1;
        activeChaos.lastDropTime = t;
        const tomatoFood = FOOD_MAP.tomato;
        const sx = activeChaos.dropXs[dropIdx] || activeChaos.handX;
        const sy = activeChaos.handY + 18;
        const body = tomatoFood.createBody(sx, sy, Math.random() * Math.PI, 1.0);
        body.collisionFilter.category = 0x0001;
        Body.setVelocity(body, { x: (Math.random() - 0.5) * 1.8, y: 2.2 });
        World.add(world, body);
        foodItems.push({ body, food: tomatoFood, isMega: false, scale: 1.0, squashTimer: 0 });
        spawnPuff(sx, sy, 4, '#ff6b6b');
        sound.playDrop(0.52);
        updateHUD();
      }
    }
  } else if (activeChaos.type === 'awaken') {
    activeChaos.hopTimer += dtMs;
    if (activeChaos.hopTimer >= 360) {
      activeChaos.hopTimer = 0;
      const t = activeChaos.target;
      if (t && t.body) {
        // Jump inward toward center so it's chaotic comedy without unfair instant-death
        const centerX = bentoRect.x + bentoRect.w / 2;
        const inward = (centerX - t.body.position.x) * 0.025;
        Body.setVelocity(t.body, {
          x: inward + (Math.random() - 0.5) * 4.5,
          y: -5.8 - Math.random() * 2.2
        });
        Body.setAngularVelocity(t.body, (Math.random() - 0.5) * 0.38);
        sound.playBoing();
        spawnPuff(t.body.position.x, t.body.position.y + 12, 6, '#ff6b6b');
      }
    }
  } else if (activeChaos.type === 'oil') {
    // Bottle tilts in and pours golden sesame oil into the bento box!
    if (!activeChaos.oilApplied && activeChaos.elapsedMs >= 520) {
      activeChaos.oilApplied = true;
      sound.playBoing();
      for (const it of foodItems) {
        it.oily = true;
        it.body.friction = 0.01;
        it.body.restitution = 0.86;
        Body.setVelocity(it.body, {
          x: (Math.random() - 0.5) * 4.8,
          y: -1.8
        });
      }
    }
    if (activeChaos.elapsedMs >= 420 && activeChaos.elapsedMs <= 2100) {
      activeChaos.dropTimer += dtMs;
      if (activeChaos.dropTimer >= 70) {
        activeChaos.dropTimer = 0;
        spawnPuff(bentoRect.x + bentoRect.w * 0.55 + (Math.random() - 0.5) * 40, bentoRect.y + 18, 2, 'rgba(245, 185, 32, 0.92)');
      }
    }
    // Dripping golden oil drops off oily food items!
    if (activeChaos.oilApplied && Math.random() < 0.16 && foodItems.length > 0) {
      const pick = foodItems[Math.floor(Math.random() * foodItems.length)];
      particles.push({
        x: pick.body.position.x + (Math.random() - 0.5) * 28,
        y: pick.body.position.y + 10,
        vx: (Math.random() - 0.5) * 0.6,
        vy: 1.4 + Math.random() * 1.4,
        size: 3.2 + Math.random() * 2.2,
        color: 'rgba(255, 204, 48, 0.92)',
        life: 0.75,
        decay: 0.035,
        shape: 'circle'
      });
    }
  }

  if (activeChaos.elapsedMs >= activeChaos.durationMs) {
    endActiveChaos();
  }
}

function endActiveChaos() {
  if (!activeChaos) return;
  if (activeChaos.type === 'zerog') {
    engine.gravity.y = 1.55;
    shakeMagnitude = Math.max(shakeMagnitude, 6);
  } else if (activeChaos.type === 'awaken' && activeChaos.target) {
    activeChaos.target.awakened = false;
  } else if (activeChaos.type === 'oil' && activeChaos.savedProps) {
    for (const s of activeChaos.savedProps) {
      s.item.oily = false;
      s.item.body.friction = s.friction;
      s.item.body.restitution = s.restitution;
    }
  }
  activeChaos = null;
  chaosSurvivedCount += 1;
  updateHUD();
}

function getBoxMetrics() {
  const innerArea = bentoRect.w * bentoRect.h;
  const totalFoodArea = foodItems.reduce(
    (sum, it) => sum + it.food.areaEstimate * (it.scale * it.scale),
    0
  );
  const fillRatio = innerArea > 0 ? totalFoodArea / (innerArea * 0.72) : 0;
  const fillPercent = Math.round(fillRatio * 100);

  const combos = evaluateCombos(foodItems);
  if (chaosSurvivedCount >= 1) {
    combos.push({
      id: 'chaos',
      label: `ハプニング生還×${chaosSurvivedCount} +${chaosSurvivedCount * 20}%`,
      bonus: chaosSurvivedCount * 0.20
    });
  }
  const comboBonus = combos.reduce((acc, c) => acc + c.bonus, 0);

  let highestY = bentoRect.y + bentoRect.h;
  for (const it of foodItems) {
    if (it.body.bounds.min.y < highestY) highestY = it.body.bounds.min.y;
  }
  const overflowPx = Math.max(0, bentoRect.y - highestY);
  const cramMultiplier = 1 + Math.min(3.0, (fillPercent / 100) * 0.85 + (overflowPx / 100) * 1.25);

  const baseSum = foodItems.reduce(
    (sum, it) => sum + it.food.baseScore * (it.isMega ? 2 : 1),
    0
  );
  const totalKcal = foodItems.reduce(
    (sum, it) => sum + Math.round(it.food.kcal * (it.isMega ? 1.8 : 1)),
    0
  );
  const estimatedScore = Math.round(baseSum * cramMultiplier * (1 + comboBonus)) + balanceBonusTotal;

  return { fillPercent, estimatedScore, totalKcal, combos, cramMultiplier, overflowPx };
}

function updateHUD() {
  const st = getStage();
  const { fillPercent } = getBoxMetrics();
  hudStageNameEl.textContent = st.title;
  hudTargetTextEl.textContent = `/ ${st.targetFill}%`;
  statFillEl.textContent = `${fillPercent}%`;
  statFillEl.classList.toggle('over-limit', fillPercent >= st.targetFill);
  if (state === 'PLAYING') {
    sound.setBgmTension(fillPercent >= st.targetFill);
  }

  nextFoodImgEl.src = nextPick.food.spritePath;
  nextFoodImgEl.alt = nextPick.food.name;
  nextFoodPillEl.classList.toggle('mega', nextPick.isMega);
  nextFoodPillEl.querySelector('.next-mini-label').textContent = nextPick.isMega ? '特大' : '次';
  nextFoodPillEl.title = nextPick.isMega ? `特大 ${nextPick.food.name}` : `次：${nextPick.food.name}`;

  if (currentPick.isMega && state === 'PLAYING' && !activeChaos) {
    megaBannerTextEl.textContent = `${currentPick.food.name} 襲来!!`;
    megaBannerEl.classList.remove('hidden');
  } else {
    megaBannerEl.classList.add('hidden');
  }

  const remaining = Math.max(0, st.minItems - foodItems.length);
  const fillReady = fillPercent >= st.targetFill;
  if (state !== 'PLAYING' && state !== 'PRESSING') {
    btnLid.disabled = true;
  } else if (remaining > 0) {
    btnLid.disabled = true;
    btnLidLabel.textContent = `あと${remaining}品つめよう`;
    btnLidSub.textContent = `目標：${st.minItems}品以上 ＆ ${st.targetFill}%`;
  } else if (!fillReady) {
    btnLid.disabled = true;
    btnLidLabel.textContent = `目標 ${st.targetFill}% まであと少し！`;
    btnLidSub.textContent = `現在 ${fillPercent}%（もう1品つめよう）`;
  } else {
    btnLid.disabled = false;
    btnLidLabel.textContent = isHoldingLid ? 'ギギギ… 物理をねじ伏せろ!!' : 'フタを閉める！（長押し）';
    btnLidSub.textContent =
      fillPercent >= st.targetFill + 25
        ? `限界突破 ${fillPercent}%！このまま完封できるか!?`
        : `目標${st.targetFill}%達成！欲張って倍率UPもOK`;
  }
}

function dropCurrentFood() {
  if (state !== 'PLAYING' || dropCooldown > 0) return;

  const { x, w } = bentoRect;
  const spawnX = Math.min(x + w - 26, Math.max(x + 26, aimX));
  const spawnY = currentDropY;

  const scale = currentPick.isMega ? 1.32 : 1.0;
  const body = currentPick.food.createBody(spawnX, spawnY, aimAngle, scale);
  body.collisionFilter.category = 0x0001;
  World.add(world, body);
  foodItems.push({
    body,
    food: currentPick.food,
    isMega: currentPick.isMega,
    scale,
    squashTimer: 0,
    awakened: false
  });

  sound.playDrop(currentPick.food.weight * scale, currentPick.food.id, currentPick.isMega);
  spawnPuff(spawnX, spawnY + 14, currentPick.isMega ? 14 : 6, 'rgba(255, 250, 238, 0.92)');
  shakeMagnitude = Math.max(shakeMagnitude, currentPick.food.weight * (currentPick.isMega ? 4.5 : 2.2));

  if (currentPick.isMega) {
    floatingTexts.push({
      x: spawnX,
      y: spawnY - 12,
      text: 'ドォォン!! 特大投下!!',
      color: '#d63c2f',
      life: 1
    });
  }

  if (!hasDroppedOnce) {
    hasDroppedOnce = true;
    floatingHintEl.classList.add('fade-out');
  }

  const st = getStage();
  dropTotalCount += 1;
  currentPick = nextPick;
  nextPick = pickRandomFood(currentPick.food.id, dropTotalCount + 1, st.megaEvery);
  aimAngle = 0;
  dropCooldown = 14;
  turnTimeLeftMs = st.turnSeconds * 1000;
  lastUrgentSecond = -1;

  // Countdown to next unpredictable chaos happening (stage-specific!)
  if (st.chaosEnabled && !activeChaos) {
    dropsUntilNextChaos -= 1;
    if (dropsUntilNextChaos <= 0 && foodItems.length >= st.chaosFirst) {
      dropsUntilNextChaos = st.chaosInterval + Math.floor(Math.random() * 2);
      setTimeout(() => {
        if (state === 'PLAYING' && !activeChaos) triggerRandomChaos();
      }, 420);
    }
  }

  updateHUD();
}

function startPressingLid() {
  const st = getStage();
  const { fillPercent } = getBoxMetrics();
  if (state !== 'PLAYING' || foodItems.length < st.minItems || fillPercent < st.targetFill) return;
  if (activeChaos) endActiveChaos();
  state = 'PRESSING';
  sound.setBgmDuck(true);
  isHoldingLid = true;
  lockElapsedMs = 0;
  creakAccumulator = 0;

  // Soften/compress food collision bodies while lid presses so realistic piles tuck in smoothly
  const sf = st.squishFactor;
  for (const it of foodItems) {
    if (!it.squishedForLid) {
      Body.scale(it.body, sf, sf);
      it.squishedForLid = sf;
    }
    it.body.restitution = 0.01;
  }

  lidCurrentY = Math.min(lidRestY, getHighestFoodY() - 42);
  Body.setPosition(lidBody, { x: bentoRect.x + bentoRect.w / 2, y: lidCurrentY });
  World.add(world, lidBody);

  btnLid.classList.add('pressing');
  pressureBannerEl.classList.remove('hidden');
  updateHUD();
}

function releaseLidEarly() {
  if (state !== 'PRESSING') return;
  isHoldingLid = false;
  state = 'PLAYING';
  sound.setBgmDuck(false);
  lockElapsedMs = 0;
  World.remove(world, lidBody);
  for (const it of foodItems) {
    if (it.squishedForLid) {
      const inv = 1 / it.squishedForLid;
      Body.scale(it.body, inv, inv);
      it.squishedForLid = false;
    }
  }
  lidCurrentY = lidRestY;
  btnLid.classList.remove('pressing');
  pressureBannerEl.classList.add('hidden');
  pressureFillEl.style.width = '0%';
  updateHUD();
}

function getHighestFoodY() {
  let minY = bentoRect.y;
  for (const it of foodItems) {
    if (it.body.bounds.min.y < minY) minY = it.body.bounds.min.y;
  }
  return minY;
}

function checkSpillOut() {
  const { x, y, w, h } = bentoRect;
  const sideMargin = state === 'PRESSING' ? 58 : 34;
  const dropLineY = state === 'PRESSING' ? y + h * 0.55 : y + h * 0.45;
  for (const it of foodItems) {
    const pos = it.body.position;
    const escapedSides = (pos.x < x - sideMargin || pos.x > x + w + sideMargin) && pos.y > dropLineY;
    const fellOffBottom = pos.y > y + h + 45;
    if (escapedSides || fellOffBottom) {
      return it;
    }
  }
  return null;
}

function triggerWin() {
  if (activeChaos) endActiveChaos();
  state = 'WON';
  isHoldingLid = false;
  rubberBandProgress = 0;
  hitstopFrames = 5;
  shakeMagnitude = 12;
  btnLid.classList.remove('pressing');
  pressureBannerEl.classList.add('hidden');
  sound.stopBgm();
  sound.playSnapWin();

  const st = getStage();
  const metrics = getBoxMetrics();
  if (metrics.estimatedScore > Number(bestByStage[st.id] || 0)) {
    bestByStage[st.id] = metrics.estimatedScore;
    localStorage.setItem(BEST_KEY, JSON.stringify(bestByStage));
  }
  clearedStages.add(st.id);
  localStorage.setItem(CLEARED_KEY, JSON.stringify([...clearedStages]));
  lastWinSnapshot = {
    won: true,
    ...metrics,
    itemCount: foodItems.length,
    stageId: st.id,
    stageTitle: st.title,
    stageKanji: STAGE_KANJI[st.id]
  };

  const colors = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#ff6b6b'];
  for (let i = 0; i < 72; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.0;
    const speed = 4.5 + Math.random() * 9.5;
    particles.push({
      x: bentoRect.x + bentoRect.w / 2 + (Math.random() - 0.5) * bentoRect.w * 0.85,
      y: bentoRect.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.5,
      size: 6 + Math.random() * 5,
      color: colors[i % colors.length],
      life: 1,
      decay: 0.011 + Math.random() * 0.01,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
      shape: 'confetti'
    });
  }

  floatingTexts.push({
    x: bentoRect.x + bentoRect.w / 2,
    y: bentoRect.y - 26,
    text: 'パチン!! 完封勝利!!',
    color: '#2c7a4b',
    life: 1
  });

  updateHUD();
  setTimeout(() => showResultModal(true, metrics, null), 800);
}

function triggerBurst(escapedItem) {
  const chaosAtFail = activeChaos ? activeChaos.type : null;
  if (activeChaos) endActiveChaos();
  state = 'BURST';
  isHoldingLid = false;
  hitstopFrames = 10;
  shakeMagnitude = 20;
  btnLid.classList.remove('pressing');
  pressureBannerEl.classList.add('hidden');
  sound.stopBgm();
  sound.playBurstFail();

  World.remove(world, lidBody);
  lidFlying = true;
  lidFlyVy = -16;
  lidFlyVx = (Math.random() - 0.5) * 9;

  for (const it of foodItems) {
    Body.setVelocity(it.body, {
      x: (Math.random() - 0.5) * 14,
      y: -7 - Math.random() * 10
    });
    Body.setAngularVelocity(it.body, (Math.random() - 0.5) * 0.5);
  }

  const boomX = escapedItem ? escapedItem.body.position.x : bentoRect.x + bentoRect.w / 2;
  const boomY = escapedItem ? escapedItem.body.position.y : bentoRect.y;
  spawnPuff(boomX, boomY, 26, '#ff5938');

  floatingTexts.push({
    x: bentoRect.x + bentoRect.w / 2,
    y: bentoRect.y - 26,
    text: 'ボォォン!! フタ大爆発!!',
    color: '#d63c2f',
    life: 1
  });

  const st = getStage();
  const metrics = getBoxMetrics();
  lastWinSnapshot = {
    won: false,
    ...metrics,
    itemCount: foodItems.length,
    stageId: st.id,
    stageTitle: st.title,
    stageKanji: STAGE_KANJI[st.id],
    snapshotUrl: captureBentoPhotoDataURL()
  };
  updateHUD();
  setTimeout(() => showResultModal(false, metrics, escapedItem, chaosAtFail), 960);
}

function captureBentoPhotoDataURL() {
  // Crop snugly around the packed bento box on the live canvas!
  const padX = 28;
  const padTop = 70;
  const padBot = 30;
  const sx = Math.max(0, Math.floor((bentoRect.x - bentoRect.wall - padX) * dpr));
  const sy = Math.max(0, Math.floor((bentoRect.y - padTop) * dpr));
  const sw = Math.min(canvas.width - sx, Math.floor((bentoRect.w + (bentoRect.wall + padX) * 2) * dpr));
  const sh = Math.min(canvas.height - sy, Math.floor((bentoRect.h + bentoRect.wall + padTop + padBot) * dpr));
  if (sw <= 0 || sh <= 0) return '';
  const off = document.createElement('canvas');
  off.width = 280;
  off.height = Math.round((sh / sw) * 280);
  const c = off.getContext('2d');
  c.drawImage(canvas, sx, sy, sw, sh, 0, 0, off.width, off.height);
  return off.toDataURL('image/jpeg', 0.88);
}

function showResultModal(won, metrics, escapedItem, chaosAtFail = null) {
  resultOverlay.classList.remove('hidden');

  if (won) {
    const st = getStage();
    const th = st.rankThresholds;
    let rank = 'B';
    if (metrics.fillPercent >= th['S++']) {
      rank = 'S++';
    } else if (metrics.fillPercent >= th['S+']) {
      rank = 'S+';
    } else if (metrics.fillPercent >= th.S) {
      rank = 'S';
    } else if (metrics.fillPercent >= th['A+']) {
      rank = 'A+';
    } else if (metrics.fillPercent >= th.A) {
      rank = 'A';
    }
    const title = st.rankTitles[rank] || st.rankTitles.B;

    const photoUrl = captureBentoPhotoDataURL();
    if (lastWinSnapshot) lastWinSnapshot.snapshotUrl = photoUrl;
    if (photoUrl) {
      resBentoPhotoEl.src = photoUrl;
      resPhotoPinEl.classList.remove('hidden');
      resultCardEl.classList.add('has-photo');
    } else {
      resPhotoPinEl.classList.add('hidden');
      resultCardEl.classList.remove('has-photo');
    }
    burstSplashSvgEl.classList.add('hidden');

    const stageBest = Number(bestByStage[getStage().id] || 0);
    resultBadge.textContent = 'パチン!! 完封成功';
    resultBadge.classList.remove('burst');
    resultRank.textContent = rank;
    resultRank.classList.remove('burst');
    resultTitle.textContent = title;
    resScoreEl.textContent = metrics.estimatedScore.toLocaleString();
    resBestEl.textContent = stageBest.toLocaleString();
    resFillEl.textContent = `${metrics.fillPercent}%`;
    resCountEl.textContent = `${foodItems.length}品 / ${metrics.totalKcal}kcal`;
    btnShareCard.classList.remove('hidden');
    btnShareCard.querySelector('span').textContent = '画像保存';
    btnShareSns.querySelector('span').textContent = '結果をシェア';
    if (currentStageIndex < STAGES.length - 1) {
      btnNextStage.classList.remove('hidden');
      btnNextStage.textContent = `次へ：${STAGES[currentStageIndex + 1].title} →`;
    } else {
      btnNextStage.classList.add('hidden');
    }
  } else {
    btnNextStage.classList.add('hidden');
    resPhotoPinEl.classList.add('hidden');
    resultCardEl.classList.remove('has-photo');
    burstSplashSvgEl.classList.remove('hidden');

    const culpritName = escapedItem
      ? `${escapedItem.isMega ? '特大' : ''}${escapedItem.food.name}`
      : null;
    resultBadge.textContent = '大惨事!! 弁当崩壊';
    resultBadge.classList.add('burst');
    resultRank.textContent = '爆散!!';
    resultRank.classList.add('burst');

    if (chaosAtFail === 'cat') {
      resultTitle.textContent = `飼い猫に「${culpritName || 'おかず'}」を弾き飛ばされた！`;
    } else if (chaosAtFail === 'mom') {
      resultTitle.textContent = 'お母さんの親切プチトマトで決壊した！';
    } else if (chaosAtFail === 'awaken') {
      resultTitle.textContent = `自我に目覚めた「${culpritName || 'おかず'}」が脱走！`;
    } else if (chaosAtFail === 'oil') {
      resultTitle.textContent = 'ごま油でツルッと大惨事になった！';
    } else {
      resultTitle.textContent = culpritName
        ? `「${culpritName}」が脱走しました！`
        : '圧力が限界を超えてフタが成層圏へ旅立った！';
    }
    const stageBest = Number(bestByStage[getStage().id] || 0);
    resScoreEl.textContent = '0';
    resBestEl.textContent = stageBest.toLocaleString();
    resFillEl.textContent = `${metrics.fillPercent}%`;
    resCountEl.textContent = `${foodItems.length}品 / ${metrics.totalKcal}kcal`;
    btnShareCard.classList.remove('hidden');
    btnShareCard.querySelector('span').textContent = '画像保存';
    btnShareSns.querySelector('span').textContent = '爆散をシェア';
  }

  resCombosEl.innerHTML = '';
  for (const c of metrics.combos) {
    const tag = document.createElement('span');
    tag.className = 'combo-tag';
    tag.textContent = c.label;
    resCombosEl.appendChild(tag);
  }
}

function buildShareCardCanvas() {
  if (!lastWinSnapshot) return;
  const snap = lastWinSnapshot;
  const off = document.createElement('canvas');
  // 1080 x 1350 (4:5 golden ratio for X / Instagram / LINE)
  const cw = 1080;
  const ch = 1350;
  off.width = cw;
  off.height = ch;
  const c = off.getContext('2d');

  // 1. Stage photorealistic backdrop + rich warm dark vignette
  const bgImg = stageBgImages[snap.stageId ?? currentStageIndex];
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const cardRatio = cw / ch;
    let dw = cw;
    let dh = ch;
    let dx = 0;
    let dy = 0;
    if (cardRatio > imgRatio) {
      dh = cw / imgRatio;
      dy = (ch - dh) / 2;
    } else {
      dw = ch * imgRatio;
      dx = (cw - dw) / 2;
    }
    c.drawImage(bgImg, dx, dy, dw, dh);
  }
  const scrim = c.createLinearGradient(0, 0, 0, ch);
  scrim.addColorStop(0, 'rgba(18, 10, 6, 0.78)');
  scrim.addColorStop(0.45, 'rgba(22, 13, 8, 0.56)');
  scrim.addColorStop(1, 'rgba(14, 7, 4, 0.9)');
  c.fillStyle = scrim;
  c.fillRect(0, 0, cw, ch);

  // Outer gold-trimmed washi poster frame
  c.strokeStyle = 'rgba(244, 193, 93, 0.55)';
  c.lineWidth = 6;
  c.strokeRect(28, 28, cw - 56, ch - 56);

  // 2. Top Header: Carved Kiwami Hanko + Bold Poster Title + Stage Badge
  if (hankoImg.complete && hankoImg.naturalWidth > 0) {
    c.save();
    c.translate(104, 104);
    c.rotate(-0.12);
    c.drawImage(hankoImg, -52, -52, 104, 104);
    c.restore();
  }

  c.save();
  c.textAlign = 'left';
  c.font = '400 46px "Dela Gothic One", "Hiragino Kaku Gothic ProN", sans-serif';
  c.shadowColor = 'rgba(40, 8, 4, 0.92)';
  c.shadowBlur = 10;
  c.shadowOffsetY = 5;
  c.fillStyle = '#fffaf0';
  c.fillText('限界！フタ閉め弁当', 176, 108);

  c.font = '400 32px "Yuji Syuku", serif';
  c.fillStyle = '#ffd86b';
  c.fillText(`${snap.stageKanji || '壱'}・${snap.stageTitle || ''}`, 180, 154);
  c.restore();

  // Vermilion stamp top-right ("完封" or "爆散")
  c.save();
  c.translate(cw - 122, 114);
  c.rotate(0.14);
  c.fillStyle = snap.won ? '#246b40' : '#c92d20';
  c.strokeStyle = '#fff9ee';
  c.lineWidth = 5;
  c.beginPath();
  c.roundRect(-78, -36, 156, 72, 10);
  c.fill();
  c.stroke();
  c.font = '400 42px "Yuji Syuku", serif';
  c.fillStyle = '#fff9ee';
  c.textAlign = 'center';
  c.fillText(snap.won ? '完封!!' : '爆散!!', 0, 14);
  c.restore();

  // 3. Centerpiece: Huge Polaroid Photo of the Player's Actual Bento + Washi Tape!
  const photoW = 860;
  const photoH = 540;
  const photoCx = cw / 2;
  const photoCy = 490;

  c.save();
  c.translate(photoCx, photoCy);
  c.rotate(-0.025);
  c.shadowColor = 'rgba(0, 0, 0, 0.65)';
  c.shadowBlur = 36;
  c.shadowOffsetY = 18;
  c.fillStyle = '#fffefb';
  c.beginPath();
  c.roundRect(-photoW / 2 - 20, -photoH / 2 - 20, photoW + 40, photoH + 54, 8);
  c.fill();
  c.shadowBlur = 0;

  // Draw snugly cropped live bento snapshot
  const padX = 28;
  const padTop = 76;
  const padBot = 30;
  const sx = Math.max(0, Math.floor((bentoRect.x - bentoRect.wall - padX) * dpr));
  const sy = Math.max(0, Math.floor((bentoRect.y - padTop) * dpr));
  const sw = Math.min(canvas.width - sx, Math.floor((bentoRect.w + (bentoRect.wall + padX) * 2) * dpr));
  const sh = Math.min(canvas.height - sy, Math.floor((bentoRect.h + bentoRect.wall + padTop + padBot) * dpr));
  c.save();
  c.beginPath();
  c.rect(-photoW / 2, -photoH / 2, photoW, photoH);
  c.clip();
  if (sw > 0 && sh > 0) {
    c.drawImage(canvas, sx, sy, sw, sh, -photoW / 2, -photoH / 2, photoW, photoH);
  }
  c.restore();

  // Washi masking tape strip holding the polaroid at top center
  c.save();
  c.translate(0, -photoH / 2 - 22);
  c.rotate(0.06);
  c.fillStyle = 'rgba(222, 182, 102, 0.85)';
  c.fillRect(-95, -18, 190, 38);
  c.restore();
  c.restore();

  // 4. Giant Rank Stamp overlapping lower-right of the polaroid!
  c.save();
  c.translate(cw - 175, 738);
  c.rotate(-0.08);
  c.textAlign = 'center';
  if (snap.won) {
    c.font = '400 128px "Dela Gothic One", sans-serif';
    c.shadowColor = 'rgba(20, 10, 4, 0.9)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 8;
    c.fillStyle = '#ffd86b';
    c.fillText(resultRank.textContent, 0, 0);
  } else {
    c.font = '400 102px "Yuji Syuku", serif';
    c.lineWidth = 8;
    c.lineJoin = 'round';
    c.strokeStyle = '#fff9ee';
    c.strokeText('爆散!!', 0, 0);
    c.fillStyle = '#e03526';
    c.fillText('爆散!!', 0, 0);
  }
  c.restore();

  // 5. Giant Attention-Grabbing Fill % & Title Plaque
  c.save();
  c.textAlign = 'left';
  c.font = '400 32px "Yuji Syuku", serif';
  c.fillStyle = '#ffd86b';
  c.fillText('ギチギチ度', 92, 854);

  c.font = '400 106px "Dela Gothic One", sans-serif';
  c.shadowColor = 'rgba(20, 10, 4, 0.9)';
  c.shadowBlur = 12;
  c.shadowOffsetY = 6;
  c.fillStyle = snap.fillPercent >= 155 ? '#ff5938' : '#fffaf0';
  c.fillText(`${snap.fillPercent}%`, 86, 954);
  c.restore();

  // Brush title banner
  c.textAlign = 'center';
  c.font = '400 44px "Yuji Syuku", serif';
  c.fillStyle = '#fffaf0';
  c.fillText(`「${resultTitle.textContent}」`, cw / 2, 1044);

  // 3 Clean Metric Pills (Score / Count / Kcal)
  const pills = [
    { label: 'SCORE', val: snap.won ? snap.estimatedScore.toLocaleString() : '0' },
    { label: '品数', val: `${snap.itemCount}品` },
    { label: '熱量', val: `${snap.totalKcal} kcal` }
  ];
  const pillW = 286;
  const startX = (cw - (pillW * 3 + 36)) / 2;
  pills.forEach((p, idx) => {
    const px = startX + idx * (pillW + 18);
    const py = 1084;
    c.fillStyle = 'rgba(255, 250, 240, 0.12)';
    c.strokeStyle = 'rgba(244, 193, 93, 0.5)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.roundRect(px, py, pillW, 92, 16);
    c.fill();
    c.stroke();

    c.textAlign = 'center';
    c.font = '700 22px "Zen Maru Gothic", sans-serif';
    c.fillStyle = '#f4c15d';
    c.fillText(p.label, px + pillW / 2, py + 32);
    c.font = '900 38px "Zen Maru Gothic", "Hiragino Kaku Gothic ProN", sans-serif';
    c.fillStyle = '#fffaf0';
    c.fillText(p.val, px + pillW / 2, py + 74);
  });

  // Combo badges (auto-wrapped into centered rows within safe card width — never overflows!)
  if (snap.combos && snap.combos.length > 0) {
    c.font = '700 22px "Zen Maru Gothic", sans-serif';
    const maxRowW = cw - 140;
    const gap = 12;
    const rows = [];
    let currentRow = [];
    let currentW = 0;

    for (const cm of snap.combos) {
      const text = cm.label;
      const w = Math.ceil(c.measureText(text).width) + 28;
      if (currentRow.length > 0 && currentW + gap + w > maxRowW) {
        rows.push({ items: currentRow, width: currentW });
        currentRow = [{ text, w }];
        currentW = w;
      } else {
        currentRow.push({ text, w });
        currentW += (currentRow.length > 1 ? gap : 0) + w;
      }
    }
    if (currentRow.length > 0) rows.push({ items: currentRow, width: currentW });

    const visibleRows = rows.slice(0, 2);
    const baseY = visibleRows.length === 1 ? 1206 : 1192;
    visibleRows.forEach((row, rIdx) => {
      let rx = (cw - row.width) / 2;
      const ry = baseY + rIdx * 38;
      for (const item of row.items) {
        c.fillStyle = 'rgba(36, 107, 64, 0.88)';
        c.strokeStyle = '#8ae0a8';
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(rx, ry, item.w, 32, 16);
        c.fill();
        c.stroke();

        c.textAlign = 'center';
        c.fillStyle = '#fffaf0';
        c.fillText(item.text, rx + item.w / 2, ry + 23);
        rx += item.w + gap;
      }
    });
  }

  // 6. Viral SNS Call-to-Action Footer
  c.textAlign = 'center';
  c.font = '400 24px "Yuji Syuku", serif';
  c.fillStyle = '#ffd86b';
  c.fillText('あなたは何％までフタを閉められる？  #限界フタ閉め弁当', cw / 2, 1284, cw - 120);
  c.font = '700 18px "Zen Maru Gothic", sans-serif';
  c.fillStyle = 'rgba(255, 250, 240, 0.72)';
  c.fillText('winmac924.github.io/bento-press', cw / 2, 1320);

  const tag = snap.won ? `${snap.fillPercent}pct` : `burst-${snap.fillPercent}pct`;
  return { canvas: off, filename: `bento-press-${tag}.png`, snap };
}

async function exportShareCard() {
  const built = buildShareCardCanvas();
  if (!built) return;
  const { canvas: off, filename } = built;

  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');

  // On iOS / Android, <a download> saves to the Files app instead of the Photos library.
  // Sharing ONLY the PNG file opens the native sheet with "画像を保存" (Save to Photos) right at the top!
  if (isMobile && typeof navigator !== 'undefined' && navigator.share) {
    try {
      const blob = await new Promise((resolve) => off.toBlob(resolve, 'image/png'));
      if (blob) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file] });
          return;
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  // Fallback for mobile browsers without file-share: show a clean long-press-to-save preview overlay
  if (isMobile) {
    const dataUrl = off.toDataURL('image/png');
    const overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:9999;background:rgba(15,10,6,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;';
    overlay.innerHTML = `
      <div style="color:#ffe08a;font-weight:900;font-size:15px;text-align:center;">画像を長押し →「写真に保存」でカメラロールに保存できます</div>
      <img src="${dataUrl}" alt="結果画像" style="max-width:92%;max-height:74dvh;border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,0.6);-webkit-touch-callout:default;user-select:auto;-webkit-user-select:auto;" />
      <button type="button" style="padding:10px 26px;border-radius:999px;border:1.5px solid #d9b578;background:#2b2420;color:#fffaf0;font-weight:900;font-size:14px;">閉じる</button>
    `;
    overlay.querySelector('button').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
    return;
  }

  // Desktop: instant PNG download
  const link = document.createElement('a');
  link.download = filename;
  link.href = off.toDataURL('image/png');
  link.click();
}

async function shareResultToSns() {
  const built = buildShareCardCanvas();
  if (!built) return;
  const { canvas: off, filename, snap } = built;

  const rankText = resultRank.textContent || '';
  const titleText = resultTitle.textContent || '';
  const shareText = snap.won
    ? `【限界！フタ閉め弁当】\n${snap.stageTitle}をギチギチ度 ${snap.fillPercent}%（${rankText}ランク）で完封！\n称号：「${titleText}」\n#限界フタ閉め弁当`
    : `【限界！フタ閉め弁当】\n${snap.stageTitle}で ${snap.fillPercent}% まで詰めたのに爆散した…！\n「${titleText}」\n#限界フタ閉め弁当`;

  // 1. Try native OS share sheet WITH the generated PNG image attached (iOS / Android)
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      const blob = await new Promise((resolve) => off.toBlob(resolve, 'image/png'));
      if (blob) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: '限界！フタ閉め弁当 — BentoPress',
            text: `${shareText}\n${SHARE_URL}`
          });
          return;
        }
      }
      // Native text+URL share fallback (devices without file share support)
      await navigator.share({
        title: '限界！フタ閉め弁当 — BentoPress',
        text: shareText,
        url: SHARE_URL
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  // 2. Desktop fallback: open X (Twitter) composer with prefilled result + URL!
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(SHARE_URL)}`;
  window.open(xUrl, '_blank', 'noopener,noreferrer');
}

function spawnPuff(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.2 + Math.random() * 5.0;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.2,
      size: 4 + Math.random() * 6,
      color,
      life: 1,
      decay: 0.038 + Math.random() * 0.03,
      shape: 'circle'
    });
  }
}

let lastTimestamp = performance.now();

function tick(now) {
  const dtMs = Math.min(32, now - lastTimestamp);
  lastTimestamp = now;

  if (state === 'HOME') {
    requestAnimationFrame(tick);
    return;
  }

  if (hitstopFrames > 0) {
    hitstopFrames -= 1;
    render();
    requestAnimationFrame(tick);
    return;
  }

  if (dropCooldown > 0) dropCooldown -= 1;

  for (const it of foodItems) {
    if (it.squashTimer > 0) {
      it.squashTimer = Math.max(0, it.squashTimer - dtMs / 160);
    }
  }

  if (state === 'PLAYING' && activeChaos) {
    updateActiveChaos(dtMs);
  }

  // Smoothly lift drop position as the food pile grows higher!
  const targetDropY = getDynamicDropY();
  currentDropY += (targetDropY - currentDropY) * 0.14;

  // Turn countdown timer (Stage 2+ thrill!)
  const stageNow = getStage();
  if (state === 'PLAYING' && stageNow.turnSeconds > 0 && hasDroppedOnce && !activeChaos) {
    turnTimeLeftMs = Math.max(0, turnTimeLeftMs - dtMs);
    const ratio = turnTimeLeftMs / (stageNow.turnSeconds * 1000);
    turnTimerFillEl.style.width = `${Math.round(ratio * 100)}%`;
    const isUrgent = turnTimeLeftMs <= 2500;
    if (isUrgent) {
      const secBucket = Math.ceil(turnTimeLeftMs / 500);
      if (secBucket !== lastUrgentSecond && turnTimeLeftMs > 0) {
        lastUrgentSecond = secBucket;
        sound.playTickUrgent();
      }
    }
    if (turnTimeLeftMs <= 0) {
      floatingTexts.push({
        x: aimX,
        y: Math.max(66, currentDropY),
        text: '時間切れ強制投下!!',
        color: '#d13426',
        life: 1
      });
      dropCurrentFood();
    }
  }

  // Edge teetering detection ("落ちそう!! 💦") & Kamibalance save bonus!
  let foundTeeter = null;
  if (state === 'PLAYING') {
    for (const it of foodItems) {
      const px = it.body.position.x;
      const py = it.body.position.y;
      const nearSide = px < bentoRect.x + 14 || px > bentoRect.x + bentoRect.w - 14;
      const highEnough = py < bentoRect.y + bentoRect.h * 0.42;
      const moving = Math.hypot(it.body.velocity.x, it.body.velocity.y) > 0.35 || Math.abs(it.body.angularVelocity) > 0.03;
      if (nearSide && highEnough && moving) {
        foundTeeter = it;
        break;
      }
    }
    if (foundTeeter) {
      teeteringItem = foundTeeter;
      teeterDurationMs += dtMs;
    } else if (teeteringItem && teeterDurationMs >= 700) {
      // Survived teetering on the edge!
      balanceBonusTotal += 300;
      sound.playBalanceSave();
      floatingTexts.push({
        x: teeteringItem.body.position.x,
        y: Math.max(70, teeteringItem.body.position.y - 28),
        text: '神バランス +300!!',
        color: '#246b40',
        life: 1
      });
      teeteringItem = null;
      teeterDurationMs = 0;
      updateHUD();
    } else {
      teeteringItem = null;
      teeterDurationMs = 0;
    }
  } else {
    teeteringItem = null;
  }

  // Dynamic suspense level -> Red vignette + Heartbeat + Camera Zoom
  let targetDanger = 0;
  let targetZoom = 1.0;
  if (state === 'PRESSING') {
    const lockRatio = Math.min(1, lockElapsedMs / LOCK_DURATION_MS);
    targetDanger = 0.35 + lockRatio * 0.65;
    targetZoom = 1.0 + lockRatio * 0.065;
  } else if (state === 'PLAYING') {
    const { fillPercent } = getBoxMetrics();
    if (teeteringItem) targetDanger = Math.max(targetDanger, 0.72);
    if (fillPercent >= stageNow.targetFill) targetDanger = Math.max(targetDanger, 0.28);
    if (stageNow.turnSeconds > 0 && hasDroppedOnce && turnTimeLeftMs <= 2200) {
      targetDanger = Math.max(targetDanger, 0.65);
    }
  }
  dangerLevel += (targetDanger - dangerLevel) * 0.14;
  cameraZoom += (targetZoom - cameraZoom) * 0.12;
  const pulse = dangerLevel > 0.1 ? (0.65 + 0.35 * Math.sin(now * 0.014)) * dangerLevel : 0;
  dangerVignetteEl.style.opacity = pulse.toFixed(2);

  if (dangerLevel > 0.35 && (state === 'PLAYING' || state === 'PRESSING')) {
    heartbeatCooldownMs -= dtMs;
    const interval = Math.max(360, 820 - dangerLevel * 440);
    if (heartbeatCooldownMs <= 0) {
      heartbeatCooldownMs = interval;
      sound.playHeartbeat(dangerLevel);
    }
  }

  // Warm rising steam particles from piping-hot bento!
  if (foodItems.length > 0 && Math.random() < 0.08 && steamParticles.length < 18) {
    steamParticles.push({
      x: bentoRect.x + 24 + Math.random() * (bentoRect.w - 48),
      y: bentoRect.y + 10 + Math.random() * 24,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.45 - Math.random() * 0.35,
      r: 8 + Math.random() * 10,
      life: 1
    });
  }
  steamParticles = steamParticles.filter((s) => {
    s.x += s.vx + Math.sin(now * 0.003 + s.y * 0.05) * 0.18;
    s.y += s.vy;
    s.r += 0.12;
    s.life -= 0.011;
    return s.life > 0;
  });

  // Stage-specific ambient atmosphere particles (sakura petals / sunset dust / gold leaf)
  if (stageNow.id === 0 && Math.random() < 0.06 && ambientParticles.length < 18) {
    ambientParticles.push({
      kind: 'sakura',
      x: Math.random() * width,
      y: -10,
      vx: -0.4 - Math.random() * 0.5,
      vy: 0.7 + Math.random() * 0.6,
      size: 5 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.06,
      life: 1
    });
  } else if (stageNow.id === 3 && Math.random() < 0.1 && ambientParticles.length < 24) {
    ambientParticles.push({
      kind: 'gold',
      x: Math.random() * width,
      y: height * 0.8 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.5 - Math.random() * 0.6,
      size: 2.5 + Math.random() * 3.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.08,
      life: 1
    });
  }
  ambientParticles = ambientParticles.filter((ap) => {
    ap.x += ap.vx + Math.sin(now * 0.002 + ap.y * 0.03) * 0.35;
    ap.y += ap.vy;
    ap.rot += ap.vrot;
    ap.life -= 0.005;
    return ap.life > 0 && ap.y < height + 20 && ap.y > -30;
  });

  if (state === 'PRESSING' && isHoldingLid) {
    const distance = lidClosedY - lidCurrentY;
    const speed = distance > 38 ? 2.6 : 1.1;
    lidCurrentY = Math.min(lidClosedY, lidCurrentY + speed);
    Body.setPosition(lidBody, { x: bentoRect.x + bentoRect.w / 2, y: lidCurrentY });

    // Gently tuck food inward and dampen sideways ejection while lid presses down
    const centerX = bentoRect.x + bentoRect.w / 2;
    for (const it of foodItems) {
      const distFromCenter = it.body.position.x - centerX;
      const inwardNudge = Math.abs(distFromCenter) > bentoRect.w * 0.38 ? -Math.sign(distFromCenter) * 0.45 : 0;
      Body.setVelocity(it.body, {
        x: it.body.velocity.x * 0.72 + inwardNudge,
        y: Math.min(4.0, Math.max(-1.5, it.body.velocity.y * 0.8))
      });
    }

    const contactProgress = Math.max(
      0,
      Math.min(1, (lidCurrentY - lidRestY) / Math.max(1, lidClosedY - lidRestY))
    );
    creakAccumulator += dtMs;
    if (creakAccumulator > 130) {
      creakAccumulator = 0;
      const boxMat = (currentStageIndex === 1 || currentStageIndex === 3) ? 'lacquer' : 'wood';
      sound.playCreakTick(contactProgress, boxMat);
    }

    if (lidCurrentY >= lidClosedY - 4) {
      lockElapsedMs += dtMs;
      const lockRatio = Math.min(1, lockElapsedMs / LOCK_DURATION_MS);
      pressureFillEl.style.width = `${Math.round(lockRatio * 100)}%`;

      if (lockRatio > 0.78) {
        pressureTextEl.textContent = 'あと0.3秒!! ゴムバンドかけろぉぉ!!';
      } else if (lockRatio > 0.45) {
        pressureTextEl.textContent = '物理法則をねじ伏せろ!! そのまま!!';
      } else {
        pressureTextEl.textContent = 'ミシミシ… 弁当箱が悲鳴を上げている!!';
      }

      shakeMagnitude = Math.max(shakeMagnitude, 2.4 + lockRatio * 3.2);

      // Only burst if genuinely overstuffed past stage threshold AND visibly sticking above lid
      const st = getStage();
      const { fillPercent } = getBoxMetrics();
      let jammedItem = null;
      if (fillPercent >= st.burstFillThreshold) {
        for (const it of foodItems) {
          if (it.body.position.y < bentoRect.y - 46) {
            jammedItem = it;
          }
        }
      }
      if (jammedItem && lockElapsedMs > LOCK_DURATION_MS * 0.75) {
        triggerBurst(jammedItem);
      } else if (lockElapsedMs >= LOCK_DURATION_MS) {
        triggerWin();
      }
    } else {
      const descendPct = Math.round(contactProgress * 28);
      pressureFillEl.style.width = `${descendPct}%`;
      pressureTextEl.textContent = 'ギギギ… フタを押し込み中！';
      shakeMagnitude = Math.max(shakeMagnitude, 1.8 + contactProgress * 2.4);
    }
  }

  if (state === 'WON' && rubberBandProgress < 1) {
    rubberBandProgress = Math.min(1, rubberBandProgress + dtMs / 210);
  }

  if (lidFlying) {
    lidCurrentY += lidFlyVy;
    lidFlyVy += 0.55;
    lidSpinAngle += 0.24;
  }

  Engine.update(engine, dtMs);

  if (state === 'PLAYING' || state === 'PRESSING') {
    const escaped = checkSpillOut();
    if (escaped) {
      triggerBurst(escaped);
    }
  }

  particles = particles.filter((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.shape === 'confetti' ? 0.16 : 0.04;
    if (p.rot !== undefined) p.rot += p.vrot;
    p.life -= p.decay;
    return p.life > 0;
  });

  floatingTexts = floatingTexts.filter((ft) => {
    ft.y -= 1.3;
    ft.life -= 0.017;
    return ft.life > 0;
  });

  shakeMagnitude *= 0.86;
  if (shakeMagnitude < 0.2) shakeMagnitude = 0;

  render();
  requestAnimationFrame(tick);
}

function render() {
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  // Subtle camera zoom centered on the bento box during tense lid press!
  if (cameraZoom > 1.001) {
    const cx = bentoRect.x + bentoRect.w / 2;
    const cy = bentoRect.y + bentoRect.h * 0.45;
    ctx.translate(cx, cy);
    ctx.scale(cameraZoom, cameraZoom);
    ctx.translate(-cx, -cy);
  }

  if (shakeMagnitude > 0) {
    const sx = (Math.random() - 0.5) * shakeMagnitude * 2;
    const sy = (Math.random() - 0.5) * shakeMagnitude * 2;
    ctx.translate(sx, sy);
  }

  // Zero-G cosmic tint overlay
  if (activeChaos && activeChaos.type === 'zerog') {
    const g = ctx.createRadialGradient(width / 2, height / 2, 30, width / 2, height / 2, width);
    g.addColorStop(0, 'rgba(99, 102, 241, 0.18)');
    g.addColorStop(1, 'rgba(30, 27, 75, 0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // Oil-slip golden sheen
  if (activeChaos && activeChaos.type === 'oil') {
    ctx.fillStyle = 'rgba(245, 190, 40, 0.15)';
    ctx.fillRect(0, 0, width, height);
  }

  drawCounterBackdrop();
  drawBentoInterior();

  if (state === 'PLAYING') {
    drawAimPreview();
  }

  const pressingTremble = state === 'PRESSING' ? 1.8 : 0;
  for (const it of foodItems) {
    ctx.save();
    const tx = pressingTremble ? (Math.random() - 0.5) * pressingTremble : 0;
    const ty = pressingTremble ? (Math.random() - 0.5) * pressingTremble : 0;
    ctx.translate(it.body.position.x + tx, it.body.position.y + ty);
    ctx.rotate(it.body.angle);

    const sq = it.squashTimer * 0.12;
    const lidSquash = state === 'PRESSING' && lidCurrentY >= lidClosedY - 12 ? 0.06 : 0;
    const squashX = 1 + sq + lidSquash;
    const squashY = 1 - sq - lidSquash;
    drawFoodSprite(ctx, it.food, it.scale, squashX, squashY);

    // Glistening golden sesame oil glaze & wet specular sheen when oiled!
    if (it.oily) {
      const rw = (it.food.drawW * it.scale) * 0.42;
      const rh = (it.food.drawH * it.scale) * 0.40;
      const shimmer = 0.7 + 0.3 * Math.sin(performance.now() * 0.012 + it.body.id);

      // Warm amber oily glaze
      const glaze = ctx.createRadialGradient(-rw * 0.25, -rh * 0.25, 2, 0, 0, Math.max(rw, rh));
      glaze.addColorStop(0, `rgba(255, 230, 120, ${0.42 * shimmer})`);
      glaze.addColorStop(0.55, 'rgba(235, 165, 20, 0.26)');
      glaze.addColorStop(1, 'rgba(195, 118, 8, 0.04)');
      ctx.fillStyle = glaze;
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp glossy wet specular highlights
      ctx.fillStyle = `rgba(255, 255, 240, ${0.78 * shimmer})`;
      ctx.beginPath();
      ctx.ellipse(-rw * 0.34, -rh * 0.34, Math.max(4, rw * 0.26), Math.max(2.5, rh * 0.14), -0.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 245, 185, ${0.62 * shimmer})`;
      ctx.beginPath();
      ctx.arc(rw * 0.28, rh * 0.18, Math.max(2.5, rw * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing angry eyes when awakened!
    if (it.awakened) {
      ctx.fillStyle = '#ff1e1e';
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(-7, -4, 4, 0, Math.PI * 2);
      ctx.arc(7, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  drawBentoForegroundWalls();

  // Rising warm steam over piping-hot bento
  for (const s of steamParticles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life * 0.22);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Teetering warning stamp (hand-drawn blue sweat drops + tilted Japanese brush tag!)
  if (teeteringItem && state === 'PLAYING') {
    const t = performance.now();
    const tx = Math.min(width - 54, Math.max(54, teeteringItem.body.position.x));
    const ty = Math.max(106, teeteringItem.body.position.y - 38 + Math.sin(t * 0.022) * 3);
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(-0.08 + Math.sin(t * 0.03) * 0.04);

    // Washi paper warning plaque with vermilion double-border
    ctx.fillStyle = '#fff9ee';
    ctx.strokeStyle = '#c92d20';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-42, -14, 84, 26, 4);
    ctx.fill();
    ctx.stroke();

    // Hand-drawn flying sweat drops on upper-right
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1.4;
    for (const [dx, dy, r] of [[44, -12, 4.5], [51, -2, 3.2]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - r * 1.4);
      ctx.quadraticCurveTo(dx + r, dy + r * 0.4, dx, dy + r);
      ctx.quadraticCurveTo(dx - r, dy + r * 0.4, dx, dy - r * 1.4);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#c92d20';
    ctx.font = '700 15px "Yuji Syuku", serif';
    ctx.textAlign = 'center';
    ctx.fillText('危うし!!', 0, 5);
    ctx.restore();
  }

  drawLid();

  if (activeChaos && activeChaos.type === 'cat') {
    drawCatPaw();
  } else if (activeChaos && activeChaos.type === 'zerog') {
    drawUfoTractorBeam();
  } else if (activeChaos && activeChaos.type === 'oil') {
    drawSesameOilPour();
  } else if (activeChaos && activeChaos.type === 'mom') {
    drawMomTomatoHand();
  }

  if (state === 'WON') {
    drawRubberBand();
  }

  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    if (p.shape === 'confetti') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const ft of floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ft.life * 1.4);
    ctx.font = '900 25px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fffbf2';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
}

function drawCatPaw() {
  const c = activeChaos;
  const t = c.elapsedMs;
  let reach = 0;
  let tilt = 0;
  if (t < 750) {
    // Creeping in slowly from the edge
    reach = (t / 750) * 0.34;
    tilt = Math.sin(t * 0.015) * 0.04;
  } else if (t < 1050) {
    // Fast mischievous swipe!
    const p = (t - 750) / 300;
    reach = 0.34 + p * 0.72;
    tilt = -0.14 * Math.sin(p * Math.PI);
  } else {
    // Retracting smoothly
    reach = Math.max(0, 1.06 * (1 - (t - 1050) / 850));
  }

  const pawW = 245;
  const pawH = 102;
  const visibleX = -pawW + pawW * reach;
  const py = c.targetY;

  ctx.save();
  if (c.fromRight) {
    ctx.translate(width, py);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(0, py);
  }
  ctx.rotate(tilt);

  ctx.shadowColor = 'rgba(20, 10, 4, 0.48)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;

  if (catPawImg.complete && catPawImg.naturalWidth > 0) {
    ctx.drawImage(catPawImg, visibleX, -pawH / 2, pawW, pawH);
  } else {
    ctx.fillStyle = '#e69f54';
    ctx.beginPath();
    ctx.roundRect(visibleX, -22, pawW, 44, 22);
    ctx.fill();
  }
  ctx.restore();
}

function drawUfoTractorBeam() {
  const c = activeChaos;
  const t = c.elapsedMs;
  const dur = c.durationMs;
  const cx = bentoRect.x + bentoRect.w / 2;

  // UFO swoops in from left, hovers above bento with tractor beam, then zips out right!
  let ufoX = cx;
  let ufoY = Math.max(106, bentoRect.y - 165);
  let beamAlpha = 0;

  if (t < 420) {
    const p = t / 420;
    const ease = 1 - Math.pow(1 - p, 3);
    ufoX = -90 + (cx + 90) * ease;
    beamAlpha = p * 0.5;
  } else if (t < dur - 380) {
    ufoX = cx + Math.sin(t * 0.008) * 16;
    ufoY += Math.sin(t * 0.012) * 5;
    beamAlpha = 0.72 + Math.sin(t * 0.025) * 0.14;
  } else {
    const p = (t - (dur - 380)) / 380;
    ufoX = cx + p * p * (width + 120);
    beamAlpha = Math.max(0, 0.72 * (1 - p * 1.4));
  }

  ctx.save();
  // Pulsing sci-fi tractor beam cone sucking up the bento!
  if (beamAlpha > 0.02) {
    const beamGrad = ctx.createLinearGradient(ufoX, ufoY + 14, ufoX, bentoRect.y + bentoRect.h);
    beamGrad.addColorStop(0, `rgba(110, 255, 220, ${beamAlpha * 0.65})`);
    beamGrad.addColorStop(0.55, `rgba(74, 222, 188, ${beamAlpha * 0.3})`);
    beamGrad.addColorStop(1, `rgba(110, 255, 220, 0.02)`);
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(ufoX - 24, ufoY + 14);
    ctx.lineTo(ufoX + 24, ufoY + 14);
    ctx.lineTo(bentoRect.x + bentoRect.w + 18, bentoRect.y + bentoRect.h);
    ctx.lineTo(bentoRect.x - 18, bentoRect.y + bentoRect.h);
    ctx.closePath();
    ctx.fill();

    // Rising energy rings inside beam
    ctx.strokeStyle = `rgba(180, 255, 240, ${beamAlpha * 0.55})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const phase = ((t * 0.0014 + i / 3) % 1);
      const ry = bentoRect.y + bentoRect.h - phase * (bentoRect.y + bentoRect.h - ufoY - 24);
      const rw = 22 + (1 - phase) * (bentoRect.w * 0.44);
      ctx.beginPath();
      ctx.ellipse(ufoX, ry, rw, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Photorealistic silver UFO saucer (fallback to vector if loading)
  ctx.translate(ufoX, ufoY);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;

  if (ufoImg.complete && ufoImg.naturalWidth > 0) {
    const uw = 176;
    const uh = Math.round(uw * (ufoImg.naturalHeight / ufoImg.naturalWidth));
    ctx.drawImage(ufoImg, -uw / 2, -uh / 2 - 4, uw, uh);
  } else {
    // Glass cockpit dome
    const domeGrad = ctx.createRadialGradient(-8, -16, 3, 0, -10, 30);
    domeGrad.addColorStop(0, '#e8ffff');
    domeGrad.addColorStop(0.5, '#64e8d8');
    domeGrad.addColorStop(1, '#1a7a75');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(0, -8, 28, 20, 0, Math.PI, 0);
    ctx.fill();

    // Metallic saucer hull
    const hullGrad = ctx.createLinearGradient(0, -12, 0, 18);
    hullGrad.addColorStop(0, '#f2f6fa');
    hullGrad.addColorStop(0.45, '#a8b5c4');
    hullGrad.addColorStop(1, '#4b5563');
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 58, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Blinking neon rim lights
    ctx.shadowBlur = 8;
    for (let i = -2; i <= 2; i++) {
      const lit = Math.floor(t / 120 + i + 5) % 2 === 0;
      ctx.fillStyle = lit ? '#70ffea' : '#ffe066';
      ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath();
      ctx.arc(i * 20, 3, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSesameOilPour() {
  const c = activeChaos;
  const t = c.elapsedMs;
  const dur = c.durationMs;

  // Bottle enters from upper-right, tilts dramatically to pour golden oil, then exits!
  let progressIn = 1;
  let pourAlpha = 0;
  if (t < 420) {
    progressIn = 1 - Math.pow(1 - t / 420, 3);
  } else if (t > dur - 550) {
    progressIn = Math.max(0, 1 - (t - (dur - 550)) / 550);
  }

  const pouring = t >= 400 && t <= 2250;
  if (pouring) {
    pourAlpha = 0.92;
  }

  const bx = width - 78 * progressIn + (1 - progressIn) * 90;
  const by = Math.max(122, bentoRect.y - 122);
  const tilt = -2.18 * progressIn + (pouring ? Math.sin(t * 0.025) * 0.06 : 0);

  ctx.save();
  // Shimmering golden amber sesame oil stream pouring into the bento box!
  if (pourAlpha > 0) {
    const spoutX = bx - 46;
    const spoutY = by + 26;
    const streamW = 9 + Math.sin(t * 0.03) * 2.5;
    const oilGrad = ctx.createLinearGradient(spoutX, spoutY, spoutX, bentoRect.y + 42);
    oilGrad.addColorStop(0, 'rgba(255, 206, 64, 0.95)');
    oilGrad.addColorStop(0.6, 'rgba(224, 146, 18, 0.88)');
    oilGrad.addColorStop(1, 'rgba(196, 112, 10, 0.25)');
    ctx.strokeStyle = oilGrad;
    ctx.lineWidth = streamW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(spoutX, spoutY);
    ctx.quadraticCurveTo(spoutX - 10, (spoutY + bentoRect.y) / 2, spoutX - 18, bentoRect.y + 38);
    ctx.stroke();

    // Specular shine along oil stream
    ctx.strokeStyle = 'rgba(255, 248, 200, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(spoutX - 2, spoutY + 4);
    ctx.quadraticCurveTo(spoutX - 12, (spoutY + bentoRect.y) / 2, spoutX - 20, bentoRect.y + 30);
    ctx.stroke();
  }

  // Photorealistic amber glass sesame oil bottle (fallback to vector if loading)
  ctx.translate(bx, by);
  ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(20, 10, 4, 0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;

  if (sesameOilImg.complete && sesameOilImg.naturalWidth > 0) {
    const bh = 138;
    const bw = Math.round(bh * (sesameOilImg.naturalWidth / sesameOilImg.naturalHeight));
    ctx.drawImage(sesameOilImg, -bw / 2, -62, bw, bh);
  } else {
    // Glass bottle body
    const glassGrad = ctx.createLinearGradient(-22, 0, 22, 0);
    glassGrad.addColorStop(0, '#7a3e0a');
    glassGrad.addColorStop(0.45, '#d98a1e');
    glassGrad.addColorStop(0.75, '#f2b838');
    glassGrad.addColorStop(1, '#5e2c06');
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = '#3b1c04';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-22, -16, 44, 72, 10);
    ctx.fill();
    ctx.stroke();

    // Bottle neck
    ctx.beginPath();
    ctx.roundRect(-10, -42, 20, 28, 5);
    ctx.fill();
    ctx.stroke();

    // Classic red/yellow Japanese sesame oil cap
    ctx.fillStyle = '#d13426';
    ctx.beginPath();
    ctx.roundRect(-12, -52, 24, 13, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-10, -45, 20, 4);

    // Cream Japanese label with golden kanji "油"
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath();
    ctx.roundRect(-18, -2, 36, 44, 4);
    ctx.fill();
    ctx.strokeStyle = '#c92d20';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-15, 1, 30, 38);
    ctx.fillStyle = '#24160d';
    ctx.font = '400 22px "Yuji Syuku", serif';
    ctx.textAlign = 'center';
    ctx.fillText('油', 0, 28);
  }

  ctx.restore();
}

function drawMomTomatoHand() {
  const c = activeChaos;
  const t = c.elapsedMs;
  const dur = c.durationMs;
  const hx = c.handX;
  const hy = c.handY;
  const holdingTomato = c.spawned < 5 && (t - c.lastDropTime > 90);

  // 1. Draw Mom's reaching arm & hand (NanoBanana PNG if present, else crafted vector hand + apron cuff)
  ctx.save();
  ctx.translate(hx, hy);
  if (!c.fromRight) {
    ctx.scale(-1, 1);
  }
  ctx.shadowColor = 'rgba(20, 10, 4, 0.42)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 7;

  if (momHandImg.complete && momHandImg.naturalWidth > 0) {
    // mom_hand.png is 560x212 with pinched fingertips near the left edge
    ctx.drawImage(momHandImg, -16, -54, 304, 115);
  } else {
    // Cozy warm-toned Japanese mom's hand reaching from the right side (+X) toward fingertip at (0, 0)
    // Apron / cardigan sleeve cuff extending off-screen
    const sleeveGrad = ctx.createLinearGradient(76, -34, 76, 32);
    sleeveGrad.addColorStop(0, '#f29f8d');
    sleeveGrad.addColorStop(0.5, '#e27b67');
    sleeveGrad.addColorStop(1, '#bd5947');
    ctx.fillStyle = sleeveGrad;
    ctx.strokeStyle = '#6e2e24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(74, -27, 260, 54, 18);
    ctx.fill();
    ctx.stroke();

    // Cute cream polka-dots on sleeve
    ctx.fillStyle = 'rgba(255, 248, 236, 0.55)';
    for (let dx = 96; dx < 260; dx += 28) {
      ctx.beginPath();
      ctx.arc(dx, -9, 4.5, 0, Math.PI * 2);
      ctx.arc(dx + 14, 11, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // White lace cuff trim
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.roundRect(66, -29, 15, 58, 7);
    ctx.fill();
    ctx.stroke();

    // Wrist & back of hand
    const skinGrad = ctx.createLinearGradient(0, -24, 0, 26);
    skinGrad.addColorStop(0, '#ffe0c8');
    skinGrad.addColorStop(0.6, '#f6c3a1');
    skinGrad.addColorStop(1, '#dfa17b');
    ctx.fillStyle = skinGrad;
    ctx.strokeStyle = '#8a5539';
    ctx.lineWidth = 2.2;

    // Curled back fingers (middle/ring)
    ctx.beginPath();
    ctx.roundRect(10, -24, 46, 22, 11);
    ctx.fill();
    ctx.stroke();

    // Main palm
    ctx.beginPath();
    ctx.roundRect(14, -22, 58, 44, 18);
    ctx.fill();
    ctx.stroke();

    // Index finger pointing down-left toward the tomato pinch point
    ctx.beginPath();
    ctx.moveTo(22, -16);
    ctx.quadraticCurveTo(4, -18, -6, -4);
    ctx.quadraticCurveTo(-12, 4, -2, 8);
    ctx.quadraticCurveTo(10, 6, 26, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Thumb pinching underneath
    ctx.beginPath();
    ctx.moveTo(22, 14);
    ctx.quadraticCurveTo(6, 22, -4, 15);
    ctx.quadraticCurveTo(-10, 10, -1, 5);
    ctx.quadraticCurveTo(12, 4, 26, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle nail highlight on index finger
    ctx.fillStyle = 'rgba(255, 245, 242, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 4.2, 2.8, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cherry tomato held right between her fingertips before releasing!
  if (holdingTomato) {
    ctx.save();
    ctx.translate(-4, 12);
    drawFoodSprite(ctx, FOOD_MAP.tomato, 0.92, 1, 1);
    ctx.restore();
  }
  ctx.restore();

  // 2. Cheeky Manga Speech Bubble ("まだ隙間あるじゃん！" etc.)
  const popIn = Math.min(1, Math.max(0, (t - 90) / 180));
  const fadeOut = t > dur - 340 ? Math.max(0, (dur - t) / 340) : 1;
  if (popIn > 0 && fadeOut > 0) {
    // Spring overshoot scale
    const scale = popIn < 1 ? 0.5 + 0.58 * Math.sin(popIn * Math.PI * 0.65) : 1;
    ctx.save();
    ctx.globalAlpha = fadeOut;

    ctx.font = '900 17px "Zen Maru Gothic", "Hiragino Kaku Gothic ProN", sans-serif';
    const textW = Math.ceil(ctx.measureText(c.line).width);
    const padX = 18;
    const bw = textW + padX * 2;
    const bh = 42;

    // Position bubble cleanly above/beside hand and clamp inside viewport
    const rawBx = hx + (c.fromRight ? -bw * 0.25 : bw * 0.25);
    const bx = Math.max(14 + bw / 2, Math.min(width - 14 - bw / 2, rawBx));
    const by = Math.max(78, hy - 56);

    ctx.translate(bx, by);
    ctx.scale(scale, scale);

    ctx.shadowColor = 'rgba(24, 10, 4, 0.32)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;

    // Speech bubble body
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = '#2b1a10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 21);
    ctx.fill();
    ctx.stroke();

    // Pointer tail toward Mom's hand
    const tailDx = Math.max(-bw / 2 + 24, Math.min(bw / 2 - 24, hx - bx));
    ctx.shadowColor = 'transparent';
    ctx.beginPath();
    ctx.moveTo(tailDx - 8, bh / 2 - 2);
    ctx.lineTo(tailDx + (c.fromRight ? 8 : -8), bh / 2 + 13);
    ctx.lineTo(tailDx + 9, bh / 2 - 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tailDx - 8, bh / 2 - 1);
    ctx.lineTo(tailDx + (c.fromRight ? 8 : -8), bh / 2 + 13);
    ctx.lineTo(tailDx + 9, bh / 2 - 1);
    ctx.stroke();

    // Cover inner seam
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(tailDx - 8, bh / 2 - 4, 17, 5);

    // Comic dialogue text
    ctx.fillStyle = '#c92d20';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.line, 0, 1);

    ctx.restore();
  }
}

function drawImageCover(img) {
  if (!img || !img.complete || img.naturalWidth === 0) return false;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = width / height;
  let dw = width;
  let dh = height;
  let dx = 0;
  let dy = 0;
  if (canvasRatio > imgRatio) {
    dh = width / imgRatio;
    dy = (height - dh) * 0.58;
  } else {
    dw = height * imgRatio;
    dx = (width - dw) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
  return true;
}

function drawCounterBackdrop() {
  const st = getStage();
  const tableY = bentoRect.y + bentoRect.h + bentoRect.wall - 2;
  const bgImg = stageBgImages[st.id];

  if (drawImageCover(bgImg)) {
    // Subtle stage-tuned contrast veil so foreground foods & UI always pop crisply
    const veil = ctx.createLinearGradient(0, 0, 0, height);
    if (st.id === 0) {
      veil.addColorStop(0, 'rgba(255, 250, 245, 0.14)');
      veil.addColorStop(1, 'rgba(25, 16, 10, 0.14)');
    } else if (st.id === 3) {
      veil.addColorStop(0, 'rgba(18, 10, 4, 0.24)');
      veil.addColorStop(1, 'rgba(10, 4, 2, 0.28)');
    } else {
      veil.addColorStop(0, 'rgba(255, 246, 232, 0.14)');
      veil.addColorStop(1, 'rgba(20, 12, 6, 0.22)');
    }
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = '#e8d8bc';
    ctx.fillRect(0, 0, width, height);
  }

  // Render stage ambient particles behind the bento box
  for (const ap of ambientParticles) {
    ctx.save();
    ctx.translate(ap.x, ap.y);
    ctx.rotate(ap.rot);
    ctx.globalAlpha = Math.min(0.85, ap.life);
    if (ap.kind === 'sakura') {
      ctx.fillStyle = '#ffadc6';
      ctx.beginPath();
      ctx.ellipse(0, 0, ap.size, ap.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (ap.kind === 'gold') {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-ap.size / 2, -ap.size / 2, ap.size, ap.size);
    }
    ctx.restore();
  }

  // Authentic Japanese checkered furoshiki cloth mat under the bento box
  const matX = bentoRect.x - 28;
  const matW = bentoRect.w + 56;
  ctx.fillStyle = st.theme.matColor;
  ctx.beginPath();
  ctx.roundRect(matX, tableY + 2, matW, 20, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.18)';
  for (let gx = matX + 8; gx < matX + matW - 8; gx += 18) {
    ctx.fillRect(gx, tableY + 4, 8, 16);
  }

  // Deep realistic contact shadow on the counter
  ctx.fillStyle = 'rgba(28, 14, 4, 0.34)';
  ctx.beginPath();
  ctx.ellipse(
    bentoRect.x + bentoRect.w / 2,
    tableY + 13,
    bentoRect.w * 0.58,
    12,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

function drawBentoInterior() {
  const st = getStage();
  const { x, y, w, h, wall } = bentoRect;
  const boxImg = bentoBoxImages[st.id];

  if (boxImg && boxImg.complete && boxImg.naturalWidth > 0) {
    ctx.save();
    ctx.shadowColor = 'rgba(18, 9, 3, 0.42)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(boxImg, x - wall - 2, y - 3, w + wall * 2 + 4, h + wall + 6);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, st.theme.innerTop);
    grad.addColorStop(1, st.theme.innerBot);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, [4, 4, 14, 14]);
    ctx.fill();
  }

  const { fillPercent } = getBoxMetrics();
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = fillPercent >= 100 ? 'rgba(214, 60, 47, 0.92)' : 'rgba(122, 78, 32, 0.48)';
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + w + 8, y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = '400 13px "Yuji Syuku", serif';
  ctx.fillStyle = fillPercent >= 100 ? '#d63c2f' : '#7a4e20';
  ctx.textAlign = 'right';
  ctx.fillText(fillPercent >= 100 ? '限界突破!!' : 'フタの線', x + w + 2, y - 7);
  ctx.restore();
}

function drawBentoForegroundWalls() {
  const st = getStage();
  const { x, y, w, h, wall } = bentoRect;
  const boxImg = bentoBoxImages[st.id];

  if (boxImg && boxImg.complete && boxImg.naturalWidth > 0) {
    // Clip to the U-shaped left/right/bottom wall frame so falling food sits INSIDE the realistic box!
    ctx.save();
    ctx.beginPath();
    // Left wall strip
    ctx.rect(x - wall - 4, y - 4, wall + 6, h + wall + 12);
    // Right wall strip
    ctx.rect(x + w - 2, y - 4, wall + 6, h + wall + 12);
    // Bottom rim strip
    ctx.rect(x - wall - 4, y + h - 3, w + wall * 2 + 8, wall + 12);
    ctx.clip();
    ctx.drawImage(boxImg, x - wall - 2, y - 3, w + wall * 2 + 4, h + wall + 6);
    ctx.restore();
    return;
  }

  ctx.save();

  const woodGrad = ctx.createLinearGradient(x - wall, y, x + w + wall, y);
  woodGrad.addColorStop(0, st.theme.wallLeft);
  woodGrad.addColorStop(0.5, st.theme.wallMid);
  woodGrad.addColorStop(1, st.theme.wallRight);

  ctx.fillStyle = woodGrad;
  ctx.strokeStyle = st.theme.wallStroke;
  ctx.lineWidth = 2.8;

  ctx.beginPath();
  ctx.roundRect(x - wall, y, wall, h + wall, [6, 2, 4, 14]);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x + w, y, wall, h + wall, [2, 6, 14, 4]);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x - wall, y + h, w + wall * 2, wall, [4, 4, 14, 14]);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawAimPreview() {
  const { x, w, y, h } = bentoRect;
  const clampedX = Math.min(x + w - 28, Math.max(x + 28, aimX));
  const previewY = currentDropY;

  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = currentPick.isMega ? 'rgba(214, 60, 47, 0.45)' : 'rgba(45, 30, 20, 0.22)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(clampedX, previewY + 26);
  ctx.lineTo(clampedX, y + h);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(clampedX, previewY);
  ctx.rotate(aimAngle);
  ctx.globalAlpha = dropCooldown > 0 ? 0.3 : 0.98;
  drawFoodSprite(ctx, currentPick.food, currentPick.isMega ? 1.32 : 1.0);
  ctx.restore();
}

function drawLid() {
  if (state === 'PLAYING') return;
  const { x, w, wall } = bentoRect;
  const lidW = w + wall * 2 + 16;
  const lidH = 26;
  const cx = x + w / 2 + (lidFlying ? lidFlyVx * 4 : 0);

  ctx.save();
  ctx.translate(cx, lidCurrentY);
  ctx.rotate(lidSpinAngle);

  const st = getStage();
  const lidImg = bentoLidImages[st.id];
  if (lidImg && lidImg.complete && lidImg.naturalWidth > 0) {
    const imgH = Math.max(38, Math.round(lidW * (lidImg.naturalHeight / lidImg.naturalWidth)));
    ctx.shadowColor = 'rgba(18, 8, 3, 0.45)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    // Align bottom edge of realistic lid flush with lidCurrentY + 14 (top rim of box)
    ctx.drawImage(lidImg, -lidW / 2, 14 - imgH, lidW, imgH);
  } else {
    const grad = ctx.createLinearGradient(0, -lidH / 2, 0, lidH / 2);
    grad.addColorStop(0, st.theme.wallMid);
    grad.addColorStop(1, st.theme.wallLeft);
    ctx.fillStyle = grad;
    ctx.strokeStyle = st.theme.wallStroke;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-lidW / 2, -lidH / 2, lidW, lidH, [12, 12, 4, 4]);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 245, 224, 0.48)';
    ctx.beginPath();
    ctx.roundRect(-lidW / 2 + 12, -lidH / 2 + 4, lidW - 24, 5, 3);
    ctx.fill();
  }
  ctx.restore();
}

function drawRubberBand() {
  const st = getStage();
  const { x, y, w, h, wall } = bentoRect;
  const t = rubberBandProgress;
  const cx = x + w / 2;
  const lidImg = bentoLidImages[st.id];
  const lidW = w + wall * 2 + 16;
  const lidVisualH =
    lidImg && lidImg.complete && lidImg.naturalWidth > 0
      ? Math.max(38, Math.round(lidW * (lidImg.naturalHeight / lidImg.naturalWidth)))
      : 28;
  const topY = lidClosedY + 14 - lidVisualH - 2;
  const bottomY = y + h + wall + 4;
  const fullH = bottomY - topY;
  const currentH = fullH * t;
  const midY = topY + fullH * 0.52;

  ctx.save();
  ctx.shadowColor = 'rgba(20, 10, 4, 0.38)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 2;

  if (st.id === 0) {
    // Stage 1: Warm terracotta ribbed elastic band + round hinoki wood button clasp
    const bandW = 28;
    const g = ctx.createLinearGradient(cx - bandW / 2, 0, cx + bandW / 2, 0);
    g.addColorStop(0, '#b83714');
    g.addColorStop(0.5, '#e65825');
    g.addColorStop(1, '#9e2b0c');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#5c1806';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(cx - bandW / 2, topY, bandW, currentH, 6);
    ctx.fill();
    ctx.stroke();

    // Ribbed woven elastic lines
    ctx.strokeStyle = 'rgba(255, 224, 180, 0.28)';
    ctx.lineWidth = 1.4;
    for (let ry = topY + 6; ry < topY + currentH - 4; ry += 7) {
      ctx.beginPath();
      ctx.moveTo(cx - bandW / 2 + 3, ry);
      ctx.lineTo(cx + bandW / 2 - 3, ry);
      ctx.stroke();
    }

    // Round wooden button clasp at center
    if (t > 0.65) {
      ctx.fillStyle = '#f2d9ad';
      ctx.strokeStyle = '#6b4218';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, midY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6b4218';
      ctx.beginPath();
      ctx.arc(cx - 3.5, midY, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 3.5, midY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (st.id === 1) {
    // Stage 2: Black & Gold Sanada-himo woven belt with bold gold center stripe
    const bandW = 30;
    ctx.fillStyle = '#1f1917';
    ctx.strokeStyle = '#d9a426';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - bandW / 2, topY, bandW, currentH, 5);
    ctx.fill();
    ctx.stroke();

    // Gold inner rails
    ctx.fillStyle = '#f2c144';
    ctx.fillRect(cx - 5, topY + 2, 10, Math.max(0, currentH - 4));
    ctx.fillStyle = '#a82218';
    ctx.fillRect(cx - 2, topY + 2, 4, Math.max(0, currentH - 4));

    // Woven knot block
    if (t > 0.65) {
      ctx.fillStyle = '#2b221e';
      ctx.strokeStyle = '#f2c144';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(cx - 19, midY - 10, 38, 20, 6);
      ctx.fill();
      ctx.stroke();
    }
  } else if (st.id === 2) {
    // Stage 3: Traditional Indigo & Cream Ichimatsu (checkered) bento belt + brass clasp
    const bandW = 28;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - bandW / 2, topY, bandW, currentH, 5);
    ctx.clip();
    ctx.fillStyle = '#1c2f4a';
    ctx.fillRect(cx - bandW / 2, topY, bandW, currentH);
    ctx.fillStyle = '#f7ebd2';
    const cell = 7;
    for (let row = 0; row * cell < currentH; row++) {
      for (let col = 0; col < 4; col++) {
        if ((row + col) % 2 === 0) {
          ctx.fillRect(cx - bandW / 2 + col * cell, topY + row * cell, cell, cell);
        }
      }
    }
    ctx.restore();

    ctx.strokeStyle = '#101d30';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(cx - bandW / 2, topY, bandW, currentH, 5);
    ctx.stroke();

    // Brass slider clasp
    if (t > 0.65) {
      ctx.fillStyle = '#e0b34c';
      ctx.strokeStyle = '#5e400a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 17, midY - 8, 34, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Stage 4: Ceremonial Crimson-Gold-White Mizuhiki cords + Ornate Ume-musubi (Plum Knot)!
    const cords = [
      { dx: -9, color: '#d12c20' },
      { dx: -3, color: '#fff8ec' },
      { dx: 3, color: '#f2c144' },
      { dx: 9, color: '#d12c20' }
    ];
    for (const cord of cords) {
      ctx.strokeStyle = cord.color;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + cord.dx, topY);
      ctx.lineTo(cx + cord.dx, topY + currentH);
      ctx.stroke();
    }

    // Ornate 5-petal golden & crimson Ume-musubi plum knot at center!
    if (t > 0.65) {
      ctx.save();
      ctx.translate(cx, midY);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(ang) * 11;
        const py = Math.sin(ang) * 11;
        ctx.fillStyle = i % 2 === 0 ? '#d12c20' : '#f2c144';
        ctx.strokeStyle = '#fff8ec';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#f2c144';
      ctx.strokeStyle = '#7a1912';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

// Pointer / touch controls
let isAiming = false;

function getCanvasX(e) {
  const rect = canvas.getBoundingClientRect();
  return e.clientX - rect.left;
}

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'PLAYING') return;
  sound.ensureContext();
  isAiming = true;
  aimX = getCanvasX(e);
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!isAiming && e.pointerType === 'touch') return;
  if (state !== 'PLAYING') return;
  aimX = getCanvasX(e);
});

canvas.addEventListener('pointerup', (e) => {
  if (!isAiming) return;
  isAiming = false;
  aimX = getCanvasX(e);
  dropCurrentFood();
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (state === 'PLAYING') {
    aimAngle += Math.PI / 4;
    sound.playRotate();
  }
});

btnRotate.addEventListener('click', () => {
  if (state !== 'PLAYING') return;
  sound.ensureContext();
  aimAngle += Math.PI / 4;
  sound.playRotate();
});

btnLid.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.ensureContext();
  startPressingLid();
});

const stopLid = () => {
  if (isHoldingLid) releaseLidEarly();
};
window.addEventListener('pointerup', stopLid);
window.addEventListener('pointercancel', stopLid);

// 和太鼓＆バチの和風サウンドアイコン
const ICON_SOUND_ON = `
  <svg class="ui-icon ui-icon-craft" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="11" cy="13" r="6.8" fill="none" stroke="currentColor" stroke-width="2.6" />
    <circle cx="11" cy="13" r="2.2" />
    <path d="M5 4.5l4.2 4.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    <path d="M17 4.5l-4.2 4.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    <path d="M19.6 9.8a5 5 0 0 1 0 6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
  </svg>
`;

const ICON_SOUND_OFF = `
  <svg class="ui-icon ui-icon-craft" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="11" cy="13" r="6.8" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.45" />
    <circle cx="11" cy="13" r="2" opacity="0.45" />
    <path d="M4.5 5.5l15 14" stroke="#ff6b57" stroke-width="3" stroke-linecap="round" />
  </svg>
`;

function syncSoundLabels() {
  const iconSvg = sound.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
  btnSound.innerHTML = iconSvg;
  homeSoundIconEl.innerHTML = iconSvg;
}

const leaveOpening = () => {
  sound.ensureContext();
  sound.playTaikoSlam(0.92);
  showHomeScreen();
};

btnOpeningEnter.addEventListener('click', (e) => {
  e.stopPropagation();
  leaveOpening();
});

openingScreenEl.addEventListener('click', (event) => {
  if (event.target.closest('a')) return;
  leaveOpening();
});

btnSound.addEventListener('click', () => {
  sound.toggleMute();
  syncSoundLabels();
});

btnHomeSound.addEventListener('click', () => {
  sound.toggleMute();
  syncSoundLabels();
});

btnStartGame.addEventListener('click', () => {
  sound.ensureContext();
  enterPlayScreen();
});

btnHome.addEventListener('click', () => {
  sound.ensureContext();
  showHomeScreen();
});

btnResultHome.addEventListener('click', () => {
  sound.ensureContext();
  showHomeScreen();
});

btnReset.addEventListener('click', () => {
  sound.ensureContext();
  resetGame();
});

btnNextStage.addEventListener('click', () => {
  if (currentStageIndex < STAGES.length - 1) {
    sound.ensureContext();
    currentStageIndex += 1;
    resetGame();
  }
});

btnRetry.addEventListener('click', () => {
  sound.ensureContext();
  resetGame();
});

btnShareCard.addEventListener('click', () => {
  exportShareCard();
});

btnShareSns.addEventListener('click', () => {
  shareResultToSns();
});

window.addEventListener('keydown', (e) => {
  if (state === 'PLAYING') {
    if (e.key === 'ArrowLeft') aimX -= 18;
    if (e.key === 'ArrowRight') aimX += 18;
    if (e.key === 'r' || e.key === 'R') {
      aimAngle += Math.PI / 4;
      sound.playRotate();
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      dropCurrentFood();
    }
  }
});

window.addEventListener('resize', () => {
  computeLayout();
});

preloadSprites().then(() => {
  syncSoundLabels();
  renderHomeScreen();
  // Start on dramatic 3-beat slam Opening screen!
  state = 'HOME';
  requestAnimationFrame(tick);
});
