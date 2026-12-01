import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  LatheGeometry,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Procedural set pieces. Every builder returns one merged, indexed geometry (position + normal). */

const clean = (g: BufferGeometry) => {
  g.deleteAttribute('uv');
  return g.index ? g : g;
};

export const merge = (parts: BufferGeometry[]) => {
  const g = mergeGeometries(parts.map(clean));
  if (!g) throw new Error('mergeGeometries failed');
  g.computeBoundingBox();
  return g;
};

export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};

export const cyl = (rt: number, rb: number, h: number, x = 0, y = 0, z = 0, seg = 16) => {
  const g = new CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  return g;
};

const UP = new Vector3(0, 1, 0);
/** A rod between two points. */
export const rod = (a: Vector3, b: Vector3, r = 0.012, seg = 6) => {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const g = new CylinderGeometry(r, r, len, seg);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, dir.normalize()));
  const mid = a.clone().add(b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
};

/** Tripod base with a centre column, used by lights, cameras and C-stands. */
export const tripod = (height: number, spread = 0.42, hub = 0.5) => {
  const parts: BufferGeometry[] = [];
  const top = new Vector3(0, hub, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    parts.push(rod(top, new Vector3(Math.cos(a) * spread, 0.01, Math.sin(a) * spread), 0.011));
    parts.push(rod(new Vector3(0, hub * 0.55, 0), new Vector3(Math.cos(a) * spread * 0.45, hub * 0.55 - 0.05, Math.sin(a) * spread * 0.45), 0.006));
  }
  parts.push(rod(new Vector3(0, hub - 0.05, 0), new Vector3(0, height, 0), 0.016));
  parts.push(cyl(0.03, 0.03, 0.08, 0, hub, 0, 8));
  return merge(parts);
};

/** Softbox head: a square frustum opening towards +Z. */
export const softboxHead = (size = 0.9, depth = 0.5) => {
  const g = new CylinderGeometry(size * 0.72, size * 0.16, depth, 4, 1, true);
  g.rotateY(Math.PI / 4);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, -depth / 2);
  const ring = box(size * 0.1, size * 0.1, 0.12, 0, 0, -depth - 0.04);
  const mount = box(0.08, 0.16, 0.1, 0, -0.06, -depth - 0.12);
  return merge([g, ring, mount]);
};

export const cameraOnTripod = () => {
  const legs = tripod(1.25, 0.38, 0.6);
  const head = box(0.08, 0.06, 0.08, 0, 1.28, 0);
  const body = box(0.15, 0.11, 0.09, 0, 1.37, 0);
  const grip = box(0.04, 0.09, 0.07, 0.07, 1.37, 0.01);
  const prism = box(0.06, 0.05, 0.06, 0, 1.44, -0.005);
  const lensGeo = new CylinderGeometry(0.038, 0.045, 0.17, 14);
  lensGeo.rotateX(Math.PI / 2);
  lensGeo.translate(0, 1.37, 0.12);
  return merge([legs, head, body, grip, prism, lensGeo]);
};

export const sweep = (width = 3.4, height = 2.85, radius = 0.85, depth = 1.6) => {
  const segs = 40;
  const g = new PlaneGeometry(width, 1, 1, segs);
  const pos = g.getAttribute('position');
  const L = depth + (Math.PI / 2) * radius + (height - radius);
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) + 0.5; // 0 at front edge, 1 at top
    const s = t * L;
    let y: number, z: number;
    if (s < depth) {
      y = 0.004;
      z = radius + depth - s;
    } else if (s < depth + (Math.PI / 2) * radius) {
      const phi = (s - depth) / radius;
      y = radius - radius * Math.cos(phi) + 0.004;
      z = radius - radius * Math.sin(phi);
    } else {
      y = radius + (s - depth - (Math.PI / 2) * radius);
      z = 0;
    }
    pos.setXYZ(i, pos.getX(i), y, z);
  }
  g.computeVertexNormals();
  return clean(g);
};

export const plinth = (w = 0.62, h = 1.05, d = 0.62) => merge([box(w, h, d, 0, h / 2, 0), box(w + 0.03, 0.03, d + 0.03, 0, h, 0)]);

export const perfumeBottle = (scale = 1) => {
  const pts = [
    [0, 0], [0.07, 0], [0.085, 0.01], [0.09, 0.03], [0.09, 0.14], [0.08, 0.16], [0.03, 0.17], [0.025, 0.19], [0, 0.19],
  ].map(([x, y]) => new Vector2(x * scale, y * scale));
  const bottle = new LatheGeometry(pts, 24);
  const cap = box(0.07 * scale, 0.06 * scale, 0.07 * scale, 0, 0.215 * scale, 0);
  return merge([bottle, cap]);
};

export const jar = (scale = 1) => merge([cyl(0.08 * scale, 0.08 * scale, 0.09 * scale, 0, 0.045 * scale, 0, 24), cyl(0.085 * scale, 0.085 * scale, 0.035 * scale, 0, 0.105 * scale, 0, 24)]);

export const lensProduct = () => {
  const g = new CylinderGeometry(0.06, 0.07, 0.2, 24);
  g.translate(0, 0.1, 0);
  const ring = new TorusGeometry(0.066, 0.008, 6, 24);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 0.14, 0);
  return merge([g, ring]);
};

export const desk = (w = 2.2, d = 0.8, h = 0.74) => {
  const parts = [box(w, 0.04, d, 0, h, 0)];
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.12);
    parts.push(box(0.05, h - 0.02, 0.05, x, (h - 0.02) / 2, d / 2 - 0.08));
    parts.push(box(0.05, h - 0.02, 0.05, x, (h - 0.02) / 2, -d / 2 + 0.08));
    parts.push(box(0.05, 0.05, d - 0.16, x, 0.12, 0));
  }
  parts.push(box(w - 0.3, 0.05, 0.03, 0, h - 0.08, -d / 2 + 0.1));
  return merge(parts);
};

/** Monitor housing. The glowing panel is a separate screen mesh placed at z = +0.026. */
export const monitorFrame = (w = 0.95, h = 0.55) => {
  const frame = box(w + 0.03, h + 0.03, 0.04, 0, 0.42 + h / 2, 0);
  const neck = box(0.05, 0.36, 0.04, 0, 0.24, -0.05);
  const foot = box(0.28, 0.02, 0.2, 0, 0.01, -0.03);
  return merge([frame, neck, foot]);
};

export const keyboard = () => merge([box(0.44, 0.025, 0.14, 0, 0.0125, 0), box(0.07, 0.03, 0.11, 0.33, 0.015, 0.01)]);

export const laptopOpen = () => {
  const base = box(0.34, 0.015, 0.24, 0, 0.0075, 0);
  const lid = new BoxGeometry(0.34, 0.23, 0.012);
  lid.translate(0, 0.115, 0);
  lid.rotateX(-0.25);
  lid.translate(0, 0.01, -0.12);
  return merge([base, lid]);
};

export const easel = (w = 1.3, h = 0.95) => {
  const parts: BufferGeometry[] = [
    rod(new Vector3(-0.45, 0, 0.25), new Vector3(0, 2.1, 0), 0.018),
    rod(new Vector3(0.45, 0, 0.25), new Vector3(0, 2.1, 0), 0.018),
    rod(new Vector3(0, 0, -0.45), new Vector3(0, 1.9, -0.02), 0.015),
    box(w, h, 0.03, 0, 0.85 + h / 2, 0.08),
    box(w * 0.7, 0.05, 0.08, 0, 0.84, 0.11),
  ];
  return merge(parts);
};

export const stool = () => merge([cyl(0.18, 0.18, 0.05, 0, 0.66, 0, 20), rod(new Vector3(0, 0.64, 0), new Vector3(0, 0.1, 0), 0.025), cyl(0.24, 0.24, 0.03, 0, 0.02, 0, 20)]);

export const plant = () => {
  const parts: BufferGeometry[] = [cyl(0.17, 0.13, 0.38, 0, 0.19, 0, 18)];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = new SphereGeometry(0.11, 8, 6);
    leaf.scale(0.45, 1.6, 0.18);
    leaf.rotateZ(Math.cos(a) * 0.55);
    leaf.rotateX(Math.sin(a) * 0.55);
    leaf.translate(Math.cos(a) * 0.12, 0.62 + (i % 3) * 0.08, Math.sin(a) * 0.12);
    parts.push(leaf);
  }
  return merge(parts);
};
