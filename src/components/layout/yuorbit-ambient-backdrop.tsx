"use client"

import { useYuOrbitBackdrop } from "@/lib/yuorbit-backdrop"
import { cn } from "@/lib/utils"

interface YuOrbitAmbientBackdropProps {
  intensity?: "hero" | "subtle"
  className?: string
}

const ORBIT_STARS: ReadonlyArray<{
  cx: number
  cy: number
  r: number
  opacity: number
  accent?: boolean
}> = [
  { cx: 148, cy: 112, r: 1.4, opacity: 0.52 },
  { cx: 236, cy: 74, r: 1.1, opacity: 0.38 },
  { cx: 344, cy: 144, r: 1.3, opacity: 0.42 },
  { cx: 452, cy: 62, r: 1.5, opacity: 0.56, accent: true },
  { cx: 742, cy: 58, r: 1.2, opacity: 0.46 },
  { cx: 868, cy: 108, r: 1.6, opacity: 0.6, accent: true },
  { cx: 992, cy: 84, r: 1.1, opacity: 0.4 },
  { cx: 1088, cy: 162, r: 1.5, opacity: 0.5 },
  { cx: 114, cy: 278, r: 1.2, opacity: 0.34 },
  { cx: 196, cy: 492, r: 1.4, opacity: 0.44 },
  { cx: 294, cy: 584, r: 1.1, opacity: 0.36, accent: true },
  { cx: 432, cy: 626, r: 1.3, opacity: 0.4 },
  { cx: 786, cy: 618, r: 1.4, opacity: 0.45 },
  { cx: 912, cy: 564, r: 1.2, opacity: 0.38 },
  { cx: 1024, cy: 486, r: 1.6, opacity: 0.55, accent: true },
  { cx: 1106, cy: 368, r: 1.2, opacity: 0.35 },
  { cx: 92, cy: 598, r: 1.1, opacity: 0.32 },
  { cx: 1128, cy: 628, r: 1.3, opacity: 0.42 },
]

export function YuOrbitAmbientBackdrop({
  intensity = "subtle",
  className,
}: YuOrbitAmbientBackdropProps) {
  const { preset } = useYuOrbitBackdrop()

  return (
    <div
      aria-hidden="true"
      data-testid="yuorbit-ambient-backdrop"
      data-preset={preset}
      data-intensity={intensity}
      className={cn(
        "yuorbit-ambient-backdrop pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden",
        className
      )}
    >
      <div className="yuorbit-backdrop-wash absolute inset-0" />

      {preset === "orbit" ? (
        <>
          <div className="yuorbit-backdrop-breathe-wrap absolute inset-0">
            <div className="yuorbit-backdrop-orbit-glow absolute inset-0" />
          </div>
          <svg
            viewBox="0 0 1200 720"
            preserveAspectRatio="xMidYMid slice"
            className="yuorbit-backdrop-detail absolute inset-0 h-full w-full"
          >
            <defs>
              <linearGradient
                id="yuorbit-orbit-stroke-main"
                x1="12%"
                y1="20%"
                x2="88%"
                y2="82%"
              >
                <stop
                  offset="0%"
                  stopColor="var(--yuorbit-orbit-ink)"
                  stopOpacity="0.18"
                />
                <stop
                  offset="48%"
                  stopColor="var(--yuorbit-orbit-accent)"
                  stopOpacity="0.82"
                />
                <stop
                  offset="100%"
                  stopColor="var(--yuorbit-orbit-ink)"
                  stopOpacity="0.16"
                />
              </linearGradient>
              <linearGradient
                id="yuorbit-orbit-stroke-sub"
                x1="85%"
                y1="15%"
                x2="18%"
                y2="85%"
              >
                <stop
                  offset="0%"
                  stopColor="var(--yuorbit-orbit-ink)"
                  stopOpacity="0.12"
                />
                <stop
                  offset="55%"
                  stopColor="var(--yuorbit-orbit-ink)"
                  stopOpacity="0.65"
                />
                <stop
                  offset="100%"
                  stopColor="var(--yuorbit-orbit-accent)"
                  stopOpacity="0.2"
                />
              </linearGradient>
            </defs>

            <path
              d="M 160 66 Q 600 -18 1040 66"
              fill="none"
              stroke="url(#yuorbit-orbit-stroke-main)"
              strokeWidth="1"
              strokeOpacity="0.45"
            />

            <g transform="rotate(-11 600 340)" fill="none">
              <ellipse
                cx="600"
                cy="340"
                rx="540"
                ry="170"
                stroke="url(#yuorbit-orbit-stroke-main)"
                strokeWidth="1.15"
                strokeOpacity="0.68"
              />
              <ellipse
                cx="600"
                cy="340"
                rx="410"
                ry="122"
                stroke="url(#yuorbit-orbit-stroke-sub)"
                strokeWidth="1"
                strokeDasharray="4 8"
                strokeOpacity="0.58"
              />
              <ellipse
                cx="600"
                cy="340"
                rx="270"
                ry="76"
                stroke="var(--yuorbit-orbit-ink)"
                strokeWidth="0.9"
                strokeOpacity="0.46"
              />

              <circle
                cx="132"
                cy="245"
                r="3.2"
                fill="var(--yuorbit-orbit-accent)"
                fillOpacity="0.9"
              />
              <circle
                cx="1044"
                cy="444"
                r="2.6"
                fill="var(--yuorbit-orbit-ink)"
                fillOpacity="0.75"
              />
              <circle
                cx="352"
                cy="244"
                r="2.4"
                fill="var(--yuorbit-orbit-accent)"
                fillOpacity="0.82"
              />
              <circle
                cx="816"
                cy="426"
                r="2.1"
                fill="var(--yuorbit-orbit-ink)"
                fillOpacity="0.68"
              />
            </g>

            {ORBIT_STARS.map((star, index) => (
              <circle
                key={index}
                cx={star.cx}
                cy={star.cy}
                r={star.r}
                fill={
                  star.accent
                    ? "var(--yuorbit-orbit-accent)"
                    : "var(--yuorbit-orbit-ink)"
                }
                fillOpacity={star.opacity}
              />
            ))}
          </svg>
        </>
      ) : null}

      {preset === "grid" ? (
        <>
          <div className="yuorbit-backdrop-detail yuorbit-backdrop-grid-dots absolute inset-0" />
          <div className="yuorbit-backdrop-detail yuorbit-backdrop-grid-axes absolute inset-0" />
          <div className="yuorbit-backdrop-breathe-wrap absolute inset-0">
            <div className="yuorbit-backdrop-grid-glow absolute inset-0" />
          </div>
        </>
      ) : null}

      {preset === "aurora" ? (
        <>
          <div className="yuorbit-backdrop-detail yuorbit-backdrop-aurora-veil absolute inset-0" />
          <div className="yuorbit-backdrop-breathe-wrap absolute inset-0">
            <div className="yuorbit-backdrop-aurora-a absolute inset-[-12%]" />
            <div className="yuorbit-backdrop-aurora-b absolute inset-[-12%]" />
          </div>
        </>
      ) : null}
    </div>
  )
}
