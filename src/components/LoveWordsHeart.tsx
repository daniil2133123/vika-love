"use client";

import { useEffect, useRef, useState } from "react";

const PHRASES = [
  "Ich liebe dich",
  "Ti amo",
  "愛してる",
  "Aku cinta kamu",
  "Anh yêu em",
  "Ik hou van jou",
  "사랑해",
  "ฉันรักเธอ",
  "Te amo",
  "Je t'aime",
  "Seni seviyorum",
  "Jag älskar dig",
  "मैं तुमसे प्यार करता हूँ",
  "Eu te amo",
  "我爱你",
  "Я тебя люблю",
  "I love you",
  "Σ' αγαπώ",
  "Kocham cię",
];

const SHORT_PHRASES = [
  "사랑해",
  "Te amo",
  "Ti amo",
  "我爱你",
  "Je t'aime",
  "I love you",
  "Eu te amo",
  "Σ' αγαπώ",
  "Jag älskar dig",
];

const MAX_DPR = 2;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

const easeOutCubic = (x: number) => {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
};

const easeInOutCubic = (x: number) => {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

type WordToken = {
  text: string;
  x: number;
  y: number;
  nx: number;
  ny: number;
  width: number;
  order: number; // 0..1 — порядок появления при сборке
};

const HEART_POLY: [number, number][] = (() => {
  const pts: [number, number][] = [];
  const N = 260;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const x = Math.pow(Math.sin(t), 3);
    const rawY =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    pts.push([x, rawY / 16.2]);
  }
  return pts;
})();

export default function LoveWordsHeart({
  caption = "нажми, чтобы запустить волну ещё раз",
  secretMessage = "Вика, я тебя люблю ❤️",
}: {
  caption?: string;
  secretMessage?: string;
}) {
  const [stage, setStage] = useState<"boot" | "heart">("boot");
  const [showSecret, setShowSecret] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    const initTg = () => {
      const tg = (window as any).Telegram?.WebApp;
      if (!tg) return;
      try {
        tg.ready();
        tg.expand();
        tg.setHeaderColor?.("#000000");
        tg.setBackgroundColor?.("#000000");
        tg.disableVerticalSwipes?.();
      } catch {}
    };

    if ((window as any).Telegram?.WebApp) {
      initTg();
    } else {
      const script = document.createElement("script");
      script.src = "https://telegram.org/js/telegram-web-app.js";
      script.async = true;
      script.onload = initTg;
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    if (stage !== "heart") {
      setShowSecret(false);
      return;
    }
    const timer = setTimeout(() => setShowSecret(true), 3200);
    return () => clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage !== "heart" || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const glowCanvas = document.createElement("canvas");
    const glowCtx = glowCanvas.getContext("2d");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;

    let tokens: WordToken[] = [];
    let fontSize = 10;
    let heartScaleX = 1;
    let heartScaleY = 1;
    let centerX = 0;
    let centerY = 0;
    let phraseIndex = 0;

    const fontStack =
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif';

    const findSegments = (y: number): [number, number][] => {
      const xs: number[] = [];
      const N = HEART_POLY.length;

      for (let i = 0; i < N; i++) {
        const [x1, y1] = HEART_POLY[i];
        const [x2, y2] = HEART_POLY[(i + 1) % N];

        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          const k = (y - y1) / (y2 - y1);
          xs.push(x1 + k * (x2 - x1));
        }
      }

      xs.sort((a, b) => a - b);

      const segs: [number, number][] = [];
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = xs[i];
        const b = xs[i + 1];
        if (b - a > 0.06) segs.push([a, b]);
      }
      return segs;
    };

    const nextPhrase = (pool: string[]) => {
      const res = pool[phraseIndex % pool.length];
      phraseIndex++;
      return res;
    };

    const buildTokens = () => {
      const isSmall = width < 560;

      const maxHeartW = width * (isSmall ? 0.94 : 0.86);
      const maxHeartH = height * (isSmall ? 0.56 : 0.62);

      const scaleByW = maxHeartW / 2.05;
      const scaleByH = maxHeartH / 2.15;
      heartScaleX = Math.min(scaleByW, scaleByH);
      heartScaleY = heartScaleX * 1.14;

      centerX = width / 2;
      centerY = height / 2 - height * 0.01;

      fontSize = clamp(
        Math.min(width, height) * (isSmall ? 0.022 : 0.02),
        isSmall ? 7.6 : 10,
        17
      );

      ctx.font = `700 ${fontSize.toFixed(1)}px ${fontStack}`;

      const rowStep = (fontSize * 1.12) / heartScaleY;
      const newTokens: WordToken[] = [];
      phraseIndex = 0;

      // Запоминаем все токены, потом посчитаем их "дистанцию от центра" для очереди появления
      const rawTokens: Omit<WordToken, "order">[] = [];

      for (let y = 0.78; y >= -1.06; y -= rowStep) {
        const segs = findSegments(y);
        if (!segs.length) continue;

        const screenY = centerY - y * heartScaleY;

        for (const [xa, xb] of segs) {
          const leftPx = centerX + xa * heartScaleX;
          const rightPx = centerX + xb * heartScaleX;
          const maxRowW = rightPx - leftPx;

          if (maxRowW < fontSize * 1.5) continue;

          const useShort = maxRowW < fontSize * 9.2;
          const pool = useShort ? SHORT_PHRASES : PHRASES;

          const rowWords: { text: string; w: number }[] = [];
          const gapMin = fontSize * 0.38;

          let attempts = 0;
          let currentW = 0;

          while (attempts < 28) {
            const text = nextPhrase(pool);
            const w = ctx.measureText(text).width;

            if (w > maxRowW) {
              attempts++;
              continue;
            }

            if (rowWords.length === 0) {
              rowWords.push({ text, w });
              currentW = w;
            } else if (currentW + gapMin + w <= maxRowW) {
              rowWords.push({ text, w });
              currentW += gapMin + w;
            } else {
              break;
            }

            attempts++;
            if (currentW >= maxRowW * 0.93) break;
          }

          if (!rowWords.length) continue;

          const wordsTotalW = rowWords.reduce((s, it) => s + it.w, 0);
          const n = rowWords.length;

          let gap = gapMin;
          if (n > 1) {
            const free = maxRowW - wordsTotalW;
            gap = clamp(free / (n - 1), gapMin, fontSize * 1.25);
          }

          const totalW = wordsTotalW + gap * (n - 1);
          let curX = leftPx + (maxRowW - totalW) / 2;

          for (const item of rowWords) {
            const wordCenterX = curX + item.w / 2;
            const nx = (wordCenterX - centerX) / heartScaleX;

            rawTokens.push({
              text: item.text,
              x: curX,
              y: screenY,
              nx,
              ny: y,
              width: item.w,
            });

            curX += item.w + gap;
          }
        }
      }

      // Считаем дистанцию от центра и присваиваем order (0 — ближе всего к центру, 1 — дальше всех)
      const withDist = rawTokens.map((tk) => {
        const d = Math.hypot(tk.nx, (tk.ny + 0.1) * 0.9);
        return { tk, d };
      });

      const maxD = withDist.reduce((m, it) => Math.max(m, it.d), 0.0001);

      tokens = withDist.map(({ tk, d }) => ({
        ...tk,
        order: clamp(d / maxD, 0, 1),
      }));

      glowCanvas.width = Math.max(1, Math.floor(width / 2.6));
      glowCanvas.height = Math.max(1, Math.floor(height / 2.6));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      buildTokens();
    };

    resize();
    window.addEventListener("resize", resize);

    startRef.current = performance.now();
    const restart = () => {
      startRef.current = performance.now();
    };
    window.addEventListener("pointerdown", restart);

    const render = (now: number) => {
      const t = (now - startRef.current) / 1000;

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      if (glowCtx) {
        glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
        glowCtx.fillStyle = "#000000";
        glowCtx.fillRect(0, 0, glowCanvas.width, glowCanvas.height);
      }

      // Цикл: сборка (0..4.6) → пауза (4.6..5.4) → волна (5.4..8.8) → восстановление (8.8..11.4)
      const cycle = 11.4;
      const ct = t % cycle;

      // Сборка: от центра к краям
      const buildStart = 0.2;
      const buildEnd = 4.5;

      // Волна-разрушение
      const waveStart = 5.4;
      const waveEnd = 8.8;

      // Восстановление
      const restoreStart = 8.8;
      const restoreEnd = 11.2;

      const beat = 1 + Math.sin(t * 4.0) * 0.011;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(beat, beat);
      ctx.translate(-centerX, -centerY);

      ctx.font = `700 ${fontSize.toFixed(1)}px ${fontStack}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";

      const sx = glowCanvas.width / width;
      const sy = glowCanvas.height / height;

      if (glowCtx) {
        glowCtx.font = `700 ${(fontSize * sx).toFixed(1)}px ${fontStack}`;
        glowCtx.textBaseline = "middle";
        glowCtx.textAlign = "left";
      }

      // Волна по диагонали (используем для разрушения и восстановления)
      const waveU = (tk: WordToken) =>
        clamp(
          (tk.nx * 0.55 + (1 - (tk.ny + 1) / 1.85) * 0.42) * 0.55 + 0.45,
          0,
          1.25
        );

      // Глобальный прогресс волн
      const wavePos =
        ct < waveStart
          ? -1
          : ct < waveEnd
          ? easeInOutCubic((ct - waveStart) / (waveEnd - waveStart)) * 1.3 - 0.1
          : -1;

      const restorePos =
        ct < restoreStart
          ? 2
          : easeInOutCubic(
              (ct - restoreStart) / (restoreEnd - restoreStart)
            ) *
              1.35 -
            0.1;

      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];

        // 1) Сборка: появление по order от центра к краям
        let appear = 1;
        if (ct < buildEnd) {
          const localStart = buildStart + tk.order * 2.6;
          appear = easeOutCubic((ct - localStart) / 1.4);
        }

        if (appear <= 0.01) continue;

        let alpha = 0.9 * appear;
        let isWhite = false;
        let scale = 1;

        // 2) Волна-растворение
        if (ct >= waveStart && ct <= waveEnd + 0.3) {
          const u = waveU(tk);
          const delta = u - wavePos;

          if (delta > 0.075) {
            alpha = 0.9;
          } else if (delta > -0.055) {
            alpha = 1;
            isWhite = true;
            scale = 1.06;
          } else if (delta > -0.58) {
            const k = clamp(1 + delta / 0.58, 0, 1);
            alpha = 0.03 + k * 0.38;
          } else {
            alpha = 0.015;
          }
        }

        // 3) Тёмная пауза между волнами
        if (ct > waveEnd + 0.3 && ct < restoreStart) {
          alpha = 0.02 + 0.015 * Math.sin(t * 3 + i);
        }

        // 4) Восстановление
        if (ct >= restoreStart && ct <= restoreEnd) {
          const u = waveU(tk);
          const delta = u - restorePos;

          if (delta < -0.055) {
            alpha = 0.9;
          } else if (delta <= 0.065) {
            alpha = 1;
            isWhite = true;
            scale = 1.06;
          } else if (delta < 0.58) {
            const k = clamp(1 - (delta - 0.065) / 0.52, 0, 1);
            alpha = 0.025 + k * 0.3;
          } else {
            alpha = 0.015;
          }
        }

        // 5) Финальный покой (после восстановления до конца цикла)
        if (ct > restoreEnd) {
          alpha =
            (0.84 +
              0.16 * Math.sin(t * 2.1 + tk.nx * 3 + tk.ny * 2.2)) *
            appear;
        }

        if (alpha <= 0.02) continue;

        ctx.save();
        ctx.translate(tk.x, tk.y);
        ctx.scale(scale, scale);
        ctx.translate(-tk.x, -tk.y);

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = isWhite
          ? "rgb(255, 246, 248)"
          : "rgb(205, 28, 38)";

        ctx.fillText(tk.text, tk.x, tk.y);

        ctx.restore();

        if (glowCtx) {
          const gAlpha = isWhite ? 0.85 : 0.34 * clamp(alpha, 0, 1);

          glowCtx.fillStyle = isWhite
            ? `rgba(255, 120, 150, ${gAlpha})`
            : `rgba(210, 25, 45, ${gAlpha})`;

          glowCtx.fillText(tk.text, tk.x * sx, tk.y * sy);
        }
      }

      ctx.globalAlpha = 1;
      ctx.restore();

      if (glowCtx) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.62;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(glowCanvas, 0, 0, width, height);
        ctx.restore();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", restart);
    };
  }, [stage]);

  // Экран с кнопкой «Секретное сообщение»
  if (stage === "boot") {
    return (
      <main
        onClick={() => setStage("heart")}
        className="min-h-[100dvh] w-full cursor-pointer bg-[#050505] text-[#e5e5e5] font-mono flex flex-col items-center justify-center px-5 select-none touch-manipulation"
      >
        <div className="w-full max-w-md space-y-3 text-sm sm:text-base">
          <p className="text-[#ef4444]">
            [system] Initializing heart.PROTOCOL_v2.0...
          </p>
          <p>
            [status] <span className="text-green-500">READY</span>
          </p>

          <p className="pt-5 italic text-white/90 text-base sm:text-lg">
            &gt; Секретное сообщение для тебя, открой его...
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStage("heart");
            }}
            className="mt-3 w-full border-2 border-[#ef4444] bg-[#7f1d1d] active:scale-[0.98] transition px-5 py-4 text-center font-bold uppercase tracking-wider text-white text-sm shadow-[0_0_28px_rgba(239,68,68,0.45)]"
          >
            🔒 СЕКРЕТНОЕ СООБЩЕНИЕ
          </button>

          <p className="pt-1 text-xs text-white/50">
            (или просто нажми в любом месте)
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      onClick={() => {
        if (startRef.current) startRef.current = performance.now();
      }}
      className="relative h-[100dvh] w-full overflow-hidden bg-black cursor-pointer select-none touch-manipulation"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Секретная подпись */}
      <div
        className={`pointer-events-none absolute bottom-12 left-0 right-0 px-6 text-center transition-all duration-1000 ${
          showSecret ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        <span className="inline-block rounded-full border border-[#ef4444]/35 bg-black/55 px-5 py-2 font-mono text-xs sm:text-sm tracking-wide text-[#ffd6de] backdrop-blur-sm">
          {secretMessage}
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/25">
        {caption}
      </div>
    </main>
  );
}