"use client";

const COLORS = ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8", "#f472b6"];

export default function PhotoGarland() {
  return (
    <>
      <style>{`
        @keyframes bulbGlow {
          0%, 100% { opacity: 1; filter: brightness(1.25); }
          50% { opacity: 0.55; filter: brightness(0.85); }
        }
      `}</style>

      <div className="pointer-events-none relative mx-auto mb-4 w-full max-w-4xl px-2">
        {/* провод */}
        <svg
          viewBox="0 0 1000 90"
          className="h-16 w-full sm:h-20"
          preserveAspectRatio="none"
        >
          <path
            d="M0,18 Q250,58 500,30 T1000,18"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="2"
          />
        </svg>

        {/* лампочки */}
        <div className="absolute inset-x-0 top-3 flex justify-around px-3 sm:top-4">
          {Array.from({ length: 16 }).map((_, i) => {
            const color = COLORS[i % COLORS.length];
            const drop = i % 2 === 0 ? 8 : 18;
            const delay = i * 0.18;

            return (
              <div
                key={i}
                className="flex flex-col items-center"
                style={{ transform: `translateY(${drop}px)` }}
              >
                <span
                  className="h-1.5 w-px bg-white/25"
                  style={{ height: drop }}
                />
                <span
                  className="block h-3 w-2.5 rounded-b-full rounded-t-sm sm:h-3.5 sm:w-3"
                  style={{
                    background: color,
                    boxShadow: `0 0 10px ${color}, 0 0 22px ${color}88`,
                    animation: `bulbGlow ${1.8 + (i % 3) * 0.5}s ease-in-out ${delay}s infinite`,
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