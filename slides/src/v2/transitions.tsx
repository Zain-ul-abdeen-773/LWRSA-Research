import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Img, continueRender, delayRender, staticFile } from "remotion";
import { INOUT, K, OUT, SOFT, clamp01, mix, rand } from "./theme";

export type TType = "burn" | "shatter" | "ink" | "zoom" | "blinds" | "glass" | "mosaic" | "iris" | "flare";

/** Transition lengths in frames at 60 fps (slow on purpose). */
export const TDUR: Record<TType, number> = {
  burn: 150, shatter: 120, ink: 110, zoom: 80, blinds: 96, glass: 100, mosaic: 100, iris: 90, flare: 90,
};

/** Frame (from clip start) at which the new slide's own animation begins. */
export const contentStart = (t: TType) => Math.round(TDUR[t] * (t === "burn" ? 0.42 : 0.5));

const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------------------------------------------------------- new-slide layer */

/** Wraps the incoming slide and applies the matching entrance treatment. */
export const NewLayer: React.FC<{ type: TType; q: number; children: React.ReactNode }> = ({ type, q, children }) => {
  let transform: string | undefined;
  let filter: string | undefined;
  if (q < 1) {
    if (type === "zoom") {
      const v = SOFT(clamp01((q - 0.28) / 0.72));
      transform = `scale(${mix(0.84, 1, v)})`;
      filter = v < 1 ? `blur(${(1 - v) * 18}px)` : undefined;
    } else if (type === "flare") {
      const v = SOFT(clamp01((q - 0.42) / 0.58));
      filter = `brightness(${1 + (1 - v) * 0.55}) blur(${(1 - v) * 9}px)`;
    } else if (type === "blinds" || type === "mosaic" || type === "glass") {
      const v = OUT(clamp01(q));
      transform = `scale(${mix(1.05, 1, v)})`;
    } else if (type === "shatter") {
      const v = OUT(clamp01((q - 0.15) / 0.85));
      transform = `scale(${mix(0.94, 1, v)})`;
    }
  }
  return <AbsoluteFill style={{ transform, filter }}>{children}</AbsoluteFill>;
};

/* -------------------------------------------------------------- overlays */

export const Overlay: React.FC<{ type: TType; q: number; prev: string; burnMap?: string; seed?: number; origin?: [number, number] }> = ({
  type, q, prev, burnMap = "burn_center", seed = 1, origin = [1460, 320],
}) => {
  if (q >= 1) return null;
  switch (type) {
    case "burn": return <Burn q={INOUT(q)} prev={prev} map={staticFile(`v2/${burnMap}.png`)} />;
    case "shatter": return <Shatter q={q} prev={prev} seed={seed} origin={origin} />;
    case "ink": return <Ink q={q} prev={prev} seed={seed} />;
    case "zoom": return <Zoom q={q} prev={prev} />;
    case "blinds": return <Blinds q={q} prev={prev} />;
    case "glass": return <GlassSweep q={q} prev={prev} />;
    case "mosaic": return <Mosaic q={q} prev={prev} seed={seed} />;
    case "iris": return <Iris q={q} prev={prev} origin={origin} />;
    case "flare": return <Flare q={q} prev={prev} />;
  }
};

/* ------------------------------------------------------------------ burn */

type BurnAssets = { img: HTMLImageElement; map: Uint8ClampedArray; buckets: number[][] };
const cache = new Map<string, Promise<BurnAssets>>();
const MW = 960, MH = 540;

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

const loadBurn = (prev: string, map: string) => {
  const key = prev + "|" + map;
  if (!cache.has(key)) {
    cache.set(
      key,
      Promise.all([loadImg(prev), loadImg(map)]).then(([img, m]) => {
        const c = document.createElement("canvas");
        c.width = MW; c.height = MH;
        const x = c.getContext("2d")!;
        x.drawImage(m, 0, 0, MW, MH);
        const d = x.getImageData(0, 0, MW, MH).data;
        const mapv = new Uint8ClampedArray(MW * MH);
        const buckets: number[][] = Array.from({ length: 256 }, () => []);
        for (let i = 0; i < MW * MH; i++) {
          mapv[i] = d[i * 4];
        }
        // a few sample pixels per map value, for ember spawn points
        for (let k = 0; k < 120000; k++) {
          const i = Math.floor(rand(k * 1.37 + 5) * MW * MH);
          const b = buckets[mapv[i]];
          if (b.length < 40) b.push(i);
        }
        return { img, map: mapv, buckets };
      }),
    );
  }
  return cache.get(key)!;
};

const Burn: React.FC<{ q: number; prev: string; map: string }> = ({ q, prev, map }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [assets, setAssets] = useState<BurnAssets | null>(null);
  const [handle] = useState(() => delayRender("burn assets"));
  useEffect(() => {
    loadBurn(prev, map).then((a) => {
      setAssets(a);
      continueRender(handle);
    });
  }, [prev, map, handle]);

  useLayoutEffect(() => {
    if (!assets || !ref.current) return;
    const cv = ref.current;
    const ctx = cv.getContext("2d")!;
    const t = mix(-0.1, 1.1, q);
    const mk = (fn: (n: number, o: Uint8ClampedArray, j: number) => void) => {
      const c = document.createElement("canvas");
      c.width = MW; c.height = MH;
      const x = c.getContext("2d")!;
      const id = x.createImageData(MW, MH);
      const o = id.data;
      for (let i = 0; i < MW * MH; i++) fn(assets.map[i] / 255, o, i * 4);
      x.putImageData(id, 0, 0);
      return c;
    };
    const mask = mk((n, o, j) => {
      const keep = sstep(t - 0.006, t + 0.006, n);
      o[j] = 0; o[j + 1] = 0; o[j + 2] = 0; o[j + 3] = keep * 255;
    });
    const char = mk((n, o, j) => {
      const keep = sstep(t - 0.006, t + 0.006, n);
      const c = keep * (1 - sstep(t, t + 0.07, n));
      o[j] = 46; o[j + 1] = 20; o[j + 2] = 6; o[j + 3] = Math.pow(c, 1.4) * 235;
    });
    const glow = mk((n, o, j) => {
      const burned = 1 - sstep(t - 0.006, t + 0.006, n);
      const g = burned * sstep(t - 0.05, t, n);
      const hot = sstep(0.55, 1, g);
      o[j] = 255; o[j + 1] = mix(70, 236, hot); o[j + 2] = mix(10, 150, hot); o[j + 3] = g * 255;
    });

    // remaining paper, with a lifted shadow on the slide underneath
    const buf = document.createElement("canvas");
    buf.width = 1920; buf.height = 1080;
    const b = buf.getContext("2d")!;
    b.drawImage(assets.img, 0, 0, 1920, 1080);
    b.globalCompositeOperation = "destination-in";
    b.drawImage(mask, 0, 0, 1920, 1080);
    b.globalCompositeOperation = "source-atop";
    b.drawImage(char, 0, 0, 1920, 1080);

    ctx.clearRect(0, 0, 1920, 1080);
    ctx.save();
    ctx.shadowColor = "rgba(70,35,10,0.30)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(buf, 0, 0);
    ctx.restore();
    ctx.filter = "blur(16px)";
    ctx.globalAlpha = 0.85;
    ctx.drawImage(glow, 0, 0, 1920, 1080);
    ctx.filter = "blur(1.5px)";
    ctx.globalAlpha = 1;
    ctx.drawImage(glow, 0, 0, 1920, 1080);
    ctx.filter = "none";

    // embers rising off the burning edge
    for (let i = 0; i < 340; i++) {
      const birth = rand(i * 3.17 + 1) * 1.1 - 0.05;
      const a = (t - birth) / 0.16;
      if (a <= 0 || a >= 1) continue;
      const bucket = assets.buckets[Math.max(0, Math.min(255, Math.round(birth * 255)))];
      if (!bucket.length) continue;
      const pix = bucket[i % bucket.length];
      const x0 = (pix % MW) * 2, y0 = Math.floor(pix / MW) * 2;
      const x = x0 + Math.sin(a * 7 + i) * 16 + (rand(i * 7) - 0.5) * 30 * a;
      const y = y0 - a * (90 + rand(i * 5) * 160);
      const r = (2 + rand(i * 9) * 4) * (1 - a * 0.7);
      const al = Math.sin(Math.PI * a) * (0.6 + 0.4 * Math.sin(i + a * 20));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, `rgba(255,245,200,${al})`);
      g.addColorStop(0.35, `rgba(255,150,40,${al * 0.9})`);
      g.addColorStop(1, "rgba(255,70,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [assets, q]);

  return <canvas ref={ref} width={1920} height={1080} style={{ position: "absolute", inset: 0, width: 1920, height: 1080 }} />;
};

/* --------------------------------------------------------------- shatter */

const pieces = (() => {
  const cols = 11, rows = 7;
  const V: [number, number][][] = [];
  for (let r = 0; r <= rows; r++) {
    V.push([]);
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols, edgeY = r === 0 || r === rows;
      const jx = edgeX ? 0 : (rand(r * 31 + c * 7) - 0.5) * 120;
      const jy = edgeY ? 0 : (rand(r * 17 + c * 13) - 0.5) * 110;
      V[r].push([(c / cols) * 1920 + jx, (r / rows) * 1080 + jy]);
    }
  }
  const T: [number, number][][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = V[r][c], b = V[r][c + 1], d = V[r + 1][c], e = V[r + 1][c + 1];
      if (rand(r * 5 + c * 3) > 0.5) { T.push([a, b, e]); T.push([a, e, d]); }
      else { T.push([a, b, d]); T.push([b, e, d]); }
    }
  return T;
})();

const imgCache = new Map<string, Promise<HTMLImageElement>>();
const loadCached = (src: string) => {
  if (!imgCache.has(src)) imgCache.set(src, loadImg(src));
  return imgCache.get(src)!;
};

/** Shards are painted on one canvas: 154 separate 3D DOM layers overflow headless
 *  Chromium's tile memory and corrupt captured frames. 3D tumble is approximated by
 *  perspective scale + foreshortening (cos of the X/Y rotations) + Z rotation. */
const Shatter: React.FC<{ q: number; prev: string; seed: number; origin: [number, number] }> = ({ q, prev, seed, origin }) => {
  const [ox, oy] = origin;
  const crack = sstep(0.0, 0.16, q);
  const maxD = 2000;
  const shake = q < 0.18 ? Math.sin(q * 300) * 6 * (1 - q / 0.18) : 0;
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [handle] = useState(() => delayRender("shatter image"));
  useEffect(() => {
    loadCached(prev).then((im) => {
      setImg(im);
      continueRender(handle);
    });
  }, [prev, handle]);
  useLayoutEffect(() => {
    if (!img || !ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    ctx.clearRect(0, 0, 1920, 1080);
    const P = 1700;
    pieces.forEach((tri, i) => {
      const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
      const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      const dx = cx - ox, dy = cy - oy;
      const dist = Math.hypot(dx, dy);
      const delay = 0.16 + (dist / maxD) * 0.34;
      const u = clamp01((q - delay) / 0.5);
      const op = 1 - sstep(0.55, 1, u);
      if (op <= 0.003) return;
      const e = u * u;
      const dir = Math.atan2(dy, dx);
      const push = (1 - dist / maxD) * 420 + 80;
      const tx = Math.cos(dir) * push * OUT(u);
      const ty = Math.sin(dir) * push * OUT(u) + e * 1100;
      const tz = (rand(i * 3 + seed) * 500 + 150) * OUT(u);
      const rx = ((rand(i * 7 + seed) - 0.5) * 260 * u * Math.PI) / 180;
      const ry = ((rand(i * 11 + seed) - 0.5) * 260 * u * Math.PI) / 180;
      const rz = ((rand(i * 13 + seed) - 0.5) * 120 * u * Math.PI) / 180;
      const sc = P / (P - tz);
      const px = 960 + (cx + tx + shake - 960) * sc;
      const py = 540 + (cy + ty + shake * 0.6 - 540) * sc;
      const fx = Math.cos(ry), fy = Math.cos(rx);
      ctx.save();
      ctx.globalAlpha = op;
      ctx.translate(px, py);
      ctx.rotate(rz);
      ctx.scale(sc * (Math.abs(fx) < 0.04 ? 0.04 * Math.sign(fx || 1) : fx), sc * (Math.abs(fy) < 0.04 ? 0.04 * Math.sign(fy || 1) : fy));
      ctx.translate(-cx, -cy);
      ctx.beginPath();
      ctx.moveTo(tri[0][0], tri[0][1]);
      ctx.lineTo(tri[1][0], tri[1][1]);
      ctx.lineTo(tri[2][0], tri[2][1]);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.drawImage(img, 0, 0, 1920, 1080);
      // glint as the shard turns toward the light, darker on its back face
      const lit = 0.22 * Math.sin(u * Math.PI) * Math.abs(Math.sin(rx + ry));
      if (lit > 0.005) { ctx.fillStyle = `rgba(255,248,235,${lit})`; ctx.fill(); }
      if (fx * fy < 0) { ctx.fillStyle = "rgba(60,35,10,0.18)"; ctx.fill(); }
      ctx.restore();
      if (u > 0) { ctx.lineWidth = 1.5 / sc; ctx.strokeStyle = `rgba(255,255,255,${0.7 * op})`; ctx.stroke(); }
      ctx.restore();
    });
  }, [img, q, ox, oy, seed, shake]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={1920} height={1080} style={{ position: "absolute", inset: 0 }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {pieces.map((tri, i) => {
          const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
          const d = Math.hypot(cx - ox, cy - oy) / maxD;
          const vis = sstep(d * 0.8, d * 0.8 + 0.25, crack) * (1 - sstep(0.18, 0.3, q));
          if (vis <= 0) return null;
          return <polygon key={i} points={tri.map((v) => v.join(",")).join(" ")} fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth={2.2} opacity={vis} />;
        })}
      </svg>
      <AbsoluteFill style={{ background: `radial-gradient(600px 600px at ${ox}px ${oy}px, rgba(255,245,220,0.9), transparent 70%)`, opacity: Math.sin(Math.PI * clamp01((q - 0.08) / 0.22)) }} />
    </AbsoluteFill>
  );
};

/* -------------------------------------------------------------------- ink */

const Ink: React.FC<{ q: number; prev: string; seed: number }> = ({ q, prev, seed }) => {
  const a = clamp01(q / 0.5);
  const b = clamp01((q - 0.52) / 0.48);
  const A: [number, number, number][] = [[300, 860, 0], [1500, 260, 0.1], [980, 600, 0.18]];
  const B: [number, number, number][] = [[1650, 850, 0], [400, 250, 0.08], [960, 540, 0.16]];
  const id = `ink${seed}`;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <filter id={`${id}-f`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves={3} seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale={170} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={K.emberHot} />
          <stop offset="0.55" stopColor={K.ember} />
          <stop offset="1" stopColor={K.emberGold} />
        </linearGradient>
        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080}>
          <g filter={`url(#${id}-f)`}>
            {A.map(([x, y, d], i) => (
              <circle key={i} cx={x} cy={y} r={Math.max(0, INOUT(clamp01((a - d) / (1 - d)))) * 1500} fill="#fff" />
            ))}
          </g>
          <g filter={`url(#${id}-f)`}>
            {B.map(([x, y, d], i) => (
              <circle key={i} cx={x} cy={y} r={Math.max(0, INOUT(clamp01((b - d) / (1 - d)))) * 1600} fill="#000" />
            ))}
          </g>
        </mask>
      </defs>
      {q < 0.5 ? <image href={prev} x={0} y={0} width={1920} height={1080} /> : null}
      <rect x={0} y={0} width={1920} height={1080} fill={`url(#${id}-g)`} mask={`url(#${id}-m)`} />
    </svg>
  );
};

/* ------------------------------------------------------------------- zoom */

const Zoom: React.FC<{ q: number; prev: string }> = ({ q, prev }) => {
  const u = INOUT(clamp01(q / 0.7));
  const op = 1 - sstep(0.3, 0.7, q);
  const rays = Math.sin(Math.PI * clamp01((q - 0.1) / 0.7));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: op, transform: `scale(${mix(1, 2.6, u)})`, filter: `blur(${u * 26}px)` }}>
        <Img src={prev} style={{ width: 1920, height: 1080 }} />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          opacity: rays * 0.55,
          background: "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.0) 0deg 3deg, rgba(255,236,210,0.9) 3.4deg 3.8deg, rgba(255,255,255,0) 4.2deg 7deg)",
          WebkitMaskImage: "radial-gradient(circle at 50% 50%, transparent 18%, black 60%)",
          maskImage: "radial-gradient(circle at 50% 50%, transparent 18%, black 60%)",
          transform: `scale(${1 + q * 0.6})`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- blinds */

const Blinds: React.FC<{ q: number; prev: string }> = ({ q, prev }) => {
  const n = 16, w = 1920 / n;
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      {Array.from({ length: n }, (_, i) => {
        const u = INOUT(clamp01((q - i * 0.032) / 0.5));
        if (u >= 1) return null;
        return (
          <div key={i} style={{ position: "absolute", left: i * w, top: 0, width: w + 1, height: 1080, transformOrigin: "0% 50%", transform: `rotateY(${-u * 92}deg)`, backgroundImage: `url(${prev})`, backgroundSize: "1920px 1080px", backgroundPosition: `${-i * w}px 0`, filter: `brightness(${1 - u * 0.45})`, boxShadow: u > 0 ? `${20 * u}px 0 40px rgba(60,35,10,${0.25 * u})` : undefined }} />
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ glass sweep */

const GlassSweep: React.FC<{ q: number; prev: string }> = ({ q, prev }) => {
  const u = INOUT(q);
  const X = mix(1920 + 420, -420, u);
  const ang = 9;
  const tan = Math.tan((ang * Math.PI) / 180);
  const xt = X + tan * 540, xb = X - tan * 540;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `polygon(0px 0, ${xt}px 0, ${xb}px 1080px, 0px 1080px)` }}>
        <Img src={prev} style={{ width: 1920, height: 1080 }} />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute", left: X - 260, top: -160, width: 520, height: 1400,
          transform: `rotate(${ang}deg)`,
          backdropFilter: "blur(30px) saturate(190%) brightness(1.08)",
          WebkitBackdropFilter: "blur(30px) saturate(190%) brightness(1.08)",
          background: "linear-gradient(90deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 18%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.22) 82%, rgba(255,255,255,0.7) 100%)",
          borderLeft: "2px solid rgba(255,255,255,0.95)",
          borderRight: "2px solid rgba(255,255,255,0.95)",
          boxShadow: "0 0 80px rgba(255,200,150,0.35), inset 0 0 60px rgba(255,255,255,0.4)",
          borderRadius: 40,
        }}
      />
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- mosaic */

const Mosaic: React.FC<{ q: number; prev: string; seed: number }> = ({ q, prev, seed }) => {
  const cols = 24, rows = 14, tw = 1920 / cols, th = 1080 / rows;
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const d = (c / cols) * 0.45 + (1 - r / rows) * 0.12 + rand(r * 41 + c * 7 + seed) * 0.18;
      const u = OUT(clamp01((q - d) / 0.28));
      if (u >= 1) continue;
      out.push(
        <div key={`${r}-${c}`} style={{ position: "absolute", left: c * tw, top: r * th, width: tw + 0.6, height: th + 0.6, backgroundImage: `url(${prev})`, backgroundSize: "1920px 1080px", backgroundPosition: `${-c * tw}px ${-r * th}px`, transform: `perspective(600px) rotateX(${u * 80}deg) rotateZ(${u * 25}deg) scale(${1 - u})`, opacity: 1 - u * 0.6, borderRadius: u * 14 }} />,
      );
    }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

/* ------------------------------------------------------------------- iris */

const Iris: React.FC<{ q: number; prev: string; origin: [number, number] }> = ({ q, prev, origin }) => {
  const u = INOUT(q);
  const r = u * 2300;
  const [x, y] = origin;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <mask id="irism" maskUnits="userSpaceOnUse" x={0} y={0} width={1920} height={1080}>
          <rect x={0} y={0} width={1920} height={1080} fill="#fff" />
          <circle cx={x} cy={y} r={r} fill="#000" />
        </mask>
        <filter id="irisg" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      <image href={prev} x={0} y={0} width={1920} height={1080} mask="url(#irism)" />
      <circle cx={x} cy={y} r={r} fill="none" stroke={K.emberGold} strokeWidth={26} opacity={0.65 * (1 - q)} filter="url(#irisg)" />
      <circle cx={x} cy={y} r={r} fill="none" stroke={K.ember} strokeWidth={5} opacity={1 - q * 0.8} />
    </svg>
  );
};

/* ------------------------------------------------------------------ flare */

const Flare: React.FC<{ q: number; prev: string }> = ({ q, prev }) => {
  const u = clamp01(q / 0.55);
  const op = 1 - sstep(0.4, 0.58, q);
  const bloom = Math.sin(Math.PI * clamp01((q - 0.1) / 0.8));
  const lx = mix(-30, 130, INOUT(q));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: op, filter: `brightness(${1 + u * 0.7}) blur(${u * 10}px)` }}>
        <Img src={prev} style={{ width: 1920, height: 1080 }} />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          opacity: bloom,
          mixBlendMode: "screen",
          background: [
            `radial-gradient(900px 700px at ${lx}% 40%, rgba(255,170,80,0.85), transparent 70%)`,
            `radial-gradient(700px 500px at ${lx - 25}% 75%, rgba(255,90,40,0.55), transparent 70%)`,
            `radial-gradient(1200px 900px at ${lx + 20}% 10%, rgba(255,240,200,0.9), transparent 70%)`,
          ].join(","),
        }}
      />
      <AbsoluteFill style={{ background: "#FFFDF8", opacity: Math.pow(bloom, 2.2) * 0.85 }} />
    </AbsoluteFill>
  );
};
