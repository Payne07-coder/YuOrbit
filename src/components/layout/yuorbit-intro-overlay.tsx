"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"

export const YUORBIT_INTRO_STORAGE_KEY = "yuorbit_intro_played_v1"
export const YUORBIT_INTRO_REPLAY_EVENT = "yuorbit:replay-intro"

const INTRO_DURATION_MS = 2250
const INTRO_REDUCED_DURATION_MS = 500
const NORMAL_EXIT_MS = 420
const SKIP_SETTLE_MS = 90
const SKIP_EXIT_MS = 240

type IntroPhase = "hidden" | "playing" | "exiting"

interface StarPoint {
  cx: number
  cy: number
  r: number
  bright?: boolean
}

const STAR_LAYER_A: readonly StarPoint[] = [
  { cx: 120, cy: 108, r: 1.4 },
  { cx: 364, cy: 130, r: 1.3 },
  { cx: 742, cy: 146, r: 1.5 },
  { cx: 992, cy: 196, r: 1.1 },
  { cx: 86, cy: 482, r: 1.5 },
  { cx: 198, cy: 618, r: 1.2 },
  { cx: 702, cy: 682, r: 1.3 },
  { cx: 794, cy: 236, r: 3.1, bright: true },
]

const STAR_LAYER_B: readonly StarPoint[] = [
  { cx: 235, cy: 84, r: 1.1 },
  { cx: 610, cy: 96, r: 1.2 },
  { cx: 888, cy: 118, r: 1.3 },
  { cx: 162, cy: 298, r: 1.2 },
  { cx: 944, cy: 432, r: 1.4 },
  { cx: 342, cy: 696, r: 1.4 },
  { cx: 866, cy: 610, r: 1.5 },
  { cx: 264, cy: 454, r: 1.3 },
]

interface ClickRipple {
  id: number
  x: number
  y: number
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function markIntroPlayed(): void {
  try {
    sessionStorage.setItem(YUORBIT_INTRO_STORAGE_KEY, "1")
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function YuOrbitIntroOverlay() {
  const uid = useId().replace(/:/g, "")
  const [phase, setPhase] = useState<IntroPhase>("hidden")
  const [skipping, setSkipping] = useState(false)
  const [runId, setRunId] = useState(0)
  const [ripple, setRipple] = useState<ClickRipple | null>(null)

  const playTimerRef = useRef<number | null>(null)
  const exitTimerRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)

  const clearTimers = useCallback(() => {
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current)
      playTimerRef.current = null
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
  }, [])

  const startIntro = useCallback(() => {
    clearTimers()
    const reduced = prefersReducedMotion()
    setSkipping(false)
    setRipple(null)
    setRunId((prev) => prev + 1)
    setPhase("playing")

    const duration = reduced ? INTRO_REDUCED_DURATION_MS : INTRO_DURATION_MS
    playTimerRef.current = window.setTimeout(() => {
      markIntroPlayed()
      setPhase("exiting")
      exitTimerRef.current = window.setTimeout(() => {
        setPhase("hidden")
      }, NORMAL_EXIT_MS)
    }, duration)
  }, [clearTimers])

  const dismissIntro = useCallback(
    (clientX?: number, clientY?: number) => {
      if (phase !== "playing" || skipping) return
      clearTimers()
      markIntroPlayed()
      setSkipping(true)

      const beginExit = () => {
        setPhase("exiting")
        exitTimerRef.current = window.setTimeout(() => {
          setPhase("hidden")
        }, SKIP_EXIT_MS)
      }

      if (typeof clientX === "number" && typeof clientY === "number") {
        setRipple({ id: Date.now(), x: clientX, y: clientY })
        settleTimerRef.current = window.setTimeout(beginExit, SKIP_SETTLE_MS)
      } else {
        beginExit()
      }
    },
    [clearTimers, phase, skipping]
  )

  useEffect(() => {
    let alreadyPlayed = false
    try {
      alreadyPlayed = sessionStorage.getItem(YUORBIT_INTRO_STORAGE_KEY) === "1"
    } catch {
      alreadyPlayed = false
    }

    let initialFrame: number | null = null
    if (!alreadyPlayed) {
      initialFrame = window.requestAnimationFrame(() => {
        initialFrame = null
        startIntro()
      })
    }

    const handleReplay = () => {
      startIntro()
    }
    window.addEventListener(YUORBIT_INTRO_REPLAY_EVENT, handleReplay)

    return () => {
      if (initialFrame !== null) {
        window.cancelAnimationFrame(initialFrame)
      }
      window.removeEventListener(YUORBIT_INTRO_REPLAY_EVENT, handleReplay)
      clearTimers()
    }
  }, [clearTimers, startIntro])

  useEffect(() => {
    if (phase !== "playing") return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault()
        dismissIntro()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [dismissIntro, phase])

  if (phase === "hidden") {
    return null
  }

  const nebulaGradId = `${uid}-nebula`
  const lensGradId = `${uid}-lens`
  const haloGradId = `${uid}-halo`
  const diskGradId = `${uid}-disk`
  const beamGlowGradId = `${uid}-beam-glow`
  const orbitGradId = `${uid}-orbit`
  const starGlowId = `${uid}-star-glow`
  const frontClipId = `${uid}-front-clip`

  const overlayExitClass =
    phase === "exiting"
      ? skipping
        ? "yuorbit-overlay-exit-skip pointer-events-none"
        : "yuorbit-overlay-exit-normal pointer-events-none"
      : ""

  return (
    <div
      key={runId}
      data-testid="yuorbit-intro-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="YuOrbit 启动过场动画"
      onClick={(e) => dismissIntro(e.clientX, e.clientY)}
      className={`yuorbit-gpu-layer fixed inset-0 z-[9999] flex cursor-pointer flex-col items-center justify-center overflow-hidden select-none ${overlayExitClass}`}
      style={{
        background:
          "radial-gradient(circle at 50% 48%, #0E101C 0%, #06070D 52%, #020204 100%)",
      }}
    >
      {/* Ambient warm nebula breathing glow (pure GPU scale + opacity) */}
      <div
        aria-hidden="true"
        className="yuorbit-aura-breathe pointer-events-none absolute h-[min(560px,92vw)] w-[min(560px,92vw)] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 143, 63, 0.24) 0%, rgba(154, 52, 18, 0.11) 42%, rgba(2, 2, 4, 0) 72%)",
        }}
      />

      {/* Two static starfield SVG layers alternating opacity only */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1080 760"
        preserveAspectRatio="xMidYMid slice"
        className="yuorbit-stars-a pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id={starGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7DF" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#FDE68A" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
        </defs>
        {STAR_LAYER_A.map((star, idx) =>
          star.bright ? (
            <g key={idx}>
              <circle
                cx={star.cx}
                cy={star.cy}
                r="14"
                fill={`url(#${starGlowId})`}
              />
              <circle cx={star.cx} cy={star.cy} r={star.r} fill="#FFFFFF" />
            </g>
          ) : (
            <circle
              key={idx}
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              fill="#E2E8F0"
            />
          )
        )}
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 1080 760"
        preserveAspectRatio="xMidYMid slice"
        className="yuorbit-stars-b pointer-events-none absolute inset-0 h-full w-full"
      >
        {STAR_LAYER_B.map((star, idx) => (
          <circle
            key={idx}
            cx={star.cx}
            cy={star.cy}
            r={star.r}
            fill="#E2E8F0"
          />
        ))}
      </svg>

      {/* Centerpiece: Gargantua D3 Singularity — separate composited layers */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6">
        <div className="relative flex w-[min(228px,54vw)] aspect-square items-center justify-center">
          {/* Gravitational ripple wave */}
          <div
            aria-hidden="true"
            className="yuorbit-gpu-layer yuorbit-ripple-wave pointer-events-none absolute inset-4 rounded-full border border-amber-300/40"
          />

          {/* Layer 1: Outer dashed trajectory ring */}
          <svg
            viewBox="0 0 512 512"
            aria-hidden="true"
            className="yuorbit-gpu-layer yuorbit-orbit-outer pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient
                id={orbitGradId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#FB923C" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0.58" />
              </linearGradient>
            </defs>
            <circle
              cx="256"
              cy="256"
              r="224"
              fill="none"
              stroke={`url(#${orbitGradId})`}
              strokeWidth="1.5"
              strokeDasharray="6 8"
            />
          </svg>

          {/* Layer 2: Inner orbital ring + companion star */}
          <svg
            viewBox="0 0 512 512"
            aria-hidden="true"
            className="yuorbit-gpu-layer yuorbit-orbit-inner pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <circle
              cx="256"
              cy="256"
              r="176"
              fill="none"
              stroke="#FDBA74"
              strokeOpacity="0.34"
              strokeWidth="1.4"
            />
            <circle cx="392" cy="118" r="14" fill="#FFF7DF" opacity="0.22" />
            <circle cx="392" cy="118" r="7" fill="#FFF7DF" opacity="0.55" />
            <circle cx="392" cy="118" r="4" fill="#FFFFFF" />
          </svg>

          {/* Layer 3: Singularity core + pre-baked gradient lensing halo (0 blur filters) */}
          <svg
            viewBox="0 0 512 512"
            aria-hidden="true"
            className="yuorbit-gpu-layer yuorbit-core-in pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <radialGradient id={nebulaGradId} cx="50%" cy="51%" r="50%">
                <stop offset="0%" stopColor="#FF8F3F" stopOpacity="0.44" />
                <stop offset="48%" stopColor="#9A3412" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#020204" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={haloGradId} cx="50%" cy="50%" r="50%">
                <stop offset="56%" stopColor="#EA580C" stopOpacity="0" />
                <stop offset="68%" stopColor="#F59E0B" stopOpacity="0.48" />
                <stop offset="76%" stopColor="#FFEDD5" stopOpacity="0.92" />
                <stop offset="84%" stopColor="#FB923C" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
              </radialGradient>
              <linearGradient
                id={lensGradId}
                x1="15%"
                y1="0%"
                x2="85%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FFEDD5" />
                <stop offset="35%" stopColor="#F59E0B" />
                <stop offset="68%" stopColor="#FFFBEB" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>

            <circle cx="256" cy="260" r="240" fill={`url(#${nebulaGradId})`} />
            <circle cx="256" cy="260" r="146" fill={`url(#${haloGradId})`} />
            <circle
              cx="256"
              cy="260"
              r="107"
              fill="none"
              stroke={`url(#${lensGradId})`}
              strokeWidth="12"
              opacity="0.9"
            />
            <circle
              cx="256"
              cy="260"
              r="103"
              fill="none"
              stroke="#FFFBEB"
              strokeWidth="3.8"
            />
            <circle cx="256" cy="260" r="94" fill="#020205" />
          </svg>

          {/* Layer 4: Tilted equatorial accretion beam sweeping across */}
          <svg
            viewBox="0 0 512 512"
            aria-hidden="true"
            className="yuorbit-gpu-layer yuorbit-beam-sweep pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <linearGradient
                id={diskGradId}
                x1="0%"
                y1="50%"
                x2="100%"
                y2="50%"
              >
                <stop offset="0%" stopColor="#EA580C" stopOpacity="0.04" />
                <stop offset="26%" stopColor="#FDBA74" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="74%" stopColor="#FB923C" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#EA580C" stopOpacity="0.04" />
              </linearGradient>
              <linearGradient
                id={beamGlowGradId}
                x1="0%"
                y1="50%"
                x2="100%"
                y2="50%"
              >
                <stop offset="0%" stopColor="#EA580C" stopOpacity="0" />
                <stop offset="30%" stopColor="#FB923C" stopOpacity="0.28" />
                <stop offset="50%" stopColor="#FFEDD5" stopOpacity="0.5" />
                <stop offset="70%" stopColor="#FB923C" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
              </linearGradient>
              <clipPath id={frontClipId}>
                <rect x="0" y="259.5" width="512" height="252.5" />
              </clipPath>
            </defs>

            <ellipse
              cx="256"
              cy="260"
              rx="238"
              ry="24"
              fill={`url(#${beamGlowGradId})`}
            />
            <ellipse
              cx="256"
              cy="260"
              rx="224"
              ry="9.5"
              fill={`url(#${diskGradId})`}
            />
            <ellipse cx="256" cy="260" rx="206" ry="4" fill="#FFFFFF" />
            <g clipPath={`url(#${frontClipId})`} opacity="0.48">
              <ellipse
                cx="256"
                cy="260"
                rx="208"
                ry="38"
                fill="none"
                stroke={`url(#${diskGradId})`}
                strokeWidth="3"
              />
            </g>
          </svg>
        </div>

        {/* Wordmark & subtitle — pure transform + opacity */}
        <div className="mt-5 text-center">
          <div className="yuorbit-gpu-layer yuorbit-wordmark-in bg-gradient-to-r from-amber-100 via-white to-amber-300 bg-clip-text text-3xl font-semibold tracking-[0.16em] text-transparent sm:text-4xl">
            YuOrbit
          </div>
          <p className="yuorbit-gpu-layer yuorbit-subtitle-in mt-2 text-[11px] font-medium tracking-[0.28em] text-amber-100/75 uppercase">
            MULTI-AGENT ORBITAL WORKBENCH
          </p>
        </div>
      </div>

      {/* Click ripple feedback */}
      {ripple && (
        <span
          key={ripple.id}
          aria-hidden="true"
          className="yuorbit-click-ripple pointer-events-none fixed h-20 w-20 rounded-full border border-amber-300/85 bg-amber-300/20"
          style={{ left: ripple.x, top: ripple.y }}
        />
      )}

      {/* Skip capsule button — no backdrop-blur */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          dismissIntro(e.clientX, e.clientY)
        }}
        className="yuorbit-gpu-layer yuorbit-skip-in absolute bottom-7 z-20 rounded-full border border-amber-200/25 bg-[#0e101c]/85 px-4 py-1.5 text-xs tracking-wide text-amber-100/80 transition-colors transition-transform duration-150 hover:border-amber-200/50 hover:bg-[#191d32] hover:text-amber-50 active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-300/60 focus-visible:outline-none"
      >
        点击任意处或按 Esc 跳过
      </button>
    </div>
  )
}
