"use client";

import { useEffect, useRef } from "react";

const PHRASE = "с новым годом*";
const MAX_DPR = 2;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const easeInOutCubic = (x: number) => {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

const LEVELS = 28;
const PALETTE: string[] = [];

for (let i = 0; i < LEVELS; i++) {
  const v = i / (LEVELS - 1);
  let r: number, g: number, b: number;

  if (v < 0.15) {
    const t = v / 0.15;
    r = mix(8, 30, t);
    g = mix(38, 110, t);
    b = mix(28, 75, t);
  } else if (v < 0.35) {
    const t = (v - 0.15) / 0.2;
    r = mix(30, 60, t);
    g = mix(110, 190, t);
    b = mix(75, 110, t);
  } else if (v < 0.58) {
    const t = (v - 0.35) / 0.23;
    r = mix(60, 120, t);
    g = mix(190, 248, t);
    b = mix(110, 150, t);
  } else if (v < 0.78) {
    const t = (v - 0.58) / 0.2;
    r = mix(120, 215, t);
    g = mix(248, 255, t);
    b = mix(150, 190, t);
  } else {
    const t = (v - 0.78) / 0.22;
    r = mix(215, 255, t);
    g = mix(255, 245, t);
    b = mix(190, 220, t);
  }

  PALETTE.push(`rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`);
}

export default function BloomFlower({
  caption = "нажми, чтобы зажечь ёлку ❄️",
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
        tg.setHeaderColor?.("#01050a");
        tg.setBackgroundColor?.("#01050a");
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

    let cols = 0;
    let rows = 0;
    let charW = 0;
    let charH = 0;
    let fontSize = 8;
    let offsetX = 0;
    let offsetY = 0;
    let bigPhrase = "";

    let cellVal = new Float32Array(1);
    let cellHue = new Float32Array(1);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isSmall = width < 520;
      const targetCols = isSmall ? 84 : 138;

      fontSize = 10;
      const makeFont = (fs: number) =>
        `700 ${fs.toFixed(
          1
        )}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

      ctx.font = makeFont(fontSize);
      let mw = ctx.measureText("M").width || 6;

      fontSize = (width / targetCols / mw) * fontSize;
      fontSize = clamp(fontSize, 4.8, 16);

      ctx.font = makeFont(fontSize);
      mw = ctx.measureText("M").width || fontSize * 0.6;

      charW = mw;
      charH = fontSize * 1.05;

      cols = Math.max(36, Math.floor(width / charW));
      rows = Math.max(24, Math.floor(height / charH));

      offsetX = (width - cols * charW) / 2;
      offsetY = (height - rows * charH) / 2;

      bigPhrase = PHRASE.repeat(Math.ceil((cols + 10) / PHRASE.length) + 4);

      cellVal = new Float32Array(cols * rows);
      cellHue = new Float32Array(cols * rows);

      glowCanvas.width = Math.max(1, Math.floor(width / 3.5));
      glowCanvas.height = Math.max(1, Math.floor(height / 3.5));
    };

    resize();
    window.addEventListener("resize", resize);

    startRef.current = performance.now();
    const restart = () => {
      startRef.current = performance.now();
    };
    window.addEventListener("pointerdown", restart);

    // Огоньки на ёлке (в нормализованных координатах)
    const bulbSeeds: { u: number; v: number; hue: number; phase: number }[] = [];
    for (let i = 0; i < 46; i++) {
      const u = (i * 0.6180339) % 1;
      const v = (i * 0.381966) % 1;
      bulbSeeds.push({
        u,
        v,
        hue: (i * 73) % 360,
        phase: i * 1.7,
      });
    }

    const render = (now: number) => {
      const t = (now - startRef.current) / 1000;

      // Плавный рост ёлки
      const growRaw = (t - 0.4) / 4.2;
      const grow = easeInOutCubic(growRaw);
      const intro = clamp(t / 0.6, 0, 1);

      // Фон
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#01050a";
      ctx.fillRect(0, 0, width, height);

      // Звёзды
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 137.13) % width + width) % width;
        const sy = ((i * 89.71) % height + height) % height;
        const tw = 0.2 + 0.8 * Math.abs(Math.sin(t * 0.8 + i * 1.3));
        ctx.fillStyle = `rgba(180,220,255,${0.18 * tw})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.7 + (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      cellVal.fill(0);
      cellHue.fill(0);

      const cx = width / 2;
      const treeTop = height * 0.14;
      const treeBottom = height * 0.88;
      const treeH = (treeBottom - treeTop) * mix(0.12, 1.0, grow);
      const baseY = treeBottom;
      const maxHalfW = Math.min(width * 0.36, treeH * 0.42);

      // Проходим по символьной сетке
      for (let r = 0; r < rows; r++) {
        const yPx = offsetY + (r + 0.5) * charH;
        const rowOff = r * cols;

        // Нормализованная высота на ёлке: 0 = низ, 1 = верхушка
        const vTree = (baseY - yPx) / Math.max(1, treeH);

        if (vTree < 0 || vTree > 1.02) continue;

        const vC = clamp(vTree, 0, 1);

        // Ширина ёлки на этой высоте (треугольник + ярусы)
        const tiers = 5;
        const tierPos = (vC * tiers) % 1;
        const tierDip = 0.12 * Math.sin(tierPos * Math.PI);
        const halfW =
          maxHalfW *
          Math.pow(1 - vC, 1.15) *
          (0.86 - tierDip) +
          maxHalfW * 0.02;

        if (halfW < charW * 0.5) continue;

        // Внутри ёлки: гирлянды по спирали + свечение
        for (let c = 0; c < cols; c++) {
          const xPx = offsetX + (c + 0.5) * charW;
          const dx = xPx - cx;

          if (Math.abs(dx) > halfW) continue;

          const nx = dx / halfW; // -1..1

          // Основная зелень: яркость от края к центру и по высоте
          const edge = 1 - Math.pow(Math.abs(nx), 1.8);
          const heightFade =
            0.55 + 0.45 * Math.pow(1 - vC * 0.7, 1.1);

          let val =
            (0.24 + 0.6 * edge) *
            heightFade *
            mix(0.35, 1.0, grow) *
            intro;

          // Спиральная гирлянда: жёлто-золотые огоньки
          const spiralPos =
            (vC * 9.5 - (dx / Math.max(halfW, 1)) * 1.35 + t * 0.18) %
            1;
          const inSpiral = Math.abs(spiralPos - 0.5) < 0.075;
          if (inSpiral && grow > 0.35) {
            const sparkle =
              0.6 + 0.4 * Math.sin(t * 6.0 + vC * 40 + nx * 6);
            val = Math.max(val, 0.85 * sparkle * edge + 0.15);
            cellHue[rowOff + c] = 1; // золотой оттенок
          }

          // Цветные огоньки-бусинки
          for (let bi = 0; bi < bulbSeeds.length; bi++) {
            const B = bulbSeeds[bi];
            const bv = 0.1 + B.v * 0.86;
            const bHalfW =
              maxHalfW *
              Math.pow(1 - bv, 1.15) *
              0.92;
            const bx = cx + (B.u * 2 - 1) * bHalfW;

            const dy = yPx - (baseY - bv * treeH);
            const ddx = xPx - bx;
            const dist = Math.hypot(ddx, dy);
            const R = charH * 1.4;

            if (dist < R && grow > 0.45) {
              const k = 1 - dist / R;
              const blink =
                0.55 +
                0.45 *
                  Math.sin(t * 3.2 + B.phase);
              const bulbVal = (0.7 + 0.6 * k) * blink;
              if (bulbVal > val) {
                val = Math.max(val, bulbVal);
                cellHue[rowOff + c] = 2 + (bi % 5);
              }
            }
          }

          // Верхушка и подставка
          if (val > 0.045) {
            cellVal[rowOff + c] = clamp(val, 0, 1);
          }
        }
      }

      // Рисуем ёлку
      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${fontSize.toFixed(
        1
      )}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

      for (let r = 0; r < rows; r++) {
        const rowOff = r * cols;
        const y = offsetY + (r + 0.5) * charH;

        let c = 0;
        while (c < cols) {
          const val = cellVal[rowOff + c];
          if (val < 0.045) {
            c++;
            continue;
          }

          const hue = cellHue[rowOff + c];
          const level = clamp(
            Math.round(val * (LEVELS - 1)),
            1,
            LEVELS - 1
          );

          let end = c + 1;
          while (end < cols) {
            const nv = cellVal[rowOff + end];
            if (nv < 0.045) break;

            const nh = cellHue[rowOff + end];
            const nl = clamp(
              Math.round(nv * (LEVELS - 1)),
              1,
              LEVELS - 1
            );

            if (nh !== hue || Math.abs(nl - level) > 1) break;
            end++;
          }

          const runLen = end - c;
          const startMod = c % PHRASE.length;
          const text = bigPhrase.slice(startMod, startMod + runLen);

          if (hue === 0) {
            ctx.fillStyle = PALETTE[level];
          } else if (hue === 1) {
            ctx.fillStyle = `rgba(255,${210 + Math.round(level * 1.5)},110,${0.65 + level * 0.012})`;
          } else {
            const bulbColors = [
              "255,90,110",
              "255,215,90",
              "120,220,255",
              "255,140,220",
              "150,255,170",
            ];
            const col = bulbColors[(hue - 2) % bulbColors.length];
            ctx.fillStyle = `rgba(${col},${0.72 + level * 0.01})`;
          }

          ctx.fillText(text, offsetX + c * charW, y);
          c = end;
        }
      }

      ctx.restore();

      // Звезда на верхушке
      const starY = baseY - treeH * 1.0 - charH * 0.7;
      if (grow > 0.55) {
        const starSize = Math.min(width, height) * 0.05;
        const flick =
          0.7 + 0.3 * Math.abs(Math.sin(t * 2.4));

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const sg = ctx.createRadialGradient(cx, starY, 1, cx, starY, starSize * 2.6);
        sg.addColorStop(0, `rgba(255,240,170,${0.9 * flick})`);
        sg.addColorStop(0.4, `rgba(255,200,90,${0.35 * flick})`);
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg;
        ctx.fillRect(cx - starSize * 3, starY - starSize * 3, starSize * 6, starSize * 6);

        // лучи
        ctx.fillStyle = `rgba(255,245,200,${0.95 * flick})`;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI + t * 0.2;
          ctx.save();
          ctx.translate(cx, starY);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(0, -starSize * 1.5);
          ctx.lineTo(starSize * 0.22, 0);
          ctx.lineTo(0, starSize * 1.5);
          ctx.lineTo(-starSize * 0.22, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Ствол
      const trunkW = maxHalfW * 0.13;
      const trunkH = Math.min(height * 0.06, 40);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const tg = ctx.createLinearGradient(cx - trunkW, baseY, cx + trunkW, baseY + trunkH);
      tg.addColorStop(0, "rgba(120,70,20,0)");
      tg.addColorStop(0.5, "rgba(180,110,40,0.75)");
      tg.addColorStop(1, "rgba(120,70,20,0)");
      ctx.fillStyle = tg;
      ctx.fillRect(cx - trunkW, baseY - 4, trunkW * 2, trunkH);
      ctx.restore();

      // Неон вокруг ёлки
      if (glowCtx) {
        glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
        glowCtx.drawImage(canvas, 0, 0, glowCanvas.width, glowCanvas.height);

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.55 + 0.15 * grow;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(glowCanvas, 0, 0, width, height);
        ctx.restore();

        const halo = ctx.createRadialGradient(
          cx,
          baseY - treeH * 0.55,
          treeH * 0.05,
          cx,
          baseY - treeH * 0.55,
          treeH * 0.85
        );
        const gA = 0.12 * grow * intro;
        halo.addColorStop(0, `rgba(90,220,140,${gA})`);
        halo.addColorStop(0.55, `rgba(30,110,70,${gA * 0.55})`);
        halo.addColorStop(1, "rgba(0,0,0,0)");

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      // Салют и надпись после роста
      if (grow > 0.86) {
        const fwRaw = (grow - 0.86) / 0.14;
        const fw = easeInOutCubic(fwRaw);

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const bursts = [
          { x: width * 0.22, y: height * 0.28, hue: 12 },
          { x: width * 0.78, y: height * 0.22, hue: 200 },
          { x: width * 0.5, y: height * 0.16, hue: 48 },
        ];

        for (let b = 0; b < bursts.length; b++) {
          const B = bursts[b];
          const burstT = ((t * 0.8 + b * 0.35) % 1.5) / 1.5;
          if (burstT > 1) continue;

          const radius = Math.min(width, height) * 0.16 * burstT;
          const alpha = (1 - burstT) * fw;

          for (let i = 0; i < 26; i++) {
            const a = (i / 26) * Math.PI * 2 + b * 1.3;
            const px = B.x + Math.cos(a) * radius;
            const py = B.y + Math.sin(a) * radius + burstT * burstT * 30;

            const color =
              B.hue === 12
                ? `rgba(255,120,140,${alpha})`
                : B.hue === 200
                ? `rgba(120,220,255,${alpha})`
                : `rgba(255,225,120,${alpha})`;

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(px, py, 1.8 * (1 - burstT * 0.5), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Текст-признание
        if (grow > 0.95) {
          const textAlpha = clamp((grow - 0.95) / 0.05, 0, 1);
          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `800 ${Math.min(width * 0.052, 34).toFixed(
            1
          )}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
          ctx.fillStyle = `rgba(255,240,220,${0.9 * textAlpha})`;
          ctx.shadowColor = "rgba(255,140,80,0.85)";
          ctx.shadowBlur = 22;
          ctx.fillText("с Новым годом!", cx, height * 0.94);
          ctx.restore();
        }
      }

      // Падающий снег
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 90; i++) {
        const speed = 20 + (i % 5) * 9;
        const sx = ((i * 91.37 + t * 14 + Math.sin(t * 0.6 + i) * 18) % width + width) % width;
        const sy = ((i * 53.19 + t * speed) % height + height) % height;
        const r = 0.9 + (i % 3) * 0.75;
        const alpha = 0.14 + 0.35 * Math.abs(Math.sin(t * 0.7 + i));
        ctx.fillStyle = `rgba(230,245,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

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
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#01050a] cursor-pointer select-none touch-manipulation">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/25">
        {caption}
      </div>
    </main>
  );
}