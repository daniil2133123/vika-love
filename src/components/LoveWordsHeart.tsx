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

const MAX_DPR = 2;
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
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
  u: number;
  seed: number;
};

const heartInside = (x: number, y: number) => {
  const lobeR = 0.46;
  const lobeY = 0.28;
  const lobeX = 0.46;

  const inLeft =
    (x + lobeX) * (x + lobeX) + (y - lobeY) * (y - lobeY) <= lobeR * lobeR;
  const inRight =
    (x - lobeX) * (x - lobeX) + (y - lobeY) * (y - lobeY) <= lobeR * lobeR;
  if (inLeft || inRight) return true;

  if (y <= lobeY && y >= -0.78) {
    const k = (y + 0.78) / (lobeY + 0.78);
    const halfW = 0.92 * Math.pow(clamp(k, 0, 1), 0.68);
    return Math.abs(x) <= halfW;
  }
  return false;
};

export default function LoveWordsHeart({
  caption = "Вика, с Новым годом ❤️ · нажми, чтобы собрать заново",
}: {
  caption?: string;
}) {
  const [stage, setStage] = useState<"boot" | "heart">("boot");
  const [secretOpen, setSecretOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startRef = useRef<number>(0);
  const longPressTimer = useRef<number | null>(null);

  // Telegram Mini App init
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

  const openHeart = () => {
    setStage("heart");
    // Уведомление тебе, что она открыла (fire-and-forget)
    try {
      fetch("/api/opened", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ what: "heart", at: new Date().toISOString() }),
      }).catch(() => {});
    } catch {}
  };

  // Canvas с сердцем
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
    let fontSize = 14;

    const findSegments = (y: number) => {
      const segs: [number, number][] = [];
      const minX = -1.05;
      const maxX = 1.05;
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
      return segs.filter(([a, b]) => b - a > 0.06);
    };

    const buildTokens = () => {
      const isSmall = width < 520;
      const heartW = Math.min(
        width * (isSmall ? 0.92 : 0.8),
        height * (isSmall ? 0.5 : 1.05)
      );

      const scaleX = heartW / 1.84;
      const scaleY = scaleX * 1.1;
      const cx = width / 2;
      const cy = height / 2 + (isSmall ? height * 0.02 : height * 0.01);

      fontSize = clamp(heartW * 0.032, 9.5, 18.5);
      const fontStr = `700 ${fontSize.toFixed(
        1
      )}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`;
      ctx.font = fontStr;

      const rowStep = (fontSize * 1.22) / scaleY;
      const gap = fontSize * 0.85;

      const newTokens: WordToken[] = [];
      let phraseIdx = 0;

      const nextPhrase = () => {
        const p = PHRASES[phraseIdx % PHRASES.length];
        phraseIdx++;
        return p;
      };

      for (let y = 0.76; y >= -0.78; y -= rowStep) {
        const segs = findSegments(y);
        if (!segs.length) continue;

        const screenY = cy - y * scaleY;

        for (const [xa, xb] of segs) {
          const leftPx = cx + xa * scaleX;
          const rightPx = cx + xb * scaleX;
          const segW = rightPx - leftPx;

          const words: { text: string; w: number }[] = [];
          let totalW = 0;

          for (let tries = 0; tries < 16; tries++) {
            const text = nextPhrase();
            const w = ctx.measureText(text).width;

            if (words.length === 0) {
              if (w <= segW) {
                words.push({ text, w });
                totalW = w;
              }
            } else {
              if (totalW + gap + w <= segW) {
                words.push({ text, w });
                totalW += gap + w;
              } else {
                break;
              }
            }
          }

          if (!words.length) continue;

          let curX = (leftPx + rightPx) / 2 - totalW / 2;

          for (const item of words) {
            const wordCenterX = curX + item.w / 2;
            const nx = (wordCenterX - cx) / scaleX;
            const ny = y;

            const u = clamp(
              ((nx + 1.02) / 2.04) * 0.74 +
                ((1 - (ny + 0.78) / 1.54) * 0.26),
              0,
              1
            );

            newTokens.push({
              text: item.text,
              x: curX,
              y: screenY,
              nx,
              ny,
              u,
              seed: Math.random(),
            });

            curX += item.w + gap;
          }
        }
      }

      tokens = newTokens;

      glowCanvas.width = Math.max(1, Math.floor(width / 2.5));
      glowCanvas.height = Math.max(1, Math.floor(height / 2.5));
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

    const CYCLE = 10.8;

    const render = (now: number) => {
      const t = (now - startRef.current) / 1000;
      const ct = t % CYCLE;

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      if (glowCtx) {
        glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
        glowCtx.fillStyle = "#000000";
        glowCtx.fillRect(0, 0, glowCanvas.width, glowCanvas.height);
      }

      const cx = width / 2;
      const cy = height / 2 + (width < 520 ? height * 0.02 : height * 0.01);

      const beat =
        ct > 3.2 && ct < 4.0
          ? 1 + Math.sin((ct - 3.2) * 12) * 0.012
          : 1;

      let dissolveWave = -1;
      let mode: "assemble" | "idle" | "dissolve" | "dark" = "assemble";

      if (ct < 3.2) {
        mode = "assemble";
      } else if (ct < 4.0) {
        mode = "idle";
      } else if (ct < 7.2) {
        mode = "dissolve";
        dissolveWave = easeInOutCubic((ct - 4.0) / 3.2) * 1.25 - 0.08;
      } else if (ct < 7.8) {
        mode = "dark";
      } else {
        mode = "assemble";
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(beat, beat);
      ctx.translate(-cx, -cy);

      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = `700 ${fontSize.toFixed(
        1
      )}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`;

      const glowSX = glowCanvas.width / width;
      const glowSY = glowCanvas.height / height;
      if (glowCtx) {
        glowCtx.textBaseline = "middle";
        glowCtx.textAlign = "left";
        glowCtx.font = `700 ${(fontSize * glowSX).toFixed(
          1
        )}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`;
      }

      for (let i = 0; i < tokens.length; i++) {
        const tk = tokens[i];
        const u = tk.u;

        let alpha = 0;
        let white = false;
        let scale = 1;
        let offsetY = 0;
        let offsetX = 0;

        if (mode === "assemble") {
          const cycleStart = ct > 7 ? 7.8 : 0.15;
          const delay = u * 1.35 + tk.seed * 0.25;
          const local = clamp((ct - cycleStart - delay) / 0.95, 0, 1);

          if (local > 0) {
            const e = easeOutCubic(local);
            alpha = e;
            scale = mix(0.72, 1, e);
            offsetY = mix(18, 0, e);
            offsetX = mix((tk.seed - 0.5) * 16, 0, e);
            if (local > 0.15 && local < 0.55) white = true;
          }
        } else if (mode === "idle") {
          alpha = 0.88 + 0.12 * Math.sin(t * 2.2 + tk.nx * 4 + tk.ny * 3);
        } else if (mode === "dissolve") {
          const d = u - dissolveWave;
          if (d > 0.055) {
            alpha = 0.9;
          } else if (d > -0.055) {
            alpha = 1;
            white = true;
            scale = 1.07;
          } else if (d > -0.48) {
            const k = clamp(1 + d / 0.48, 0, 1);
            alpha = Math.pow(k, 1.4) * 0.55;
            scale = mix(0.86, 1, k);
            offsetY = mix(10, 0, k);
          } else {
            alpha = 0;
          }
        } else {
          alpha = 0;
        }

        if (alpha <= 0.02) continue;

        const dirtyTransform = scale !== 1 || offsetX !== 0 || offsetY !== 0;
        if (dirtyTransform) {
          ctx.save();
          ctx.translate(tk.x + offsetX, tk.y + offsetY);
          ctx.scale(scale, scale);
          ctx.translate(-tk.x, -tk.y);
        }

        if (white) {
          ctx.fillStyle = "#fff6f7";
          ctx.globalAlpha = alpha;
          ctx.shadowColor = "rgba(255, 50, 90, 0.95)";
          ctx.shadowBlur = 18;
          ctx.fillText(tk.text, tk.x, tk.y);
          ctx.shadowBlur = 0;

          if (glowCtx) {
            glowCtx.fillStyle = "rgba(255, 115, 145, 0.85)";
            glowCtx.fillText(
              tk.text,
              (tk.x + offsetX) * glowSX,
              (tk.y + offsetY) * glowSY
            );
          }
        } else {
          ctx.fillStyle = "#c41e28";
          ctx.globalAlpha = alpha;
          ctx.shadowColor = "rgba(190, 20, 40, 0.5)";
          ctx.shadowBlur = 6;
          ctx.fillText(tk.text, tk.x, tk.y);
          ctx.shadowBlur = 0;

          if (glowCtx) {
            glowCtx.fillStyle = `rgba(190, 25, 45, ${0.35 * alpha})`;
            glowCtx.fillText(
              tk.text,
              (tk.x + offsetX) * glowSX,
              (tk.y + offsetY) * glowSY
            );
          }
        }

        if (dirtyTransform) ctx.restore();
      }

      ctx.restore();

      if (glowCtx) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.6;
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

  // Long press на сердце -> пасхалка
  const onHeartPointerDown = () => {
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current);
    longPressTimer.current = window.setTimeout(() => {
      setSecretOpen(true);
      longPressTimer.current = null;
    }, 900);
  };

  const onHeartPointerUp = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  if (stage === "boot") {
    return (
      <main
        onClick={openHeart}
        className="min-h-[100dvh] w-full cursor-pointer bg-[#050505] text-[#e5e5e5] font-mono flex flex-col items-center justify-center px-5 select-none touch-manipulation"
      >
        <div className="w-full max-w-md space-y-3 text-sm">
          <p className="text-[#ef4444]">
            [system] Initializing heart.PROTOCOL_v2.0...
          </p>
          <p>
            [status] <span className="text-green-500">READY</span>
          </p>

          <p className="pt-5 italic text-white/90 text-base">
            &gt; Секретное сообщение для тебя, открой его...
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openHeart();
            }}
            className="mt-3 w-full border-2 border-[#ef4444] bg-[#7f1d1d] active:scale-[0.98] transition px-5 py-4 text-center font-bold uppercase tracking-wider text-white text-sm shadow-[0_0_25px_rgba(239,68,68,0.35)]"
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
      className="relative h-[100dvh] w-full overflow-hidden bg-black cursor-pointer select-none touch-manipulation"
      onPointerDown={onHeartPointerDown}
      onPointerUp={onHeartPointerUp}
      onPointerLeave={onHeartPointerUp}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/25">
        {caption}
      </div>

      {secretOpen && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/85 px-6"
          onClick={(e) => {
            e.stopPropagation();
            setSecretOpen(false);
          }}
        >
          <div className="max-w-sm text-center space-y-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ef4444]">
              // секретное послание
            </p>
            <p className="text-lg sm:text-xl leading-relaxed text-white">
              Я правда тебя люблю. Спасибо, что ты рядом, что смеёшься над
              моими шутками и терпишь мой характер. С Новым годом, родная ❤️
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
              нажми, чтобы закрыть
            </p>
          </div>
        </div>
      )}
    </main>
  );
}