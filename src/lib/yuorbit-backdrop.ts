"use client"

import { useCallback, useEffect, useSyncExternalStore } from "react"
import { STORAGE_KEY_YUORBIT_BACKDROP } from "./appearance-script"

export { STORAGE_KEY_YUORBIT_BACKDROP }

export const YUORBIT_BACKDROP_PRESETS = ["orbit", "grid", "aurora"] as const

export type YuOrbitBackdropPreset = (typeof YUORBIT_BACKDROP_PRESETS)[number]

export const DEFAULT_YUORBIT_BACKDROP: YuOrbitBackdropPreset = "orbit"

export const YUORBIT_BACKDROP_EVENT = "yuorbit:backdrop-change"

export const YUORBIT_BACKDROP_LABELS: Record<
  YuOrbitBackdropPreset,
  { zh: string; en: string }
> = {
  orbit: { zh: "深空星轨", en: "Star Orbit" },
  grid: { zh: "精密点阵", en: "Precision Grid" },
  aurora: { zh: "极光深空", en: "Deep Aurora" },
}

export function isYuOrbitBackdropPreset(
  value: unknown
): value is YuOrbitBackdropPreset {
  return (
    typeof value === "string" &&
    (YUORBIT_BACKDROP_PRESETS as readonly string[]).includes(value)
  )
}

export function readYuOrbitBackdrop(): YuOrbitBackdropPreset {
  if (typeof window === "undefined") return DEFAULT_YUORBIT_BACKDROP
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_YUORBIT_BACKDROP)
    return isYuOrbitBackdropPreset(raw) ? raw : DEFAULT_YUORBIT_BACKDROP
  } catch {
    return DEFAULT_YUORBIT_BACKDROP
  }
}

export function applyYuOrbitBackdropAttr(preset: YuOrbitBackdropPreset): void {
  if (typeof document === "undefined") return
  document.documentElement.setAttribute("data-yuorbit-backdrop", preset)
}

export function setYuOrbitBackdrop(preset: YuOrbitBackdropPreset): void {
  const normalized = isYuOrbitBackdropPreset(preset)
    ? preset
    : DEFAULT_YUORBIT_BACKDROP
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY_YUORBIT_BACKDROP, normalized)
    } catch {
      // Ignore storage failures in restricted WebViews.
    }
    applyYuOrbitBackdropAttr(normalized)
    window.dispatchEvent(
      new CustomEvent<YuOrbitBackdropPreset>(YUORBIT_BACKDROP_EVENT, {
        detail: normalized,
      })
    )
  }
}

export function cycleYuOrbitBackdrop(
  current: YuOrbitBackdropPreset
): YuOrbitBackdropPreset {
  const index = YUORBIT_BACKDROP_PRESETS.indexOf(current)
  const nextIndex =
    index >= 0 ? (index + 1) % YUORBIT_BACKDROP_PRESETS.length : 0
  return YUORBIT_BACKDROP_PRESETS[nextIndex]
}

function subscribeYuOrbitBackdrop(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const onCustom = () => callback()
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === STORAGE_KEY_YUORBIT_BACKDROP
    ) {
      callback()
    }
  }
  window.addEventListener(YUORBIT_BACKDROP_EVENT, onCustom)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(YUORBIT_BACKDROP_EVENT, onCustom)
    window.removeEventListener("storage", onStorage)
  }
}

export function useYuOrbitBackdrop() {
  const preset = useSyncExternalStore(
    subscribeYuOrbitBackdrop,
    readYuOrbitBackdrop,
    () => DEFAULT_YUORBIT_BACKDROP
  )

  useEffect(() => {
    applyYuOrbitBackdropAttr(preset)
  }, [preset])

  const setPreset = useCallback((next: YuOrbitBackdropPreset) => {
    setYuOrbitBackdrop(next)
  }, [])

  const cyclePreset = useCallback(() => {
    const next = cycleYuOrbitBackdrop(readYuOrbitBackdrop())
    setYuOrbitBackdrop(next)
    return next
  }, [])

  return { preset, setPreset, cyclePreset }
}
