import { BufferGeometry, Color, Group, Mesh, Object3D, PlaneGeometry, ShaderMaterial, Texture, Vector3 } from 'three';
import type { Assets, FigureName, ImageName } from './assets';
import { OCCLUDER_LAYER, SKETCH_LAYER } from './lines';
import { createGlowMaterial, createScreenMaterial, createSketchMaterial, type GlowOptions } from './materials';

export interface Place {
  x?: number;
  y?: number;
  z?: number;
  rotY?: number;
  /** World XZ point the object should turn to face (+Z forward). */
  face?: [number, number];
  scale?: number;
}

export interface ScreenSource {
  texture: Texture;
  aspect: number;
  average?: Color;
}

export interface ScreenOpts {
  brightness?: number;
  halo?: number;
  scanlines?: number;
  flicker?: number;
}

const normalized = new WeakSet<BufferGeometry>();

export const place = (obj: Object3D, p: Place) => {
  obj.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
  if (p.face) obj.rotation.y = Math.atan2(p.face[0] - obj.position.x, p.face[1] - obj.position.z);
  else if (p.rotY !== undefined) obj.rotation.y = p.rotY;
  if (p.scale) obj.scale.setScalar(p.scale);
  return obj;
};

/** A mesh that gets pen contours from the line pass. */
const sketchMesh = (geo: BufferGeometry, mat: ShaderMaterial) => {
  const m = new Mesh(geo, mat);
  m.layers.enable(SKETCH_LAYER);
  return m;
};

export class Kit {
  /** Stands, tripods and small props. */
  sketch: ShaderMaterial;
  /** People: diagonal hatch clusters and a few contour scribbles. */
  figureMat: ShaderMaterial;
  /** Large flat faces such as plinths, desks and the platform: rows of dashes. */
  fine: ShaderMaterial;
  /** Seamless paper and other big soft surfaces: barely any ink. */
  paper: ShaderMaterial;

  constructor(public assets: Assets, public hatch: Texture) {
    this.sketch = createSketchMaterial(hatch, { mix: [0.55, 0.35, 0.0], hatchScale: 0.45 });
    this.figureMat = createSketchMaterial(hatch, { mix: [0.9, 0.0, 0.3], hatchScale: 0.34 });
    this.fine = createSketchMaterial(hatch, { mix: [0.1, 0.4, 0.0], hatchScale: 0.4 });
    this.paper = createSketchMaterial(hatch, { mix: [0.3, 0.25, 0.1], hatchScale: 0.32, inkGain: 0.6 });
  }

  solid(geo: BufferGeometry, p: Place = {}, opts: { material?: ShaderMaterial } = {}) {
    const g = new Group();
    g.add(sketchMesh(geo, opts.material ?? this.sketch));
    return place(g, p);
  }

  /** A person. Pass `lines: false` for a figure drawn without pen contours (e.g. a lit silhouette). */
  figure(name: FigureName, height: number, p: Place, opts: { material?: ShaderMaterial; lines?: boolean } = {}) {
    const geo = this.assets.figure(name);
    if (!normalized.has(geo)) {
      geo.computeBoundingBox();
      const b = geo.boundingBox!;
      geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      geo.computeBoundingBox();
      normalized.add(geo);
    }
    const size = geo.boundingBox!.getSize(new Vector3());
    const g = new Group();
    if (opts.lines === false) {
      const mesh = new Mesh(geo, opts.material ?? this.figureMat);
      mesh.layers.enable(OCCLUDER_LAYER);
      g.add(mesh);
    } else {
      g.add(sketchMesh(geo, opts.material ?? this.figureMat));
    }
    g.scale.setScalar(height / size.y);
    place(g, { ...p, scale: undefined });
    const footprint = Math.max(size.x, size.z) * (height / size.y);
    g.userData.footprint = Math.min(0.75, Math.max(0.32, footprint * 0.55));
    return g;
  }

  imageSource(name: ImageName): ScreenSource {
    const img = this.assets.image(name);
    return { texture: img.texture, aspect: img.aspect, average: img.average };
  }

  /** A frameless projected image, with an optional soft halo spilling into the dark. */
  screen(src: ScreenSource | ImageName, w: number, h: number, p: Place & { rotX?: number }, opts: ScreenOpts = {}) {
    const s = typeof src === 'string' ? this.imageSource(src) : src;
    const g = new Group();
    const mat = createScreenMaterial(s.texture, {
      aspect: w / h,
      textureAspect: s.aspect,
      brightness: opts.brightness ?? 1.4,
      scanlines: opts.scanlines,
      flicker: opts.flicker,
    });
    const panel = new Mesh(new PlaneGeometry(w, h), mat);
    panel.layers.enable(OCCLUDER_LAYER);
    g.add(panel);
    if (opts.halo) {
      const halo = new Mesh(
        new PlaneGeometry(w * 1.9, h * 2.1),
        createGlowMaterial({ color: s.average ?? new Color('#ffffff'), intensity: opts.halo, shape: 0, softness: 0.55 }),
      );
      halo.position.z = -0.05;
      g.add(halo);
    }
    place(g, p);
    if (p.rotX) g.rotation.x = p.rotX;
    return g;
  }

  glow(w: number, h: number, opts: GlowOptions, p: Place & { rotX?: number } = {}) {
    const m = new Mesh(new PlaneGeometry(w, h), createGlowMaterial(opts));
    place(m, p);
    if (p.rotX) m.rotation.x = p.rotX;
    return m;
  }
}
