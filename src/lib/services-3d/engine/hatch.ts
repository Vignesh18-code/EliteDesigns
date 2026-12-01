import { CanvasTexture, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping } from 'three';

/**
 * Builds a tileable pen-drawing texture in the style of the reference:
 * R: small clusters of parallel diagonal hatch strokes (bodies, clothing),
 * G: rows of short horizontal dashes (plinths, furniture, flat faces),
 * B: a few long, loose contour scribbles.
 * The sketch shader mixes the channels per material and reveals them with light.
 */

const SIZE = 1024;

const rand = (() => {
  let s = 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
})();

type Draw = (ctx: CanvasRenderingContext2D, ox: number, oy: number) => void;

const tiled = (ctx: CanvasRenderingContext2D, x: number, y: number, reach: number, draw: Draw) => {
  // Repeat strokes that cross the edges so the texture wraps seamlessly.
  for (const dx of [-SIZE, 0, SIZE]) {
    for (const dy of [-SIZE, 0, SIZE]) {
      if (x + dx < -reach || x + dx > SIZE + reach || y + dy < -reach || y + dy > SIZE + reach) continue;
      draw(ctx, dx, dy);
    }
  }
};

const layer = (paint: (ctx: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  paint(ctx);
  return ctx.getImageData(0, 0, SIZE, SIZE).data;
};

const pen = (ctx: CanvasRenderingContext2D, pts: [number, number][], width: number, alpha: number) => {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = width;
  ctx.stroke();
};

/** Clusters of 3–8 roughly parallel strokes, like quick pen shading. */
const hatchClusters = (ctx: CanvasRenderingContext2D) => {
  for (let i = 0; i < 230; i++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const a = -1.05 + (rand() - 0.5) * 0.35; // rising to the right, ~60°
    const n = 3 + Math.floor(rand() * 6);
    const len = 26 + rand() * 46;
    const gap = 5 + rand() * 4;
    const w = 1.8 + rand() * 1.4;
    const alpha = 0.55 + rand() * 0.45;
    const dir: [number, number] = [Math.cos(a), Math.sin(a)];
    const nrm: [number, number] = [-dir[1], dir[0]];
    // Decide every stroke once so the wrapped copies match exactly.
    const strokes = Array.from({ length: n }, (_, k) => {
      const s = k * gap + (rand() - 0.5) * 2;
      const l = len * (0.7 + rand() * 0.45);
      const sx = x + nrm[0] * s + dir[0] * (rand() - 0.5) * 8;
      const sy = y + nrm[1] * s + dir[1] * (rand() - 0.5) * 8;
      return [sx, sy, l] as const;
    });
    tiled(ctx, x, y, len + n * gap, (c, ox, oy) => {
      for (const [sx, sy, l] of strokes) {
        pen(c, [[sx + ox, sy + oy], [sx + ox + dir[0] * l, sy + oy + dir[1] * l]], w, alpha);
      }
    });
  }
};

/** Rows of short horizontal dashes, the texture on the reference plinths. */
const dashRows = (ctx: CanvasRenderingContext2D) => {
  for (let row = 0; row < SIZE; row += 9 + rand() * 4) {
    let x = rand() * 30;
    while (x < SIZE) {
      const len = 10 + rand() * 34;
      if (rand() > 0.28) {
        const y = row + (rand() - 0.5) * 3;
        const tilt = (rand() - 0.5) * 3;
        const w = 1.7 + rand() * 1.2;
        const alpha = 0.45 + rand() * 0.5;
        tiled(ctx, x, y, len, (c, ox, oy) => pen(c, [[x + ox, y + oy], [x + len + ox, y + tilt + oy]], w, alpha));
      }
      x += len + 4 + rand() * 16;
    }
  }
};

/** Long loose scribbles that read as fold and contour lines. */
const contours = (ctx: CanvasRenderingContext2D) => {
  for (let i = 0; i < 70; i++) {
    const pts: [number, number][] = [];
    let x = rand() * SIZE;
    let y = rand() * SIZE;
    let a = rand() * Math.PI * 2;
    const steps = 6 + Math.floor(rand() * 8);
    for (let k = 0; k < steps; k++) {
      pts.push([x, y]);
      a += (rand() - 0.5) * 0.9;
      x += Math.cos(a) * 14;
      y += Math.sin(a) * 14;
    }
    const w = 1.6 + rand() * 1.2;
    const alpha = 0.5 + rand() * 0.45;
    tiled(ctx, pts[0][0], pts[0][1], steps * 14, (c, ox, oy) =>
      pen(c, pts.map(([px, py]) => [px + ox, py + oy]), w, alpha),
    );
  }
};

export const createHatchTexture = (anisotropy: number) => {
  const r = layer(hatchClusters);
  const g = layer(dashRows);
  const b = layer(contours);

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < out.data.length; i += 4) {
    out.data[i] = r[i];
    out.data[i + 1] = g[i];
    out.data[i + 2] = b[i];
    out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);

  const tex = new CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.colorSpace = NoColorSpace;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
};
