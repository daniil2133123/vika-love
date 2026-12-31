"use client";

const COLORS = ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8", "#f472b6"];

export default function PhotoHanger() {
  return (
    <>
      <style>{`
        @keyframes miniGlow {
          0%, 100% { opacity: 1; filter: brightness(1.25); }
          50% { opacity: 0.55; filter: brightness(0.85); }
        }
      `}</style>

    <div className="pointer-events-none absolute -top-6 left-0 right-0 z-30 h-12 select-none overflow-visible">
        {/* Верёвка/провод над фоткой */}
        <svg
          viewBox="0 0 300 50"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path
            d="M0,14 Q150,38 300,14"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="2"
          />
        </svg>

        {/* Прищепка/крепление по центру сверху */}
        <div className="absolute left-1/2 top-0 -translate-x-1/2">
          <div className="h-4 w-1.5 rounded-sm bg-[#d6b48a] shadow-[0_0_6px_rgba(0,0,0,0.6)]" />
          <div className="mx-auto -mt-1 h-2 w-2 rounded-full border border-white/40 bg-[#b88c5a]" />
        </div>

        {/* Лампочки на мини-гирлянде */}
        <div className="absolute inset-x-2 top-2 flex justify-around">
          {Array.from({ length: 7 }).map((_, i) => {
            const c = COLORS[i % COLORS.length];
            const drop = i % 2 === 0 ? 10 : 18;
            return (
              <div key={i} className="flex flex-col items-center">
                <span
                  className="w-px bg-white/30"
                  style={{ height: drop }}
                />
                <span
                  className="block h-2.5 w-2 rounded-b-full rounded-t-sm"
                  style={{
                    background: c,
                    boxShadow: `0 0 8px ${c}, 0 0 16px ${c}88`,
                    animation: `miniGlow ${1.7 + (i % 3) * 0.4}s ease-in-out ${i * 0.15}s infinite`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}