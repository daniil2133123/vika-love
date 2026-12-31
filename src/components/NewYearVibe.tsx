"use client";

import Link from "next/link";

const COLORS = ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8", "#f472b6"];

export default function NewYearVibe() {
  return (
    <>
      <style>{`
        @keyframes snowFall {
          0% { transform: translateY(-10vh) translateX(0) rotate(0deg); }
          50% { transform: translateY(50vh) translateX(14px) rotate(180deg); }
          100% { transform: translateY(110vh) translateX(-12px) rotate(360deg); }
        }
        @keyframes blinkBulb {
          0%, 100% { opacity: 0.95; }
          50% { opacity: 0.45; }
        }
      `}</style>

      {/* Гирлянда сверху */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center gap-1.5 bg-gradient-to-b from-black/60 to-transparent px-2 py-1.5">
        {Array.from({ length: 28 }).map((_, i) => {
          const c = COLORS[i % COLORS.length];
          return (
            <span
              key={i}
              className="inline-block h-2 w-2 rounded-full"
              style={{
                background: c,
                boxShadow: `0 0 8px ${c}, 0 0 14px ${c}66`,
                transform: `translateY(${i % 2 === 0 ? 0 : 2}px)`,
                animation: `blinkBulb ${2 + (i % 4) * 0.4}s ease-in-out ${i * 0.07}s infinite`,
              }}
            />
          );
        })}
      </div>

      {/* Снег */}
      <div className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
        {Array.from({ length: 32 }).map((_, i) => (
          <span
            key={i}
            className="absolute top-0 text-white/70"
            style={{
              left: `${(i * 37) % 100}%`,
              fontSize: 6 + (i % 4) * 2,
              opacity: 0.25 + (i % 5) * 0.1,
              animation: `snowFall ${9 + (i % 6)}s linear ${(i % 7) * 1.1}s infinite`,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {/* Маленькие кнопки-вкладки, не ломают старый экран */}
      <div className="fixed bottom-4 right-4 z-[65] flex flex-col gap-2">
        <Link
          href="/flower"
          className="rounded-full border border-white/15 bg-black/75 px-4 py-2 font-mono text-xs font-bold text-white backdrop-blur-md transition hover:border-pink-400/60 hover:bg-pink-500/15"
        >
          🌸 Цветок
        </Link>
        <Link
          href="/heart"
          className="rounded-full border border-white/15 bg-black/75 px-4 py-2 font-mono text-xs font-bold text-white backdrop-blur-md transition hover:border-red-400/60 hover:bg-red-500/15"
        >
          ❤️ Сердце
        </Link>
      </div>
    </>
  );
}