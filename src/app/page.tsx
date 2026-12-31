"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const GARLAND_COLORS = [
  "#ef4444",
  "#fbbf24",
  "#22c55e",
  "#38bdf8",
  "#f472b6",
];

const SECRET_LINES = [
  "С Новым годом, родная ❤️",
  "Ты — моё самое лучшее событие этого года",
  "Пусть следующий год будет только наш",
  "Я тебя люблю. И ещё раз люблю",
];

export default function HomePage() {
  const [secretOpen, setSecretOpen] = useState(false);
  const [secretIndex, setSecretIndex] = useState(0);

  // Инициализация Telegram Mini App, если открыто внутри Телеги
  useEffect(() => {
    const initTg = () => {
      const tg = (window as any).Telegram?.WebApp;
      if (!tg) return;
      try {
        tg.ready();
        tg.expand();
        tg.setHeaderColor?.("#030611");
        tg.setBackgroundColor?.("#030611");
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

  const nextSecret = () => {
    setSecretIndex((prev) => (prev + 1) % SECRET_LINES.length);
  };

  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-[#030611] text-white antialiased selection:bg-[#ff4d6d] selection:text-white">
      {/* Фоновые свечения */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#2563eb]/20 blur-[130px]" />
        <div className="absolute bottom-0 left-0 h-[360px] w-[360px] rounded-full bg-[#ef4444]/15 blur-[130px]" />
        <div className="absolute right-0 top-1/3 h-[340px] w-[340px] rounded-full bg-[#22c55e]/10 blur-[130px]" />
      </div>

      {/* Снег */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        <style>{`
          @keyframes snowFall {
            0% { transform: translateY(-10vh) translateX(0px) rotate(0deg); }
            50% { transform: translateY(50vh) translateX(14px) rotate(180deg); }
            100% { transform: translateY(110vh) translateX(-12px) rotate(360deg); }
          }
          @keyframes blinkBulb {
            0%, 100% { opacity: 0.95; }
            50% { opacity: 0.45; }
          }
        `}</style>

        {Array.from({ length: 38 }).map((_, i) => {
          const left = (i * 37) % 100;
          const delay = (i % 7) * 1.1;
          const duration = 9 + (i % 6);
          const size = 5 + (i % 4) * 2;
          const opacity = 0.22 + (i % 5) * 0.12;

          return (
            <span
              key={i}
              className="absolute top-0 text-white"
              style={{
                left: `${left}%`,
                fontSize: `${size}px`,
                opacity,
                animation: `snowFall ${duration}s linear ${delay}s infinite`,
                filter: "drop-shadow(0 0 4px rgba(255,255,255,0.55))",
              }}
            >
              ❄
            </span>
          );
        })}
      </div>

      {/* Гирлянда сверху */}
      <div className="relative z-30 border-b border-white/10 bg-[#05070f]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {Array.from({ length: 24 }).map((_, i) => {
              const color = GARLAND_COLORS[i % GARLAND_COLORS.length];
              return (
                <span
                  key={i}
                  className="inline-block h-2 w-2 rounded-full"
                  style={{
                    background: color,
                    boxShadow: `0 0 8px ${color}, 0 0 16px ${color}66`,
                    transform: `translateY(${i % 2 === 0 ? 0 : 2}px)`,
                    animation: `blinkBulb ${2 + (i % 4) * 0.4}s ease-in-out ${i * 0.08}s infinite`,
                  }}
                />
              );
            })}
          </div>

          <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-[0.25em] text-white/45 sm:block">
            Новый год · 2026
          </span>
        </div>
      </div>

      {/* Основной контент */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
        <section className="text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#93c5fd] backdrop-blur-sm sm:text-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
            Секретный сайт для Вики
          </p>

          <h1 className="mx-auto max-w-3xl text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            С Новым годом,{" "}
            <span className="bg-gradient-to-r from-[#ff4d6d] via-[#fb7185] to-[#fbbf24] bg-clip-text text-transparent">
              Вика
            </span>{" "}
            ❤️
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/65 sm:text-lg">
            Ты — моё самое лучшее событие этого года. Здесь спрятаны
            маленькие сюрпризы, которые я сделал для тебя.
          </p>

          {/* Главные вкладки: Цветок и Сердце */}
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            <Link
              href="/flower"
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1f0a16] via-[#0d0d14] to-[#05070f] p-6 text-left transition-all hover:-translate-y-1 hover:border-[#ff4d6d]/50 hover:shadow-[0_0_45px_rgba(255,77,109,0.2)] sm:p-8"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#ff4d6d]/25 bg-[#ff4d6d]/10 text-2xl">
                🌸
              </div>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                Цветок
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/55">
                Распускается из слов «тебя*для*» — нажми и посмотри.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#ff8fa3]">
                открыть <span className="transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>

            <Link
              href="/heart"
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#0a1810] via-[#0d0d14] to-[#05070f] p-6 text-left transition-all hover:-translate-y-1 hover:border-[#22c55e]/50 hover:shadow-[0_0_45px_rgba(34,197,94,0.18)] sm:p-8"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#22c55e]/25 bg-[#22c55e]/10 text-2xl">
                ❤️
              </div>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                Сердце
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/55">
                Собирается по очереди из признаний на разных языках.
              </p>
              <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#86efac]">
                открыть <span className="transition-transform group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </div>

          {/* Дополнительные кнопки: секрет и бот */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setSecretOpen(true);
                nextSecret();
              }}
              className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-4 text-left transition-colors hover:border-[#fbbf24]/45 hover:bg-white/[0.07]"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#fbbf24]">
                  сюрприз
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  Секретное сообщение ✨
                </p>
              </div>
              <span className="text-xl">🔒</span>
            </button>

            <a
              href="https://t.me/lovesvika_bot/heart"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-4 text-left transition-colors hover:border-[#38bdf8]/45 hover:bg-white/[0.07]"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#38bdf8]">
                  telegram
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  Открыть Mini App в боте
                </p>
              </div>
              <span className="text-xl">✈️</span>
            </a>
          </div>

          {secretOpen && (
            <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-[#ff4d6d]/30 bg-[#ff4d6d]/[0.07] px-5 py-4 backdrop-blur-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#ff8fa3]">
                секретное послание
              </p>
              <p className="mt-2 text-lg font-bold text-white">
                {SECRET_LINES[secretIndex]}
              </p>
              <button
                type="button"
                onClick={nextSecret}
                className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-[#ffb3c1] underline underline-offset-4 hover:text-white"
              >
                ещё фраза →
              </button>
            </div>
          )}
        </section>

        {/* Нижний блок с датой/настроением */}
        <footer className="mt-20 border-t border-white/10 pt-6 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/35">
            сделано с любовью · 31 декабря 2026
          </p>
        </footer>
      </div>
    </main>
  );
}