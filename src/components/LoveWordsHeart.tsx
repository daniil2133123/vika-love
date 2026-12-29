"use client";

import { useEffect, useRef } from "react";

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
};

export default function LoveWordsHeart({
  caption = "нажми, чтобы запустить волну ещё раз",
}: {
  caption?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    const initTelegram = () => {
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
      initTelegram();
    } else {
      const script = document.createElement("script");
      script.src = "https://telegram.org/js/telegram-web-app.js";
      script.async = true;
      script.onload = initTelegram;
      document.head.appendChild(script);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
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

    const heartInside = (x: number, y: number) => {
      const a = x * x + y * y - 1;
      return a * a * a - x * x * y * y * y <= 0;
    };

    const findSegments = (y: number) => {
      const segs: [number, number][] = [];
      const minX = -1.35;
      const maxX = 1.35;
      const step = 0.015;
      let inside = false;
      let segStart = minX;

      for (let x = minX; x <= maxX; x += step) {
        const now = heartInside(x, y);
        if (now && !inside) {
          inside = true;
          segStart = x;
        } else if (!now && inside) {
          inside = false;
          segs.push([segStart, x - step]);
        }
      }
      if (inside) segs.push([segStart, maxX]);
      return segs.filter(([a, b]) => b - a > 0.09);
    };

    const nextPhrase = (pool: string[]) => {
      const res = pool[phraseIndex % pool.length];
      phraseIndex++;
      return res;
    };

    const buildTokens = () => {
      const isSmall = width < 560;

      // На телефоне сердце почти на всю ширину, но с учётом высоты
      const maxHeartW = width * (isSmall ? 0.93 : 0.86);
      const maxHeartH = height * (isSmall ? 0.52 : 0.58);

      heartScaleX = Math.min(maxHeartW / 2.55, maxHeartH / 2.15);
      heartScaleY = heartScaleX * 0.96;

      centerX = width / 2;
      centerY = height / 2 - height * 0.015;

      // Шрифт плотный, но читаемый
      fontSize = clamp(
        Math.min(width, height) * (isSmall ? 0.025 : 0.022),
        isSmall ? 8.2 : 11,
        18
      );

      ctx.font = `700 ${fontSize.toFixed(1)}px ${fontStack}`;

      const rowStep = (fontSize * 1.16) / heartScaleY;
      const newTokens: WordToken[] = [];
      phraseIndex = 0;

      // Сверху вниз
      for (let y = 1.18; y >= -1.06; y -= rowStep) {
        const segs = findSegments(y);
        if (!segs.length) continue;

        const screenY = centerY - y * heartScaleY;

        for (const [xa, xb] of segs) {
          const leftPx = centerX + xa * heartScaleX;
          const rightPx = centerX + xb * heartScaleX;
          const maxRowW = rightPx - leftPx;

          if (maxRowW < fontSize * 1.6) continue;

          // Выбираем пул: если строка узкая — короткие фразы
          const useShort = maxRowW < fontSize * 9.5;
          const pool = useShort ? SHORT_PHRASES : PHRASES;

          const rowWords: { text: string; w: number }[] = [];
          const gapMin = fontSize * 0.42;

          let attempts = 0;
          let currentW = 0;

          while (attempts < 24) {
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

            // Если уже почти заполнили строку — стоп
            if (currentW >= maxRowW * 0.92) break;
          }

          if (!rowWords.length) continue;

          const wordsTotalW = rowWords.reduce((s, it) => s + it.w, 0);
          const n = rowWords.length;

          // Равномерно распределяем промежутки, чтобы строка заполняла сегмент
          let gap = gapMin;
          if (n > 1) {
            const free = maxRowW - wordsTotalW;
            gap = clamp(free / (n - 1), gapMin, fontSize * 1.35);
          }

          const totalW = wordsTotalW + gap * (n - 1);
          let curX = leftPx + (maxRowW - totalW) / 2;

          for (const item of rowWords) {
            const wordCenterX = curX + item.w / 2;
            const nx = (wordCenterX - centerX) / heartScaleX;

            newTokens.push({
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

      tokens = newTokens;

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

      const cycle = 7.6;
      const ct = t % cycle;

      // Лёгкое биение сердца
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

      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];

        // Волна идёт по диагонали слева-снизу направо-вверх
        const u = clamp(
          (tk.nx * 0.55 + (1 - tk.ny) * 0.42) * 0.55 + 0.45,
          0,
          1.25
        );

        let alpha = 1;
        let mode: "idle" | "waveWhite" | "dark" | "restoreWhite" = "idle";
        let wavePos = -1;

        if (ct < 0.65) {
          mode = "idle";
        } else if (ct < 3.7) {
          wavePos = easeInOutCubic((ct - 0.65) / 3.05) * 1.3 - 0.1;
          const delta = u - wavePos;

          if (delta > 0.075) {
            mode = "idle";
            alpha = 0.86;
          } else if (delta > -0.055) {
            mode = "waveWhite";
            alpha = 1;
          } else if (delta > -0.58) {
            const k = clamp(1 + delta / 0.58, 0, 1);
            mode = "idle";
            alpha = 0.03 + k * 0.36;
          } else {
            mode = "dark";
            alpha = 0.015;
          }
        } else if (ct < 4.35) {
          mode = "dark";
          alpha = 0.02 + 0.015 * Math.sin(t * 3 + i);
        } else if (ct < 6.9) {
          wavePos = 1.3 - easeInOutCubic((ct - 4.35) / 2.55) * 1.4;
          const delta = u - wavePos;

          if (delta < -0.055) {
            mode = "idle";
            alpha = 0.86;
          } else if (delta <= 0.065) {
            mode = "restoreWhite";
            alpha = 1;
          } else if (delta < 0.58) {
            const k = clamp(1 - (delta - 0.065) / 0.52, 0, 1);
            mode = "idle";
            alpha = 0.025 + k * 0.28;
          } else {
            mode = "dark";
            alpha = 0.015;
          }
        } else {
          mode = "idle";
          alpha =
            0.84 + 0.16 * Math.sin(t * 2.1 + tk.nx * 3 + tk.ny * 2.2);
        }

        if (alpha <= 0.02) continue;

        const isWhite = mode === "waveWhite" || mode === "restoreWhite";

        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = isWhite ? "rgb(255, 246, 248)" : "rgb(205, 28, 38)";

        ctx.fillText(tk.text, tk.x, tk.y);

        if (glowCtx) {
          const gAlpha = isWhite
            ? 0.85
            : 0.34 * clamp(alpha, 0, 1);

          glowCtx.fillStyle = isWhite
            ? `rgba(255, 120, 150, ${gAlpha})`
            : `rgba(210, 25, 45, ${gAlpha})`;

          glowCtx.fillText(tk.text, tk.x * sx, tk.y * sy);
        }
      }

      ctx.globalAlpha = 1;
      ctx.restore();

      // Мягкое неоновое свечение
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
  }, []);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-black cursor-pointer select-none touch-manipulation">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/25">
        {caption}
      </div>
    </main>
  );
}