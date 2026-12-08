/**
 * Brick-slip wall renderer shared by the hero and the Shade Lab.
 *
 * Every brick is 230 x 60 mm, laid in running, stack or mixed bond. Faces are
 * sampled from the real catalogue swatches packed in one atlas (2 cols x 8 rows,
 * order = shades.json atlasIndex). Relief comes from the swatch luminance: pits
 * are darker in the photographs, so they read as low ground and a low, warm
 * raking light picks them out.
 */
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl';

const vertex = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform vec2 uLight;
uniform float uLightZ;
uniform float uMix;
uniform float uMode;
uniform float uS0;
uniform float uS1;
uniform float uS2;
uniform float uCount;
uniform vec3 uMortar;
uniform float uJoint;
uniform float uBond;
uniform float uRows;
uniform float uRelief;
uniform float uSeed;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + uSeed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Brick-local 0..1 → atlas uv, through a random window of the swatch.
vec2 atlasUv(float idx, vec2 l, vec2 h) {
  float col = mod(idx, 2.0);
  float row = floor(idx / 2.0);
  vec2 win = vec2(0.7, 0.74);
  vec2 off = h * (1.0 - win);
  if (h.x > 0.5) l.x = 1.0 - l.x;
  if (h.y > 0.62) l.y = 1.0 - l.y;
  vec2 c = clamp(off + l * win, 0.012, 0.988);
  return vec2((col + c.x) * 0.5, (row + 1.0 - c.y) * 0.125);
}

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
  vec2 frag = vUv * uRes;
  float rowH = 60.0 + uJoint;
  float colW = 230.0 + uJoint;
  float pxPerMm = uRes.y / (uRows * rowH);
  vec2 p = frag / pxPerMm;

  float row = floor(p.y / rowH);
  float off = uBond < 0.5 ? mod(row, 2.0) * 0.5 * colW
            : (uBond < 1.5 ? 0.0 : floor(hash(vec2(row, 7.0)) * 4.0) * 0.25 * colW);
  float col = floor((p.x + off) / colW);
  vec2 b = vec2(mod(p.x + off, colW), mod(p.y, rowH)) - vec2(uJoint * 0.5);
  vec2 id = vec2(col, row);
  float h1 = hash(id), h2 = hash(id + 13.1), h3 = hash(id + 29.7), h4 = hash(id + 3.3);

  float idx;
  if (uMode < 0.5) {
    float plain = floor(h1 * 11.0);
    float rusty = 11.0 + floor(h2 * 5.0);
    // The change travels across the wall rather than flipping all at once.
    float t = uMix * 1.7 - (vUv.x * 0.4 + (1.0 - vUv.y) * 0.3);
    idx = h3 < t ? rusty : plain;
  } else {
    float k = floor(h1 * uCount);
    idx = k < 0.5 ? uS0 : (k < 1.5 ? uS1 : uS2);
  }

  float inBrick = step(0.0, b.x) * step(b.x, 230.0) * step(0.0, b.y) * step(b.y, 60.0);
  vec2 l = clamp(b / vec2(230.0, 60.0), 0.0, 1.0);
  vec2 hv = vec2(h2, h4);
  vec3 albedo = texture2D(uAtlas, atlasUv(idx, l, hv)).rgb;
  albedo *= 0.93 + 0.14 * h3;

  // Relief from luminance, sampled ~0.7 mm apart in brick space.
  float hc = luma(albedo);
  float hx = luma(texture2D(uAtlas, atlasUv(idx, l + vec2(0.7 / 230.0, 0.0), hv)).rgb);
  float hy = luma(texture2D(uAtlas, atlasUv(idx, l + vec2(0.0, 0.7 / 60.0), hv)).rgb);
  vec3 n = normalize(vec3((hc - hx) * uRelief, (hc - hy) * uRelief, 1.0));

  // Soft bevel at the edges of each slip.
  float ex = min(b.x, 230.0 - b.x), ey = min(b.y, 60.0 - b.y);
  float ed = min(ex, ey);
  float bevel = 1.0 - smoothstep(0.0, 1.4, ed);
  vec2 dir = ex < ey ? vec2(b.x < 115.0 ? -1.0 : 1.0, 0.0) : vec2(0.0, b.y < 30.0 ? -1.0 : 1.0);
  n = normalize(n + vec3(dir * bevel * 0.9, 0.0));

  // Mortar: recessed, gritty, darker toward the brick edges.
  float grit = hash(floor(p * 1.7)) * 0.16;
  float depth = clamp(-ed / max(uJoint * 0.5, 0.5), 0.0, 1.0);
  vec3 mortar = uMortar * (0.82 + grit) * (0.55 + 0.45 * depth);

  vec3 surface = mix(mortar, albedo, inBrick);
  vec3 nn = inBrick > 0.5 ? n : vec3(0.0, 0.0, 1.0);

  vec3 L = normalize(vec3(uLight - frag, uLightZ));
  float diff = max(dot(nn, L), 0.0);
  float d = length(uLight - frag) / length(uRes);
  float fall = 1.0 / (1.0 + d * d * 5.0);
  vec3 warm = vec3(1.0, 0.87, 0.7);
  vec3 col3 = surface * (0.3 + 1.02 * diff * fall * warm);
  col3 = col3 / (1.0 + max(col3 - 0.85, 0.0) * 0.8);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  col3 += pow(max(dot(nn, H), 0.0), 28.0) * 0.06 * fall * inBrick;
  gl_FragColor = vec4(col3, 1.0);
}
`;

export type Bond = 'running' | 'stack' | 'mixed';
export interface WallOptions {
  mode: 'hero' | 'lab';
  rows: number;
  atlas: string;
  maxDpr?: number;
}

export class BrickWall {
  readonly canvas: HTMLCanvasElement;
  private renderer: Renderer;
  private program: Program;
  private mesh: Mesh;
  private texture: Texture;
  private raf = 0;
  private visible = false;
  private running = false;
  private disposed = false;
  private target = { x: 0.32, y: 0.38 };
  private light = { x: 0.32, y: 0.38 };
  private lastPointer = 0;
  private t0 = performance.now();
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  ready: Promise<void>;

  constructor(canvas: HTMLCanvasElement, opts: WallOptions) {
    this.canvas = canvas;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr ?? (coarse ? 1.5 : 2));
    this.renderer = new Renderer({ canvas, dpr, alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    const gl = this.renderer.gl;
    this.texture = new Texture(gl, { flipY: false, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR });
    this.program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uAtlas: { value: this.texture },
        uRes: { value: [1, 1] },
        uLight: { value: [0, 0] },
        uLightZ: { value: 200 },
        uMix: { value: 0 },
        uMode: { value: opts.mode === 'hero' ? 0 : 1 },
        uS0: { value: 0 },
        uS1: { value: 0 },
        uS2: { value: 0 },
        uCount: { value: 1 },
        uMortar: { value: [0.78, 0.75, 0.7] },
        uJoint: { value: 10 },
        uBond: { value: 0 },
        uRows: { value: opts.rows },
        uRelief: { value: 9 },
        uSeed: { value: 0.17 },
      },
    });
    this.mesh = new Mesh(gl, { geometry: new Triangle(gl), program: this.program });

    this.ready = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { this.texture.image = img; this.draw(); resolve(); };
      img.onerror = reject;
      img.src = opts.atlas;
    });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas.parentElement!);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.sync(); }, { rootMargin: '100px' });
    this.io.observe(canvas);
    document.addEventListener('visibilitychange', this.sync);
    this.resize();
  }

  /** Point the raking light at a spot, 0..1 from the canvas top-left. */
  pointAt(x: number, y: number) {
    this.target = { x, y };
    this.lastPointer = performance.now();
  }

  set(name: 'uMix' | 'uCount' | 'uJoint' | 'uBond' | 'uRows' | 'uS0' | 'uS1' | 'uS2' | 'uRelief' | 'uSeed', v: number) {
    this.program.uniforms[name].value = v;
    if (!this.running) this.draw();
  }

  setMortar(rgb: [number, number, number]) {
    this.program.uniforms.uMortar.value = rgb;
    if (!this.running) this.draw();
  }

  private resize = () => {
    // OGL pins an inline pixel size on the canvas, so measure its container.
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    const gl = this.renderer.gl;
    this.program.uniforms.uRes.value = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    this.program.uniforms.uLightZ.value = Math.min(gl.drawingBufferWidth, gl.drawingBufferHeight) * 0.32;
    this.draw();
  };

  private sync = () => {
    const shouldRun = this.visible && !document.hidden && !this.disposed;
    if (shouldRun && !this.running) { this.running = true; this.loop(); }
    if (!shouldRun && this.running) { this.running = false; cancelAnimationFrame(this.raf); }
  };

  private loop = () => {
    if (!this.running) return;
    const now = performance.now();
    // Drift slowly when nobody is steering the light (touch, idle).
    if (now - this.lastPointer > 2500) {
      const t = (now - this.t0) / 1000;
      this.target = { x: 0.5 + Math.sin(t * 0.21) * 0.34, y: 0.42 + Math.sin(t * 0.13 + 1.3) * 0.22 };
    }
    this.light.x += (this.target.x - this.light.x) * 0.06;
    this.light.y += (this.target.y - this.light.y) * 0.06;
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  private draw() {
    if (!this.texture.image || this.disposed) return;
    const [w, h] = this.program.uniforms.uRes.value as number[];
    this.program.uniforms.uLight.value = [this.light.x * w, (1 - this.light.y) * h];
    this.renderer.render({ scene: this.mesh });
  }

  destroy() {
    this.disposed = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    document.removeEventListener('visibilitychange', this.sync);
    this.renderer.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Atlas size for this device: 1024 on phones and low-memory devices. */
export function atlasFor() {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return matchMedia('(max-width: 800px)').matches || mem <= 4 ? '/assets/bricks/atlas-1024.webp' : '/assets/bricks/atlas-2048.webp';
}
