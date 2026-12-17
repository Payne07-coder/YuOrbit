import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  DEFAULT_YUORBIT_BACKDROP,
  STORAGE_KEY_YUORBIT_BACKDROP,
  YUORBIT_BACKDROP_EVENT,
  cycleYuOrbitBackdrop,
  readYuOrbitBackdrop,
  setYuOrbitBackdrop,
} from "./yuorbit-backdrop"

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute("data-yuorbit-backdrop")
})

describe("yuorbit-backdrop", () => {
  it("falls back to orbit by default and on invalid storage values", () => {
    expect(readYuOrbitBackdrop()).toBe(DEFAULT_YUORBIT_BACKDROP)

    localStorage.setItem(STORAGE_KEY_YUORBIT_BACKDROP, "neon-yellow")
    expect(readYuOrbitBackdrop()).toBe("orbit")
  })

  it("persists selection, sets root attribute, and dispatches change event", () => {
    const listener = vi.fn()
    window.addEventListener(YUORBIT_BACKDROP_EVENT, listener)

    setYuOrbitBackdrop("aurora")

    expect(localStorage.getItem(STORAGE_KEY_YUORBIT_BACKDROP)).toBe("aurora")
    expect(document.documentElement.getAttribute("data-yuorbit-backdrop")).toBe(
      "aurora"
    )
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(YUORBIT_BACKDROP_EVENT, listener)
  })

  it("cycles presets in fixed order orbit -> grid -> aurora -> orbit", () => {
    expect(cycleYuOrbitBackdrop("orbit")).toBe("grid")
    expect(cycleYuOrbitBackdrop("grid")).toBe("aurora")
    expect(cycleYuOrbitBackdrop("aurora")).toBe("orbit")
  })
})
