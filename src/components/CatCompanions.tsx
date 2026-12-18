import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/i18n/ui';

interface CatCompanionsProps {
  lang: Lang;
}

type SiameseState = 'walk' | 'sit' | 'curious' | 'groom' | 'sleep';
type GoldenState = 'walk' | 'sit' | 'loaf' | 'sleep' | 'belly';

interface CatRuntime<S extends string> {
  x: number;
  targetX: number;
  dir: 1 | -1;
  state: S;
  stateTimer: number;
  frame: number;
  frameTimer: number;
  bubble: string | null;
  bubbleTimer: number;
}

interface CatRenderSnapshot {
  x: number;
  dir: 1 | -1;
  frame: number;
  sleeping: boolean;
  bubble: string | null;
}

const FRAME_COUNT = 8;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickWeighted<T extends string>(weights: Array<[T, number]>): T {
  const total = weights.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [state, w] of weights) {
    r -= w;
    if (r <= 0) return state;
  }
  return weights[0][0];
}

export default function CatCompanions({ lang }: CatCompanionsProps) {
  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [catWidth, setCatWidth] = useState(108);

  const [siameseView, setSiameseView] = useState<CatRenderSnapshot>({
    x: 60,
    dir: 1,
    frame: 4,
    sleeping: false,
    bubble: null,
  });
  const [goldenView, setGoldenView] = useState<CatRenderSnapshot>({
    x: 240,
    dir: -1,
    frame: 6,
    sleeping: true,
    bubble: null,
  });

  const siameseRef = useRef<CatRuntime<SiameseState>>({
    x: 60,
    targetX: 260,
    dir: 1,
    state: 'walk',
    stateTimer: 5,
    frame: 0,
    frameTimer: 0,
    bubble: null,
    bubbleTimer: 0,
  });

  const goldenRef = useRef<CatRuntime<GoldenState>>({
    x: 240,
    targetX: 240,
    dir: -1,
    state: 'sleep',
    stateTimer: 12,
    frame: 6,
    frameTimer: 0,
    bubble: null,
    bubbleTimer: 0,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cats-hidden');
      if (saved === 'true') setHidden(true);
    } catch {}

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMq);

    const updateBounds = () => {
      const vw = window.innerWidth;
      const w = vw < 640 ? 84 : 108;
      setCatWidth(w);
      const maxX = Math.max(24, vw - w - 20);
      siameseRef.current.x = clamp(siameseRef.current.x, 16, maxX);
      siameseRef.current.targetX = clamp(siameseRef.current.targetX, 16, maxX);
      goldenRef.current.x = clamp(goldenRef.current.x, 16, maxX);
      goldenRef.current.targetX = clamp(goldenRef.current.targetX, 16, maxX);
    };

    // Place initial positions cleanly apart at opposite edges
    const vw = window.innerWidth;
    const initW = vw < 640 ? 84 : 108;
    setCatWidth(initW);
    const maxX = Math.max(24, vw - initW - 24);

    // Golden starts cozy on the right side (curled sleep or loaf)
    const goldenStart = clamp(vw * 0.78, 16, maxX);
    const goldenInitSleep = Math.random() < 0.55;
    goldenRef.current = {
      x: goldenStart,
      targetX: goldenStart,
      dir: -1,
      state: goldenInitSleep ? 'sleep' : 'loaf',
      stateTimer: rand(8, 14),
      frame: goldenInitSleep ? 6 : 5,
      frameTimer: 0,
      bubble: null,
      bubbleTimer: 0,
    };

    // Siamese starts active on the left side walking into view
    const siameseStart = clamp(vw * 0.12, 16, maxX);
    const siameseTarget = clamp(vw * rand(0.32, 0.58), 16, maxX);
    siameseRef.current = {
      x: siameseStart,
      targetX: siameseTarget,
      dir: siameseTarget >= siameseStart ? 1 : -1,
      state: mq.matches ? 'sit' : 'walk',
      stateTimer: rand(4, 7),
      frame: mq.matches ? 4 : 0,
      frameTimer: 0,
      bubble: null,
      bubbleTimer: 0,
    };

    setSiameseView({
      x: siameseRef.current.x,
      dir: siameseRef.current.dir,
      frame: siameseRef.current.frame,
      sleeping: false,
      bubble: null,
    });
    setGoldenView({
      x: goldenRef.current.x,
      dir: goldenRef.current.dir,
      frame: goldenRef.current.frame,
      sleeping: goldenRef.current.state === 'sleep',
      bubble: null,
    });
    setReady(true);

    window.addEventListener('resize', updateBounds);
    return () => {
      mq.removeEventListener('change', onMq);
      window.removeEventListener('resize', updateBounds);
    };
  }, []);

  useEffect(() => {
    if (!ready || hidden || reducedMotion) return;

    let rafId = 0;
    let lastTs = performance.now();
    let syncAcc = 0;

    const pickTargetX = (currentX: number, minStep: number, maxStep: number, avoidX?: number) => {
      const vw = window.innerWidth;
      const w = vw < 640 ? 84 : 108;
      const minX = 16;
      const maxX = Math.max(minX + 10, vw - w - 24);

      for (let attempt = 0; attempt < 6; attempt++) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const step = rand(minStep, maxStep);
        const candidate = clamp(currentX + dir * step, minX, maxX);
        if (Math.abs(candidate - currentX) < 35) continue;
        if (avoidX !== undefined && Math.abs(candidate - avoidX) < w * 0.72) continue;
        return candidate;
      }
      return rand(minX, maxX);
    };

    const nextSiameseState = (s: CatRuntime<SiameseState>, g: CatRuntime<GoldenState>) => {
      const nearGolden = Math.abs(s.x - g.x) < 115;
      const next = pickWeighted<SiameseState>(
        s.state === 'walk'
          ? [
              ['curious', nearGolden ? 40 : 24],
              ['groom', 26],
              ['sit', 20],
              ['walk', 18],
              ['sleep', 12],
            ]
          : [
              ['walk', 58],
              ['curious', 16],
              ['groom', 14],
              ['sit', 6],
              ['sleep', 6],
            ],
      );

      s.state = next;
      s.frameTimer = 0;

      if (next === 'walk') {
        // Occasionally stroll near the sleeping Golden cat to check on it
        if (Math.random() < 0.25 && Math.abs(s.x - g.x) > 150) {
          const offset = s.x < g.x ? -95 : 95;
          const vw = window.innerWidth;
          const w = vw < 640 ? 84 : 108;
          s.targetX = clamp(g.x + offset, 16, Math.max(24, vw - w - 24));
        } else {
          s.targetX = pickTargetX(s.x, 110, Math.min(460, window.innerWidth * 0.65), g.x);
        }
        s.dir = s.targetX >= s.x ? 1 : -1;
        s.stateTimer = rand(4, 9);
        s.frame = 0;
      } else if (next === 'curious') {
        if (nearGolden) s.dir = g.x >= s.x ? 1 : -1;
        s.stateTimer = rand(2.6, 4.8);
        s.frame = 5;
      } else if (next === 'groom') {
        s.stateTimer = rand(3.2, 5.5);
        s.frame = 6;
      } else if (next === 'sit') {
        s.stateTimer = rand(2.2, 4.2);
        s.frame = 4;
      } else {
        s.stateTimer = rand(6.5, 11);
        s.frame = 7;
      }
    };

    const nextGoldenState = (g: CatRuntime<GoldenState>, s: CatRuntime<SiameseState>) => {
      // Plump sleepy Golden cat: favors sleeping, belly-up naps, and cozy loafing
      const next = pickWeighted<GoldenState>(
        g.state === 'walk'
          ? [
              ['loaf', 35],
              ['sleep', 35],
              ['belly', 22],
              ['sit', 8],
            ]
          : [
              ['sleep', 34],
              ['belly', 24],
              ['loaf', 20],
              ['walk', 16],
              ['sit', 6],
            ],
      );

      g.state = next;
      g.frameTimer = 0;

      if (next === 'walk') {
        g.targetX = pickTargetX(g.x, 70, Math.min(260, window.innerWidth * 0.38), s.x);
        g.dir = g.targetX >= g.x ? 1 : -1;
        g.stateTimer = rand(4, 8);
        g.frame = 0;
      } else if (next === 'sleep') {
        g.stateTimer = rand(10, 18);
        g.frame = 6;
      } else if (next === 'belly') {
        g.stateTimer = rand(8, 15);
        g.frame = 7;
      } else if (next === 'loaf') {
        g.stateTimer = rand(5, 10);
        g.frame = 5;
      } else {
        g.stateTimer = rand(3, 5.5);
        g.frame = 4;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const s = siameseRef.current;
      const g = goldenRef.current;

      // Update Siamese
      if (s.bubbleTimer > 0) {
        s.bubbleTimer -= dt;
        if (s.bubbleTimer <= 0) s.bubble = null;
      }
      if (s.state === 'walk') {
        const speed = 46; // nimble stride
        const dx = s.targetX - s.x;
        if (Math.abs(dx) <= speed * dt) {
          s.x = s.targetX;
          nextSiameseState(s, g);
        } else {
          s.dir = dx >= 0 ? 1 : -1;
          s.x += s.dir * speed * dt;
          s.frameTimer += dt;
          if (s.frameTimer >= 0.165) {
            s.frameTimer = 0;
            s.frame = (s.frame + 1) % 4;
          }
        }
      } else {
        s.stateTimer -= dt;
        s.frameTimer += dt;
        if (s.state === 'curious' && s.frameTimer >= 1.35) {
          s.frameTimer = 0;
          s.frame = s.frame === 5 ? 4 : 5;
        } else if (s.state === 'groom' && s.frameTimer >= 0.95) {
          s.frameTimer = 0;
          s.frame = s.frame === 6 ? 4 : 6;
        }
        if (s.stateTimer <= 0) nextSiameseState(s, g);
      }

      // Update Golden
      if (g.bubbleTimer > 0) {
        g.bubbleTimer -= dt;
        if (g.bubbleTimer <= 0) g.bubble = null;
      }
      if (g.state === 'walk') {
        const speed = 26; // slow unhurried stroll
        const dx = g.targetX - g.x;
        if (Math.abs(dx) <= speed * dt) {
          g.x = g.targetX;
          nextGoldenState(g, s);
        } else {
          g.dir = dx >= 0 ? 1 : -1;
          g.x += g.dir * speed * dt;
          g.frameTimer += dt;
          if (g.frameTimer >= 0.22) {
            g.frameTimer = 0;
            g.frame = (g.frame + 1) % 4;
          }
        }
      } else {
        g.stateTimer -= dt;
        g.frameTimer += dt;
        // Subtle blink / shift when loafing
        if (g.state === 'loaf' && g.stateTimer > 0 && g.frameTimer >= 2.8) {
          g.frameTimer = 0;
          g.frame = g.frame === 5 ? 4 : 5;
        }
        if (g.stateTimer <= 0) nextGoldenState(g, s);
      }

      // Throttle React state pushes to ~30fps for buttery smoothness with tiny overhead
      syncAcc += dt;
      if (syncAcc >= 0.032) {
        syncAcc = 0;
        setSiameseView({
          x: Math.round(s.x * 10) / 10,
          dir: s.dir,
          frame: s.frame,
          sleeping: s.state === 'sleep',
          bubble: s.bubble,
        });
        setGoldenView({
          x: Math.round(g.x * 10) / 10,
          dir: g.dir,
          frame: g.frame,
          sleeping: g.state === 'sleep' || g.state === 'belly',
          bubble: g.bubble,
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [ready, hidden, reducedMotion]);

  const pokeSiamese = () => {
    const s = siameseRef.current;
    const vw = window.innerWidth;
    const maxX = Math.max(24, vw - catWidth - 24);
    if (s.state === 'sleep') {
      s.state = 'curious';
      s.frame = 5;
      s.stateTimer = 3.2;
      s.bubble = '?';
      s.bubbleTimer = 1.4;
    } else {
      s.state = 'walk';
      const jump = (Math.random() < 0.5 ? 1 : -1) * rand(120, 260);
      s.targetX = clamp(s.x + jump, 16, maxX);
      s.dir = s.targetX >= s.x ? 1 : -1;
      s.frame = 0;
      s.bubble = '♪';
      s.bubbleTimer = 1.2;
    }
    setSiameseView({
      x: s.x,
      dir: s.dir,
      frame: s.frame,
      sleeping: false,
      bubble: s.bubble,
    });
  };

  const pokeGolden = () => {
    const g = goldenRef.current;
    if (g.state === 'sleep') {
      g.state = 'belly';
      g.frame = 7;
      g.stateTimer = 10;
      g.bubble = 'z';
      g.bubbleTimer = 1.4;
    } else if (g.state === 'belly') {
      g.state = 'loaf';
      g.frame = 5;
      g.stateTimer = 6;
      g.bubble = '~';
      g.bubbleTimer = 1.2;
    } else {
      g.state = 'sleep';
      g.frame = 6;
      g.stateTimer = 12;
      g.bubble = 'z';
      g.bubbleTimer = 1.4;
    }
    setGoldenView({
      x: g.x,
      dir: g.dir,
      frame: g.frame,
      sleeping: g.state === 'sleep' || g.state === 'belly',
      bubble: g.bubble,
    });
  };

  const toggleHidden = () => {
    setHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cats-hidden', String(next));
      } catch {}
      return next;
    });
  };

  if (!ready) return null;

  const catHeight = Math.round((catWidth * 180) / 240);
  const bgPos = (frame: number) => `${(frame / (FRAME_COUNT - 1)) * 100}% 0%`;

  return (
    <>
      {!hidden && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 select-none overflow-hidden"
        >
          {/* Golden Shaded Cat (chubby, loves napping) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={pokeGolden}
            title={lang === 'zh' ? '金渐层（点一下试试）' : 'Golden Shaded (click to nudge)'}
            style={{
              width: `${catWidth}px`,
              height: `${catHeight}px`,
              transform: `translate3d(${goldenView.x}px, 0, 0)`,
            }}
            className="pointer-events-auto absolute bottom-0 left-0 cursor-pointer border-0 bg-transparent p-0 focus:outline-none"
          >
            {(goldenView.bubble || goldenView.sleeping) && (
              <span
                className="pointer-events-none absolute -top-2 right-4 font-mono text-[10px] text-[var(--ink-muted)] opacity-75 animate-pulse"
              >
                {goldenView.bubble ?? 'z'}
              </span>
            )}
            <span
              style={{
                display: 'block',
                width: '100%',
                height: '100%',
                backgroundImage: "url('/cats/golden-sheet.webp')",
                backgroundSize: `${FRAME_COUNT * 100}% 100%`,
                backgroundPosition: bgPos(goldenView.frame),
                backgroundRepeat: 'no-repeat',
                transform: `scaleX(${goldenView.dir})`,
                transformOrigin: 'center bottom',
              }}
              className={goldenView.sleeping ? 'cat-breathe' : ''}
            />
          </button>

          {/* Siamese Cat (agile, curious, active) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={pokeSiamese}
            title={lang === 'zh' ? '暹罗猫（点一下试试）' : 'Siamese (click to nudge)'}
            style={{
              width: `${catWidth}px`,
              height: `${catHeight}px`,
              transform: `translate3d(${siameseView.x}px, 0, 0)`,
            }}
            className="pointer-events-auto absolute bottom-0 left-0 cursor-pointer border-0 bg-transparent p-0 focus:outline-none"
          >
            {(siameseView.bubble || siameseView.sleeping) && (
              <span
                className="pointer-events-none absolute -top-2 right-5 font-mono text-[10px] text-[var(--ink-muted)] opacity-75"
              >
                {siameseView.bubble ?? 'z'}
              </span>
            )}
            <span
              style={{
                display: 'block',
                width: '100%',
                height: '100%',
                backgroundImage: "url('/cats/siamese-sheet.webp')",
                backgroundSize: `${FRAME_COUNT * 100}% 100%`,
                backgroundPosition: bgPos(siameseView.frame),
                backgroundRepeat: 'no-repeat',
                transform: `scaleX(${siameseView.dir})`,
                transformOrigin: 'center bottom',
              }}
              className={siameseView.sleeping ? 'cat-breathe' : ''}
            />
          </button>
        </div>
      )}

      {/* Subtle corner toggle */}
      <button
        type="button"
        onClick={toggleHidden}
        aria-label={hidden ? 'Show cats' : 'Hide cats'}
        title={
          lang === 'zh'
            ? hidden
              ? '唤出小猫'
              : '暂时收起小猫'
            : hidden
              ? 'Show cats'
              : 'Hide cats'
        }
        className="fixed right-3 bottom-2 z-30 rounded border border-[var(--border)] bg-[var(--bg)]/85 px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] backdrop-blur-xs transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] cursor-pointer"
      >
        {hidden ? (lang === 'zh' ? '小猫 +' : 'cats +') : lang === 'zh' ? '小猫 −' : 'cats −'}
      </button>
    </>
  );
}
