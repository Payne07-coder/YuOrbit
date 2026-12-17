"use client"

import { useSyncExternalStore } from "react"
import { Grid3x3, Orbit, Sparkles } from "lucide-react"
import {
  YUORBIT_BACKDROP_LABELS,
  useYuOrbitBackdrop,
  type YuOrbitBackdropPreset,
} from "@/lib/yuorbit-backdrop"
import { cn } from "@/lib/utils"

function subscribeNoop() {
  return () => {}
}

function getClientIsZh(): boolean {
  if (typeof document === "undefined") return false
  const lang = (
    document.documentElement.lang ||
    navigator.language ||
    ""
  ).toLowerCase()
  return lang.startsWith("zh")
}

function BackdropIcon({ preset }: { preset: YuOrbitBackdropPreset }) {
  switch (preset) {
    case "orbit":
      return (
        <Orbit aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
      )
    case "grid":
      return (
        <Grid3x3
          aria-hidden="true"
          className="size-3.5 shrink-0 text-primary"
        />
      )
    case "aurora":
      return (
        <Sparkles
          aria-hidden="true"
          className="size-3.5 shrink-0 text-primary"
        />
      )
  }
}

export function StatusBarBackdrop({ compact = false }: { compact?: boolean }) {
  const { preset, cyclePreset } = useYuOrbitBackdrop()
  const isZh = useSyncExternalStore(subscribeNoop, getClientIsZh, () => false)

  const label = YUORBIT_BACKDROP_LABELS[preset][isZh ? "zh" : "en"]
  const title = isZh
    ? `背景氛围：${label}（点击切换）`
    : `Backdrop: ${label} (click to switch)`

  return (
    <button
      type="button"
      data-testid="yuorbit-backdrop-toggle"
      data-preset={preset}
      onClick={cyclePreset}
      title={title}
      aria-label={title}
      className={cn(
        "inline-flex h-5.5 cursor-pointer items-center gap-1.5 rounded-full border border-border/60 bg-background/60 text-[11px] font-medium text-muted-foreground transition-all duration-150 hover:border-border hover:bg-muted/70 hover:text-foreground active:scale-95",
        compact ? "px-1.5" : "px-2"
      )}
    >
      <BackdropIcon preset={preset} />
      {!compact ? <span className="leading-none">{label}</span> : null}
    </button>
  )
}
