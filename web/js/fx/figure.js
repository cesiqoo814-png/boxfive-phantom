import * as THREE from 'three';
import { NOISE } from '../glsl.js';

// Figures made of light: an SVG drawing (layers: .body silhouette, .shade darker fills, .line engraved details,
// .hi bright fills, .spark glints) is rasterised, then sampled into particles with pseudo-depth from a distance field.
// mode 'glow'  → luminous figure (memory),  'shadow' → dark body with lit rim (the Phantom).

async function raster(svg, layer, H) {
  const vb = /viewBox="([\d.\s-]+)"/.exec(svg)[1].split(/\s+/).map(Number);
  const W = Math.round(H * vb[2] / vb[3]);
  const hide = ['body', 'shade', 'line', 'hi', 'spark'].filter((l) => l !== layer).map((l) => `.${l}{display:none}`).join('');
  const s = svg.replace(/<svg([^>]*)>/, `<svg$1 width="${W}" height="${H}"><style>${hide}</style>`);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  await img.decode();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, W, H);
  return { W, H, a: g.getImageData(0, 0, W, H).data, canvas: c };
}

// chamfer distance transform (inside distance, in pixels)
function distField(mask, W, H) {
  const d = new Float32Array(W * H), INF = 1e6;
  for (let i = 0; i < W * H; i++) d[i] = mask[i] ? INF : 0;
  const a = 1, b = 1.414;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; let v = d[i]; if (x > 0) v = Math.min(v, d[i - 1] + a); if (y > 0) { v = Math.min(v, d[i - W] + a); if (x > 0) v = Math.min(v, d[i - W - 1] + b); if (x < W - 1) v = Math.min(v, d[i - W + 1] + b); } d[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; let v = d[i]; if (x < W - 1) v = Math.min(v, d[i + 1] + a); if (y < H - 1) { v = Math.min(v, d[i + W] + a); if (x < W - 1) v = Math.min(v, d[i + W + 1] + b); if (x > 0) v = Math.min(v, d[i + W - 1] + b); } d[i] = v; }
  return d;
}

const cacheF = new Map();
export async function buildFigure(svg, o = {}) {
  const key = svg + JSON.stringify(o);
  if (cacheF.has(key)) return cacheF.get(key);
  const p = (async () => {
    const R = o.res ?? 720;
    const [body, shade, line, hi, spark] = await Promise.all(['body', 'shade', 'line', 'hi', 'spark'].map((l) => raster(svg, l, R)));
    const { W, H } = body;
    const mask = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) mask[i] = body.a[i * 4 + 3] > 100 ? 1 : 0;
    const df = distField(mask, W, H); let dmax = 1; for (let i = 0; i < W * H; i++) dmax = Math.max(dmax, df[i]);
    const heightM = o.height ?? 1.75, s = heightM / H;
    const N = o.count ?? 60000;
    const pos = [], att = [];
    const push = (x, y, kind, bright) => {
      const i = (y | 0) * W + (x | 0); const dd = df[i] / dmax;
      const z = Math.sqrt(Math.max(0, dd)) * (o.depth ?? 0.22) * heightM * 0.5 * (Math.random() * 0.4 + 0.8);
      const gx = (df[i + 1] || 0) - (df[i - 1] || 0), gy = (df[i + W] || 0) - (df[i - W] || 0);
      pos.push((x - W / 2) * s, (H - y) * s, z);
      att.push(kind, bright, Math.random(), Math.atan2(gy, gx));
    };
    // weights per layer
    const layers = [[body, 0, o.wBody ?? 1], [shade, 1, o.wShade ?? 0.6], [line, 2, o.wLine ?? 6], [hi, 3, o.wHi ?? 3], [spark, 4, o.wSpark ?? 4]];
    let tot = 0; const cdf = [];
    for (const [L, k, w] of layers) { let c = 0; for (let i = 0; i < W * H; i++) if (L.a[i * 4 + 3] > 60) c++; cdf.push([L, k, w, c]); tot += c * w; }
    for (const [L, k, w, c] of cdf) {
      if (!c) continue;
      const n = Math.round(N * (c * w) / tot), pr = n / c;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const al = L.a[(y * W + x) * 4 + 3]; if (al < 60) continue;
        let m = pr * (al / 255); while (m > 0) { if (Math.random() < m) push(x + Math.random(), y + Math.random(), k, L.a[(y * W + x) * 4] / 255); m -= 1; }
      }
    }
    return { pos: new Float32Array(pos), att: new Float32Array(att), W, H, s, canvas: body.canvas, heightM };
  })();
  cacheF.set(key, p);
  return p;
}

export function figureMesh(data, o = {}) {
  const G = new THREE.Group();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.pos, 3));
  geo.setAttribute('aA', new THREE.BufferAttribute(data.att, 4));
  const shadow = o.mode === 'shadow';
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uForm: { value: o.form ?? 1 }, uGone: { value: 0 }, uSize: { value: o.size ?? 2.2 }, uPR: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uCol: { value: new THREE.Color(o.color ?? 0xffe2b5) }, uLineCol: { value: new THREE.Color(o.lineColor ?? 0xffd59a) }, uHiCol: { value: new THREE.Color(o.hiColor ?? 0xffffff) },
      uI: { value: o.intensity ?? 1 }, uL: { value: new THREE.Vector3(...(o.light || [-0.5, 0.6, 0.6])).normalize() },
      uBodyK: { value: shadow ? 0.05 : (o.bodyK ?? 1.1) }, uRimK: { value: o.rimK ?? (shadow ? 1.6 : 0.9) }, uSway: { value: o.sway ?? 0.012 }, uHMax: { value: data.heightM },
      uWind: { value: o.wind ?? 0 }, uScatter: { value: new THREE.Vector3(...(o.scatter || [0, 2.5, 0])) },
    },
    vertexShader: /* glsl */`
      attribute vec4 aA; uniform float uTime, uForm, uGone, uSize, uPR, uSway, uHMax, uWind; uniform vec3 uScatter, uL; uniform float uBodyK, uRimK;
      varying float vB; varying float vK; varying float vSp;
      ${NOISE}
      void main(){
        float kind = aA.x, br = aA.y, seed = aA.z, gang = aA.w;
        vec3 p = position;
        float hy = p.y/uHMax;
        // garment sway: lower parts move more
        p.x += sin(uTime*.7 + p.y*2.)*uSway*(1.-hy)*(1.-hy) + uWind*(1.-hy)*(1.-hy)*sin(uTime*1.3+p.y*4.+seed)*.05;
        // breathing shimmer
        p += (vec3(vnoise(p*9.+uTime*.3), vnoise(p*9.+5.+uTime*.3), vnoise(p*9.+9.))-.5)*.006;
        // assemble from / dissolve into dust
        float delay = seed*.35 + (1.-hy)*.25;
        float f = clamp((uForm*1.6 - delay), 0., 1.); f = f*f*(3.-2.*f);
        vec3 cloud = p + (vec3(hash11(seed*91.), hash11(seed*53.), hash11(seed*17.))-.5)*vec3(2.4,2.,1.6) + uScatter*(hash11(seed*7.)-.2);
        p = mix(cloud, p, f);
        float g = clamp(uGone*1.7 - (1.-hy)*.4 - seed*.3, 0., 1.);
        p += vec3(sin(seed*40.+uTime)*.6, 1.4, cos(seed*30.)*.4)*g*g*2.5 + (vec3(vnoise(p*2.+uTime), vnoise(p*2.+3.+uTime), 0.)-.5)*g*2.;
        // shading from the distance-field normal
        vec3 N = normalize(vec3(-cos(gang)*(1.-br*.0), sin(gang), .9));
        float lam = max(dot(N, uL), 0.);
        float b = kind < .5 ? uBodyK*(.35+.65*lam) : kind < 1.5 ? uBodyK*.45*(.4+.6*lam) : kind < 2.5 ? 1. : kind < 3.5 ? 1.25 : 2.4;
        float edge = kind < .5 ? smoothstep(.12,.0, length(position.z)/(uHMax*.11)) : 0.;
        b += edge*uRimK;
        b *= (.65 + .7*hash11(seed*13.)) * (1.-g) * mix(.15, 1., f);
        b *= .8 + .2*sin(uTime*2. + seed*30.);
        vB = b; vK = kind; vSp = kind > 3.5 ? .6+.4*sin(uTime*5.+seed*60.) : 1.;
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        float sz = kind > 3.5 ? 2.3 : kind > 1.5 ? .95 : 1.;
        gl_PointSize = uSize*uPR*sz*(1.+ (1.-f)*1.5) * clamp(2.4/-mv.z, .3, 1.1);
      }`,
    fragmentShader: /* glsl */`uniform vec3 uCol, uLineCol, uHiCol; uniform float uI; varying float vB, vK, vSp;
      void main(){ vec2 c = gl_PointCoord-.5; float d = length(c); float a = smoothstep(.5, .0, d);
        if (vK > 3.5) a = smoothstep(.5,.0,d)*(.5+.5*smoothstep(.12,.0,min(abs(c.x),abs(c.y))));
        vec3 col = vK > 2.5 ? uHiCol : vK > 1.5 ? uLineCol : uCol;
        gl_FragColor = vec4(col*vB*a*uI*vSp, 1.); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 8;
  G.add(pts);
  // dark silhouette behind the particles: occludes the background for 'shadow' figures
  let sil = null;
  if (o.silhouette !== false) {
    const tex = new THREE.CanvasTexture(data.canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const w = data.W * data.s, h = data.H * data.s;
    const sm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { map: { value: tex }, uA: { value: o.silA ?? (shadow ? 0.92 : 0.35) }, uCol: { value: new THREE.Color(o.silColor ?? 0x020101) }, uForm: { value: 1 }, uGone: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D map; uniform float uA, uForm, uGone; uniform vec3 uCol; varying vec2 vUv;
        void main(){ float a = texture2D(map, vUv).a; gl_FragColor = vec4(uCol, a*uA*smoothstep(.5,1.,uForm)*(1.-smoothstep(0.,.5,uGone))); }`,
    });
    sil = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm); sil.position.set(0, h / 2, -0.01); sil.renderOrder = 7;
    G.add(sil);
  }
  G.userData.update = (t) => { mat.uniforms.uTime.value = t; };
  G.userData.mat = mat;
  G.userData.set = (k, v) => { if (mat.uniforms[k]) mat.uniforms[k].value = v; if (sil && sil.material.uniforms[k]) sil.material.uniforms[k].value = v; };
  G.userData.sil = sil;
  return G;
}

// helper: async figure that appears when ready
export function figure(svg, o = {}) {
  const holder = new THREE.Group();
  holder.userData.ready = false;
  buildFigure(svg, o).then((d) => {
    const f = figureMesh(d, o); holder.add(f); holder.userData.fig = f; holder.userData.ready = true;
    holder.userData.update = (t) => f.userData.update(t);
    if (holder.userData.pending) for (const [k, v] of holder.userData.pending) f.userData.set(k, v);
  });
  holder.userData.set = (k, v) => { if (holder.userData.fig) holder.userData.fig.userData.set(k, v); else (holder.userData.pending ||= new Map()).set(k, v); };
  return holder;
}
