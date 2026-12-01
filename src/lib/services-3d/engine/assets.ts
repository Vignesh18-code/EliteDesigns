import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  Object3D,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ConceptId } from '../config';
import { withBasePath } from '@/lib/base-path';

export const FIGURES = [
  'shoot_photographer',
  'shoot_kneel',
  'shoot_model',
  'shoot_reflector',
  'shoot_director',
  'shoot_product',
  'shoot_video',
  'studio_editor',
  'studio_designer',
  'studio_pointing',
  'studio_coffee',
  'studio_laptop',
  'studio_arms',
  'tech_center',
  'tech_phone',
  'tech_vr',
  'tech_selfie',
  'tech_tablet',
] as const;

export const IMAGES = [
  'perfume',
  'portrait-bw',
  'sneaker',
  'bts',
  'watch',
  'portrait-man',
  'city',
  'brand',
  'dancer',
  'cafe',
  'serum',
  'arch',
] as const;

export type FigureName = (typeof FIGURES)[number];
export type ImageName = (typeof IMAGES)[number];

export interface AssetList {
  figures: readonly FigureName[];
  images: readonly ImageName[];
}

/** What each service's scene needs, so the first view only downloads its own assets. */
export const SCENE_ASSETS: Record<ConceptId, AssetList> = {
  shoot: {
    figures: FIGURES.filter((f) => f.startsWith('shoot_')),
    images: ['bts', 'perfume', 'portrait-bw', 'portrait-man', 'sneaker', 'watch'],
  },
  studio: {
    figures: FIGURES.filter((f) => f.startsWith('studio_')),
    images: ['brand', 'city', 'dancer', 'portrait-bw'],
  },
  tech: {
    figures: FIGURES.filter((f) => f.startsWith('tech_')),
    images: ['arch', 'cafe', 'serum'],
  },
};

export interface ImageAsset {
  texture: Texture;
  aspect: number;
  average: Color;
  image: HTMLImageElement;
}

/** Where the site serves the 3D assets (public/services-3d). */
const base = withBasePath('/services-3d/');

/** Flattens a glTF scene into one smooth, de-quantized, float geometry. */
const toGeometry = (root: Object3D) => {
  const parts: BufferGeometry[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const src = mesh.geometry.getAttribute('position');
    const pos = new Float32Array(src.count * 3);
    for (let i = 0; i < src.count; i++) {
      pos[i * 3] = src.getX(i);
      pos[i * 3 + 1] = src.getY(i);
      pos[i * 3 + 2] = src.getZ(i);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    const index = mesh.geometry.getIndex();
    if (index) g.setIndex(new BufferAttribute(Uint32Array.from(index.array as ArrayLike<number>), 1));
    g.applyMatrix4(mesh.matrixWorld);
    parts.push(g);
  });
  const merged = parts.length > 1 ? mergeGeometries(parts) : parts[0];
  const welded = mergeVertices(merged, 1e-4);
  welded.computeVertexNormals();
  welded.computeBoundingBox();
  return welded;
};

const averageColor = (img: HTMLImageElement) => {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, 8, 8);
  const d = ctx.getImageData(0, 0, 8, 8).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return new Color().setRGB(r / n / 255, g / n / 255, b / n / 255, SRGBColorSpace);
};

export class Assets {
  figures = new Map<FigureName, BufferGeometry>();
  images = new Map<ImageName, ImageAsset>();
  private jobs = new Map<string, Promise<void>>();
  private gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private textures = new TextureLoader();

  constructor(private anisotropy: number) {}

  /** Loads whatever in `list` isn't loaded yet; overlapping calls share the same requests. */
  async load(list: AssetList) {
    await Promise.all([
      ...list.figures.map((name) =>
        this.once(`figure:${name}`, () =>
          this.gltf.loadAsync(`${base}models/${name}.glb`).then((g) => {
            this.figures.set(name, toGeometry(g.scene));
          }),
        ),
      ),
      ...list.images.map((name) =>
        this.once(`image:${name}`, () =>
          this.textures.loadAsync(`${base}images/${name}.webp`).then((t) => {
            t.colorSpace = SRGBColorSpace;
            t.anisotropy = this.anisotropy;
            const img = t.image as HTMLImageElement;
            this.images.set(name, { texture: t, aspect: img.width / img.height, average: averageColor(img), image: img });
          }),
        ),
      ),
    ]);
  }

  private once(key: string, job: () => Promise<void>) {
    let pending = this.jobs.get(key);
    if (!pending) {
      pending = job();
      this.jobs.set(key, pending);
    }
    return pending;
  }

  figure(name: FigureName) {
    const g = this.figures.get(name);
    if (!g) throw new Error(`Figure ${name} not loaded`);
    return g;
  }

  image(name: ImageName) {
    const i = this.images.get(name);
    if (!i) throw new Error(`Image ${name} not loaded`);
    return i;
  }
}
