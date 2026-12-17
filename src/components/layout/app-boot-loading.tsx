"use client"

import { useId } from "react"
import { usePathname } from "next/navigation"

const TRANSPARENT_ROUTE_PREFIXES = [
  "/pet",
  "/computer-indicator",
  "/computer-marker",
]

function isTransparentRoute(pathname: string): boolean {
  return TRANSPARENT_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

function isMainEntryRoute(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/workspace" ||
    pathname.startsWith("/workspace/")
  )
}

function MiniSingularityMark() {
  const uid = useId().replace(/:/g, "")
  const lensId = `${uid}-boot-lens`
  const diskId = `${uid}-boot-disk`

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-7 w-7 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={lensId} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FFEDD5" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={diskId} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#EA580C" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor="#EA580C" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <g transform="rotate(-20 32 32)">
        <circle
          cx="32"
          cy="32"
          r="14"
          fill="none"
          stroke={`url(#${lensId})`}
          strokeWidth="3.2"
        />
        <circle cx="32" cy="32" r="11.5" fill="#020205" />
        <ellipse cx="32" cy="32" rx="28" ry="2.4" fill={`url(#${diskId})`} />
      </g>
    </svg>
  )
}

export function AppBootLoading() {
  const nextPathname = usePathname()
  const pathname =
    nextPathname ??
    (typeof window !== "undefined" ? window.location.pathname : "")

  if (pathname && isTransparentRoute(pathname)) {
    return null
  }

  if (!pathname || isMainEntryRoute(pathname)) {
    return (
      <div
        className="flex min-h-screen items-center justify-center text-amber-50 select-none"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, #0E101C 0%, #06070D 52%, #020204 100%)",
        }}
      >
        <div className="yuorbit-aura-breathe flex items-center gap-3 px-3 py-2">
          <MiniSingularityMark />
          <span className="bg-gradient-to-r from-amber-100 via-white to-amber-300 bg-clip-text text-sm font-medium tracking-[0.14em] text-transparent">
            YuOrbit
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground select-none">
      <div className="flex items-center gap-2.5 px-2 py-1">
        <MiniSingularityMark />
        <span className="text-sm font-medium tracking-tight">YuOrbit</span>
      </div>
    </div>
  )
}
