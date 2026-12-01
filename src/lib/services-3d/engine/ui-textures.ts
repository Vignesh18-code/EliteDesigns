import { CanvasTexture, SRGBColorSpace } from 'three';
import type { ScreenSource } from './kit';

/** Canvas-drawn interfaces shown on monitors and floating panels. */

const FONT = '"Host Grotesk", system-ui, sans-serif';
const DISPLAY = 'Anton, "Host Grotesk", sans-serif';

type Ctx = CanvasRenderingContext2D;

const make = (w: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void): ScreenSource => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, aspect: w / h };
};

const rr = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, lw = 2) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
};

const text = (ctx: Ctx, s: string, x: number, y: number, size: number, color: string, weight = 400, font = FONT, align: CanvasTextAlign = 'left') => {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
};

const cover = (ctx: Ctx, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, r = 0) => {
  const ia = img.width / img.height;
  const ta = w / h;
  let sw = img.width, sh = img.height, sx = 0, sy = 0;
  if (ia > ta) {
    sw = img.height * ta;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / ta;
    sy = (img.height - sh) / 2;
  }
  ctx.save();
  if (r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
};

const lines = (ctx: Ctx, x: number, y: number, widths: number[], gap: number, h: number, color: string) => {
  widths.forEach((w, i) => rr(ctx, x, y + i * gap, w, h, h / 2, color));
};

type Img = HTMLImageElement;

/* ---------- Video & design workplace ---------- */

export const editTimeline = (main: Img, a: Img, b: Img, accent: string) =>
  make(1600, 900, (ctx, w, h) => {
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, w, h);
    rr(ctx, 0, 0, w, 44, 0, '#1b1b20');
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => rr(ctx, 18 + i * 22, 15, 13, 13, 7, c));
    text(ctx, 'Brand Film — Final Cut v3', w / 2, 29, 17, '#9a9aa3', 500, FONT, 'center');

    // Media bin
    rr(ctx, 14, 58, 340, 410, 10, '#18181d');
    text(ctx, 'MEDIA', 32, 88, 14, '#6d6d78', 600);
    [main, a, b, a, main, b].forEach((img, i) => {
      const x = 30 + (i % 2) * 160, y = 104 + Math.floor(i / 2) * 118;
      cover(ctx, img, x, y, 148, 84, 6);
      lines(ctx, x, y + 94, [110], 0, 7, '#2c2c34');
    });

    // Program monitor
    rr(ctx, 368, 58, 830, 410, 10, '#000');
    cover(ctx, main, 378, 68, 810, 360, 6);
    text(ctx, '00:01:24:12', 392, 452, 18, '#e8e8ee', 600);
    rr(ctx, 1150, 444, 12, 12, 6, '#ff3b30');
    text(ctx, 'REC', 1140, 455, 14, '#ff6b62', 600, FONT, 'right');

    // Grading panel
    rr(ctx, 1212, 58, 374, 410, 10, '#18181d');
    text(ctx, 'COLOUR', 1232, 88, 14, '#6d6d78', 600);
    ['Lift', 'Gamma', 'Gain'].forEach((label, i) => {
      const cx = 1272 + i * 118, cy = 170;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
      g.addColorStop(0, '#666');
      g.addColorStop(1, ['#2f5fff', '#ff7a2f', '#29d391'][i]);
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#3a3a44';
      ctx.lineWidth = 2;
      ctx.stroke();
      rr(ctx, cx - 6 + (i - 1) * 8, cy - 6 - i * 6, 12, 12, 6, '#fff');
      text(ctx, label, cx, cy + 74, 14, '#8b8b96', 500, FONT, 'center');
    });
    for (let i = 0; i < 5; i++) {
      text(ctx, ['Exposure', 'Contrast', 'Highlights', 'Shadows', 'Saturation'][i], 1232, 300 + i * 34, 14, '#8b8b96');
      rr(ctx, 1352, 292 + i * 34, 210, 5, 3, '#2c2c34');
      rr(ctx, 1352, 292 + i * 34, 70 + ((i * 53) % 130), 5, 3, accent);
    }

    // Timeline
    rr(ctx, 14, 482, w - 28, h - 496, 10, '#16161b');
    for (let i = 0; i < 64; i++) {
      const x = 120 + i * 23;
      ctx.fillStyle = '#3a3a44';
      ctx.fillRect(x, 500, 1, i % 4 === 0 ? 14 : 7);
      if (i % 8 === 0) text(ctx, `00:0${Math.floor(i / 8)}:00`, x + 4, 512, 12, '#6d6d78');
    }
    const tracks = ['V3', 'V2', 'V1', 'A1', 'A2'];
    tracks.forEach((t, i) => {
      const y = 532 + i * 68;
      text(ctx, t, 32, y + 38, 15, '#6d6d78', 600);
      rr(ctx, 70, y + 8, 36, 36, 6, '#22222a');
      ctx.fillStyle = '#1c1c22';
      ctx.fillRect(116, y, w - 150, 56);
    });
    const clip = (x: number, track: number, len: number, color: string, img?: Img) => {
      const y = 532 + track * 68 + 4;
      rr(ctx, x, y, len, 48, 6, color);
      if (img) {
        for (let k = 0; k < Math.floor(len / 80); k++) cover(ctx, img, x + 4 + k * 80, y + 4, 76, 40, 3);
      }
    };
    clip(160, 0, 220, '#8a5cff');
    clip(720, 0, 160, '#8a5cff');
    clip(300, 1, 360, accent);
    clip(980, 1, 300, accent);
    clip(120, 2, 420, '#2a2a33', main);
    clip(548, 2, 330, '#2a2a33', a);
    clip(886, 2, 560, '#2a2a33', b);
    [3, 4].forEach((track) => {
      const y = 532 + track * 68 + 4;
      rr(ctx, 120, y, track === 3 ? 1320 : 900, 48, 6, track === 3 ? '#1f6b52' : '#20506b');
      ctx.strokeStyle = track === 3 ? '#52e3a4' : '#5bc0ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 124; x < (track === 3 ? 1436 : 1016); x += 3) {
        const amp = (Math.sin(x * 0.05) * 0.5 + Math.sin(x * 0.013) * 0.5) * 16 * (0.4 + Math.abs(Math.sin(x * 0.002 + track)));
        ctx.moveTo(x, y + 24 - amp);
        ctx.lineTo(x, y + 24 + amp);
      }
      ctx.stroke();
    });
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(812, 494, 2, h - 520);
    rr(ctx, 803, 490, 20, 14, 3, '#ff3b30');
  });

export const designBoard = (brand: Img, accent: string) =>
  make(1600, 900, (ctx, w, h) => {
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, w, h);
    rr(ctx, 0, 0, w, 50, 0, '#2a2a2a');
    for (let i = 0; i < 7; i++) rr(ctx, 20 + i * 44, 13, 26, 26, 6, i === 1 ? accent : '#3a3a3a');
    text(ctx, 'Elite Designs — Brand System', w / 2, 32, 17, '#c9c9c9', 500, FONT, 'center');
    rr(ctx, w - 130, 12, 110, 28, 8, accent);
    text(ctx, 'Share', w - 75, 31, 15, '#fff', 600, FONT, 'center');

    // Layers
    rr(ctx, 0, 50, 250, h - 50, 0, '#252525');
    text(ctx, 'Layers', 20, 86, 15, '#dcdcdc', 600);
    ['Cover', 'Poster / A2', 'Logo lockup', 'Palette', 'Type scale', 'Social / 1:1', 'Mockups', 'Icons'].forEach((l, i) => {
      if (i === 1) rr(ctx, 8, 104 + i * 38, 234, 32, 6, '#3a4f8f');
      rr(ctx, 22, 114 + i * 38, 12, 12, 2, undefined, '#9a9a9a', 1.5);
      text(ctx, l, 46, 125 + i * 38, 14, '#cfcfcf');
    });

    // Canvas
    ctx.fillStyle = '#2c2c2c';
    ctx.fillRect(250, 50, 1100, h - 50);
    cover(ctx, brand, 290, 110, 460, 300, 4);
    text(ctx, 'Cover', 290, 100, 13, '#9a9a9a');

    rr(ctx, 790, 110, 300, 400, 4, '#f2ece0');
    text(ctx, 'Poster / A2', 790, 100, 13, '#9a9a9a');
    text(ctx, 'ELITE', 812, 230, 112, '#1d3fd8', 400, DISPLAY);
    ctx.fillStyle = '#1d3fd8';
    ctx.beginPath();
    ctx.arc(1010, 380, 60, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, 812, 330, 120, 120, 0, '#111');
    lines(ctx, 812, 470, [200, 150], 16, 8, '#bdb6a6');
    // selection
    ctx.strokeStyle = '#4d9bff';
    ctx.lineWidth = 2;
    ctx.strokeRect(785, 105, 310, 410);
    [[785, 105], [1095, 105], [785, 515], [1095, 515]].forEach(([x, y]) => rr(ctx, x - 6, y - 6, 12, 12, 2, '#fff', '#4d9bff'));

    rr(ctx, 1130, 110, 190, 380, 26, '#111');
    cover(ctx, brand, 1142, 150, 166, 200, 10);
    lines(ctx, 1144, 370, [140, 110, 150], 22, 10, '#3a3a3a');
    rr(ctx, 1144, 444, 80, 28, 14, accent);

    cover(ctx, brand, 290, 450, 220, 220, 4);
    ['#1d3fd8', '#f2ece0', '#111111', accent, '#d9d2c2'].forEach((c, i) => rr(ctx, 540 + i * 46, 450, 38, 38, 19, c));
    text(ctx, 'Aa', 540, 600, 90, '#e9e9e9', 400, DISPLAY);
    lines(ctx, 540, 630, [160, 120], 18, 8, '#4a4a4a');

    // Properties
    rr(ctx, 1350, 50, 250, h - 50, 0, '#252525');
    text(ctx, 'Design', 1370, 86, 15, '#dcdcdc', 600);
    ['W 300', 'H 400', 'X 790', 'Y 110'].forEach((t, i) => {
      rr(ctx, 1370 + (i % 2) * 112, 104 + Math.floor(i / 2) * 44, 100, 34, 6, '#2f2f2f');
      text(ctx, t, 1384 + (i % 2) * 112, 126 + Math.floor(i / 2) * 44, 14, '#cfcfcf');
    });
    text(ctx, 'Fill', 1370, 228, 14, '#9a9a9a', 600);
    rr(ctx, 1370, 240, 26, 26, 4, '#f2ece0');
    text(ctx, 'F2ECE0', 1406, 259, 14, '#cfcfcf');
    text(ctx, 'Text', 1370, 306, 14, '#9a9a9a', 600);
    text(ctx, 'Anton · 112', 1370, 334, 15, '#cfcfcf');
    lines(ctx, 1370, 360, [200, 160, 180, 120], 26, 10, '#333');
  });

export const colourGrade = (img: Img, accent: string) =>
  make(1600, 900, (ctx, w, h) => {
    ctx.fillStyle = '#0e0e10';
    ctx.fillRect(0, 0, w, h);
    cover(ctx, img, 30, 30, 1100, 620, 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(30, 30, 550, 620);
    ctx.clip();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(30, 30, 550, 620);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.fillRect(579, 30, 3, 620);
    text(ctx, 'LOG', 50, 70, 18, '#fff', 600);
    text(ctx, 'GRADED', 1110, 70, 18, '#fff', 600, FONT, 'right');
    rr(ctx, 1150, 30, 420, 620, 8, '#17171a');
    text(ctx, 'Waveform', 1172, 66, 15, '#8b8b96', 600);
    for (let i = 0; i < 2600; i++) {
      const x = 1172 + Math.random() * 376;
      const y = 120 + (0.5 + 0.35 * Math.sin(x * 0.03) + (Math.random() - 0.5) * 0.4) * 220;
      ctx.fillStyle = ['rgba(255,80,80,.5)', 'rgba(80,255,140,.5)', 'rgba(90,140,255,.5)'][i % 3];
      ctx.fillRect(x, y, 2, 2);
    }
    ['Lift', 'Gamma', 'Gain'].forEach((l, i) => {
      const cx = 1222 + i * 136, cy = 480;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.strokeStyle = '#3a3a44';
      ctx.lineWidth = 3;
      ctx.stroke();
      rr(ctx, cx - 7 + i * 6, cy - 7 - i * 5, 14, 14, 7, accent);
      text(ctx, l, cx, cy + 84, 14, '#8b8b96', 500, FONT, 'center');
    });
    rr(ctx, 30, 680, w - 60, 190, 8, '#17171a');
    for (let i = 0; i < 9; i++) cover(ctx, img, 50 + i * 168, 702, 156, 92, 4);
    rr(ctx, 50 + 4 * 168 - 4, 698, 164, 100, 6, undefined, accent, 3);
    lines(ctx, 50, 820, [600, 380], 22, 8, '#2c2c34');
  });

/* ---------- Digital tech ---------- */

const phone = (ctx: Ctx, w: number, h: number, bg: string) => {
  ctx.clearRect(0, 0, w, h);
  rr(ctx, 4, 4, w - 8, h - 8, 64, '#0a0a0a', '#3a3a3a', 6);
  rr(ctx, 22, 22, w - 44, h - 44, 48, bg);
  rr(ctx, w / 2 - 70, 36, 140, 34, 17, '#000');
};

const statusBar = (ctx: Ctx, w: number, color: string) => {
  text(ctx, '9:41', 64, 62, 22, color, 600);
  rr(ctx, w - 110, 48, 40, 18, 5, undefined, color, 2);
  rr(ctx, w - 107, 51, 28, 12, 3, color);
};

export const socialFeed = (img: Img, accent: string) =>
  make(560, 1140, (ctx, w, h) => {
    phone(ctx, w, h, '#ffffff');
    statusBar(ctx, w, '#111');
    text(ctx, 'elitedesigns', 48, 130, 30, '#111', 700);
    rr(ctx, w - 130, 104, 30, 30, 8, undefined, '#111', 2.5);
    rr(ctx, w - 84, 104, 30, 30, 15, undefined, '#111', 2.5);
    for (let i = 0; i < 5; i++) {
      const cx = 86 + i * 98, cy = 210;
      const g = ctx.createLinearGradient(cx - 40, cy - 40, cx + 40, cy + 40);
      g.addColorStop(0, accent);
      g.addColorStop(1, '#ff3d77');
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.clip();
      cover(ctx, img, cx - 34, cy - 34, 68, 68);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(70, 316, 22, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    text(ctx, 'elitedesigns', 104, 312, 20, '#111', 700);
    text(ctx, 'Sponsored', 104, 336, 16, '#777');
    cover(ctx, img, 22, 356, w - 44, 520);
    // actions
    ctx.fillStyle = '#ff2d55';
    ctx.beginPath();
    const hx = 60, hy = 912;
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 22, hy - 8, hx - 8, hy - 22, hx, hy - 10);
    ctx.bezierCurveTo(hx + 8, hy - 22, hx + 22, hy - 8, hx, hy + 8);
    ctx.fill();
    rr(ctx, 92, 896, 28, 28, 14, undefined, '#111', 2.5);
    rr(ctx, 140, 898, 26, 24, 4, undefined, '#111', 2.5);
    rr(ctx, w - 160, 900, 120, 20, 10, accent);
    text(ctx, '12,480 likes', 44, 962, 20, '#111', 700);
    lines(ctx, 44, 984, [420, 360, 240], 26, 12, '#d9d9d9');
  });

export const appScreen = (img: Img, accent: string) =>
  make(560, 1140, (ctx, w, h) => {
    phone(ctx, w, h, '#f6f4ef');
    statusBar(ctx, w, '#111');
    text(ctx, 'Shop', 48, 132, 40, '#111', 700);
    rr(ctx, w - 96, 100, 46, 46, 23, '#111');
    cover(ctx, img, 44, 170, w - 88, 470, 30);
    rr(ctx, 64, 190, 96, 34, 17, '#111');
    text(ctx, 'NEW', 112, 213, 16, '#fff', 700, FONT, 'center');
    text(ctx, 'Glow Serum', 48, 700, 38, '#111', 700);
    text(ctx, '★★★★★  4.9 (2.1k)', 48, 740, 20, '#8a7a4a', 600);
    text(ctx, '$48', w - 48, 700, 38, '#111', 700, FONT, 'right');
    lines(ctx, 48, 772, [440, 380, 300], 24, 11, '#dedad1');
    rr(ctx, 44, 880, w - 88, 84, 42, accent);
    text(ctx, 'Add to bag', w / 2, 932, 26, '#111', 700, FONT, 'center');
    rr(ctx, 22, h - 140, w - 44, 118, 0, '#fff');
    for (let i = 0; i < 4; i++) rr(ctx, 74 + i * 120, h - 108, 34, 34, 10, i === 1 ? accent : '#cfcac0');
  });

export const adsDashboard = (accent: string) =>
  make(1600, 1000, (ctx, w, h) => {
    ctx.fillStyle = '#0f1116';
    ctx.fillRect(0, 0, w, h);
    rr(ctx, 0, 0, 230, h, 0, '#151821');
    rr(ctx, 30, 34, 40, 40, 12, accent);
    ['Overview', 'Campaigns', 'Audiences', 'Creatives', 'Reports'].forEach((l, i) => {
      if (i === 1) rr(ctx, 16, 108 + i * 52, 198, 42, 10, '#232838');
      text(ctx, l, 40, 135 + i * 52, 18, i === 1 ? '#fff' : '#7c8496', 500);
    });
    text(ctx, 'Campaign performance', 270, 80, 34, '#fff', 700);
    text(ctx, 'Last 30 days · All placements', 270, 112, 18, '#7c8496');
    rr(ctx, w - 230, 54, 190, 48, 12, accent);
    text(ctx, '+ New campaign', w - 135, 85, 18, '#111', 700, FONT, 'center');

    const kpis = [['Reach', '2.4M', '+18%'], ['CTR', '3.9%', '+0.7'], ['CPC', '$0.42', '−12%'], ['ROAS', '5.2×', '+1.4']];
    kpis.forEach(([k, v, d], i) => {
      const x = 270 + i * 326;
      rr(ctx, x, 140, 306, 140, 16, '#171b25');
      text(ctx, k, x + 24, 180, 18, '#7c8496', 500);
      text(ctx, v, x + 24, 240, 50, '#fff', 700);
      text(ctx, d, x + 282, 240, 18, '#34d399', 600, FONT, 'right');
    });

    rr(ctx, 270, 300, 900, 420, 16, '#171b25');
    text(ctx, 'Conversions', 300, 344, 20, '#fff', 600);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 30; i++) {
      const x = 300 + i * 28;
      const y = 660 - (60 + i * 8 + Math.sin(i * 0.7) * 30 + Math.sin(i * 1.9) * 14);
      pts.push([x, y]);
    }
    const grad = ctx.createLinearGradient(0, 380, 0, 690);
    grad.addColorStop(0, accent + 'aa');
    grad.addColorStop(1, accent + '00');
    ctx.beginPath();
    ctx.moveTo(pts[0][0], 690);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(pts[pts.length - 1][0], 690);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#232838';
      ctx.fillRect(300, 400 + i * 64, 840, 1);
    }

    rr(ctx, 1190, 300, 370, 420, 16, '#171b25');
    text(ctx, 'Spend by placement', 1214, 344, 20, '#fff', 600);
    [['Reels', 0.82], ['Feed', 0.64], ['Stories', 0.48], ['Search', 0.3]].forEach(([l, v], i) => {
      text(ctx, l as string, 1214, 404 + i * 76, 17, '#7c8496');
      rr(ctx, 1214, 416 + i * 76, 320, 18, 9, '#232838');
      rr(ctx, 1214, 416 + i * 76, 320 * (v as number), 18, 9, i === 0 ? accent : '#4b5570');
    });

    rr(ctx, 270, 740, 1290, 230, 16, '#171b25');
    [['Serum launch — Reels', 'Active', '$4,820', '6.1×'], ['Lookbook — Carousel', 'Active', '$2,140', '4.4×'], ['Retargeting — Feed', 'Learning', '$980', '3.2×']].forEach((r, i) => {
      const y = 800 + i * 58;
      rr(ctx, 300, y - 14, 12, 12, 6, r[1] === 'Active' ? '#34d399' : accent);
      text(ctx, r[0], 330, y, 19, '#fff', 500);
      text(ctx, r[1], 820, y, 18, '#7c8496');
      text(ctx, r[2], 1100, y, 19, '#fff', 600);
      text(ctx, r[3], 1500, y, 19, '#34d399', 700, FONT, 'right');
    });
  });

export const websiteMock = (img: Img, accent: string) =>
  make(1600, 1000, (ctx, w, h) => {
    ctx.fillStyle = '#f4f3ef';
    ctx.fillRect(0, 0, w, h);
    rr(ctx, 0, 0, w, 64, 0, '#e3e1dc');
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => rr(ctx, 24 + i * 26, 25, 15, 15, 8, c));
    rr(ctx, 520, 16, 560, 34, 17, '#f4f3ef');
    text(ctx, 'elitedesigns.studio', 800, 40, 18, '#555', 500, FONT, 'center');
    text(ctx, 'ELITE', 70, 140, 34, '#111', 400, DISPLAY);
    ctx.beginPath();
    ctx.arc(170, 126, 7, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ['Work', 'Services', 'Studio', 'Contact'].forEach((l, i) => text(ctx, l, 1060 + i * 120, 136, 20, '#333', 500));
    text(ctx, 'WE BUILD', 70, 330, 128, '#111', 400, DISPLAY);
    text(ctx, 'BRANDS', 70, 456, 128, '#111', 400, DISPLAY);
    text(ctx, 'THAT MOVE.', 70, 582, 128, '#111', 400, DISPLAY);
    lines(ctx, 72, 630, [520, 460, 380], 30, 13, '#cfccc4');
    rr(ctx, 70, 750, 230, 66, 33, '#111');
    text(ctx, 'Start a project', 185, 792, 20, '#fff', 600, FONT, 'center');
    rr(ctx, 320, 750, 66, 66, 33, accent);
    cover(ctx, img, 820, 200, 710, 620, 18);
    rr(ctx, 850, 740, 260, 54, 27, 'rgba(255,255,255,.9)');
    text(ctx, '★ 4.9 · 120+ launches', 980, 774, 18, '#111', 600, FONT, 'center');
    for (let i = 0; i < 3; i++) rr(ctx, 70 + i * 500, 870, 470, 140, 14, '#e6e3dc');
  });

export const aiChat = (accent: string) =>
  make(1200, 900, (ctx, w, h) => {
    ctx.fillStyle = '#0d0e12';
    ctx.fillRect(0, 0, w, h);
    rr(ctx, 0, 0, w, 80, 0, '#14161c');
    ctx.save();
    ctx.translate(48, 40);
    ctx.fillStyle = accent;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 18 : 6;
      const a = (i / 8) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ctx.restore();
    text(ctx, 'AI Studio', 82, 50, 26, '#fff', 700);
    rr(ctx, w - 176, 22, 140, 36, 18, '#1f222b');
    text(ctx, '● Online', w - 106, 46, 16, '#34d399', 600, FONT, 'center');

    rr(ctx, w - 640, 120, 600, 74, 22, accent);
    text(ctx, 'Write 3 hooks for our serum launch reel', w - 610, 165, 22, '#111', 600);

    rr(ctx, 40, 230, 760, 290, 22, '#1a1d25');
    text(ctx, 'Here are three scroll-stopping hooks:', 70, 280, 22, '#fff', 600);
    ['1.  Your skin’s new morning ritual.', '2.  7 days. Visible glow. No filter.', '3.  The serum everyone keeps asking about.'].forEach((t, i) =>
      text(ctx, t, 70, 336 + i * 50, 22, '#c9cdd8'),
    );
    rr(ctx, 70, 476, 150, 28, 14, '#262a35');
    rr(ctx, 232, 476, 150, 28, 14, '#262a35');

    rr(ctx, 40, 550, 520, 170, 22, '#1a1d25');
    text(ctx, 'Automation', 70, 596, 20, '#7c8496', 600);
    ['Lead', 'CRM', 'Email'].forEach((n, i) => {
      rr(ctx, 70 + i * 160, 620, 120, 64, 14, i === 1 ? accent : '#262a35');
      text(ctx, n, 130 + i * 160, 660, 20, i === 1 ? '#111' : '#fff', 600, FONT, 'center');
      if (i < 2) {
        ctx.fillStyle = '#4b5570';
        ctx.fillRect(190 + i * 160, 651, 40, 3);
      }
    });
    [0, 1, 2].forEach((i) => rr(ctx, 600 + i * 26, 640, 14, 14, 7, i === 2 ? '#4b5570' : accent));

    rr(ctx, 40, h - 120, w - 80, 80, 40, '#1a1d25', '#2a2e3a');
    text(ctx, 'Ask anything…', 84, h - 70, 22, '#6d7486');
    rr(ctx, w - 116, h - 110, 60, 60, 30, accent);
  });
