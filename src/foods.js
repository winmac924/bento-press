import Matter from 'matter-js';

const spriteCache = new Map();

export function preloadSprites() {
  return Promise.all(
    FOODS.map(
      (f) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            spriteCache.set(f.id, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = f.spritePath;
        })
    )
  );
}

export function getSprite(id) {
  return spriteCache.get(id) || null;
}

export const FOODS = [
  {
    id: 'onigiri',
    name: '塩梅おにぎり',
    emoji: '🍙',
    spritePath: './sprites/onigiri.png',
    sizeClass: '大',
    colorGroup: 'white',
    kcal: 195,
    baseScore: 260,
    drawW: 86,
    drawH: 82,
    areaEstimate: 4100,
    weight: 1.65,
    createBody(x, y, angle, scale = 1) {
      const r = 41 * scale;
      return Matter.Bodies.polygon(x, y, 3, r, {
        angle: angle - Math.PI / 6,
        chamfer: { radius: 11 * scale },
        restitution: 0.12,
        friction: 0.72,
        density: 0.0025,
        label: 'food:onigiri'
      });
    },
    spriteAngleOffset: Math.PI / 6
  },
  {
    id: 'ebifry',
    name: '特大エビフライ',
    emoji: '🍤',
    spritePath: './sprites/ebifry.png',
    sizeClass: '大',
    colorGroup: 'brown',
    kcal: 215,
    baseScore: 310,
    drawW: 132,
    drawH: 54,
    areaEstimate: 4200,
    weight: 1.35,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.rectangle(x, y, 118 * scale, 38 * scale, {
        angle,
        chamfer: { radius: 16 * scale },
        restitution: 0.18,
        friction: 0.62,
        density: 0.0021,
        label: 'food:ebifry'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'hamburg',
    name: 'デミハンバーグ',
    emoji: '🥩',
    spritePath: './sprites/hamburg.png',
    sizeClass: '大',
    colorGroup: 'brown',
    kcal: 260,
    baseScore: 300,
    drawW: 94,
    drawH: 71,
    areaEstimate: 4400,
    weight: 1.85,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.rectangle(x, y, 82 * scale, 56 * scale, {
        angle,
        chamfer: { radius: 24 * scale },
        restitution: 0.14,
        friction: 0.74,
        density: 0.0029,
        label: 'food:hamburg'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'salmon',
    name: '焼き鮭の切り身',
    emoji: '🐟',
    spritePath: './sprites/salmon.png',
    sizeClass: '大',
    colorGroup: 'red',
    kcal: 180,
    baseScore: 270,
    drawW: 112,
    drawH: 64,
    areaEstimate: 3600,
    weight: 1.3,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.rectangle(x, y, 98 * scale, 40 * scale, {
        angle,
        chamfer: { radius: 14 * scale },
        restitution: 0.16,
        friction: 0.62,
        density: 0.0022,
        label: 'food:salmon'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'tamagoyaki',
    name: '厚焼き玉子焼き',
    emoji: '🟨',
    spritePath: './sprites/tamagoyaki.png',
    sizeClass: '中',
    colorGroup: 'yellow',
    kcal: 135,
    baseScore: 210,
    drawW: 74,
    drawH: 56,
    areaEstimate: 3100,
    weight: 1.1,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.rectangle(x, y, 64 * scale, 44 * scale, {
        angle,
        chamfer: { radius: 10 * scale },
        restitution: 0.22,
        friction: 0.6,
        density: 0.0019,
        label: 'food:tamagoyaki'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'karaage',
    name: '揚げたて唐揚げ',
    emoji: '🍗',
    spritePath: './sprites/karaage.png',
    sizeClass: '中',
    colorGroup: 'brown',
    kcal: 170,
    baseScore: 220,
    drawW: 62,
    drawH: 54,
    areaEstimate: 2500,
    weight: 1.25,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.circle(x, y, 26 * scale, {
        angle,
        restitution: 0.2,
        friction: 0.64,
        density: 0.0022,
        label: 'food:karaage'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'tako',
    name: 'タコさんウインナー',
    emoji: '🐙',
    spritePath: './sprites/tako.png',
    sizeClass: '小',
    colorGroup: 'red',
    kcal: 95,
    baseScore: 190,
    drawW: 50,
    drawH: 48,
    areaEstimate: 1650,
    weight: 0.78,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.circle(x, y, 21 * scale, {
        angle,
        restitution: 0.44,
        friction: 0.38,
        density: 0.0015,
        label: 'food:tako'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'broccoli',
    name: 'ブロッコリー',
    emoji: '🥦',
    spritePath: './sprites/broccoli.png?v=2',
    sizeClass: '小',
    colorGroup: 'green',
    kcal: 45,
    baseScore: 160,
    drawW: 50,
    drawH: 47,
    areaEstimate: 1750,
    weight: 0.72,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.circle(x, y, 21 * scale, {
        angle,
        restitution: 0.28,
        friction: 0.72,
        density: 0.0014,
        label: 'food:broccoli'
      });
    },
    spriteAngleOffset: 0
  },
  {
    id: 'tomato',
    name: 'プチトマト',
    emoji: '🍅',
    spritePath: './sprites/tomato.png',
    sizeClass: '小',
    colorGroup: 'red',
    kcal: 30,
    baseScore: 130,
    drawW: 32,
    drawH: 38,
    areaEstimate: 900,
    weight: 0.55,
    createBody(x, y, angle, scale = 1) {
      return Matter.Bodies.circle(x, y, 15 * scale, {
        angle,
        restitution: 0.52,
        friction: 0.22,
        density: 0.0015,
        label: 'food:tomato'
      });
    },
    spriteAngleOffset: 0
  }
];

export const FOOD_MAP = Object.fromEntries(FOODS.map((f) => [f.id, f]));

export function drawFoodSprite(ctx, food, scale = 1, squashX = 1, squashY = 1) {
  const img = getSprite(food.id);
  const w = food.drawW * scale * squashX;
  const h = food.drawH * scale * squashY;

  ctx.save();
  if (food.spriteAngleOffset) {
    ctx.rotate(food.spriteAngleOffset);
  }
  ctx.shadowColor = 'rgba(30, 16, 6, 0.34)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    ctx.fillStyle = '#c87f35';
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function evaluateCombos(items) {
  const combos = [];
  const colors = new Set(items.map((it) => it.food.colorGroup));
  if (colors.has('red') && colors.has('yellow') && colors.has('green')) {
    combos.push({ id: 'irodori', label: '彩り満点 +30%', bonus: 0.30 });
  }
  const takoCount = items.filter((it) => it.food.id === 'tako').length;
  if (takoCount >= 2) {
    combos.push({ id: 'takopa', label: 'タコパ +20%', bonus: 0.20 });
  }
  const brownCount = items.filter((it) => it.food.colorGroup === 'brown').length;
  if (brownCount >= 3) {
    combos.push({ id: 'brown', label: '茶色しか勝たん +25%', bonus: 0.25 });
  }
  const megaCount = items.filter((it) => it.isMega).length;
  if (megaCount >= 1) {
    combos.push({ id: 'mega', label: '特大制圧 +40%', bonus: 0.40 });
  }
  const uniqueTypes = new Set(items.map((it) => it.food.id)).size;
  if (uniqueTypes >= 5) {
    combos.push({ id: 'deluxe', label: '幕の内デラックス +35%', bonus: 0.35 });
  }
  return combos;
}

export function pickRandomFood(lastId = null, dropCount = 0, megaEvery = 6) {
  const pool = FOODS.filter((f) => f.id !== lastId);
  const food = pool[Math.floor(Math.random() * pool.length)];
  const isMega = megaEvery > 0 && dropCount > 0 && (dropCount + 1) % megaEvery === 0;
  return { food, isMega };
}
