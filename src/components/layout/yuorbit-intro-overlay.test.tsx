import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import {
  YUORBIT_INTRO_REPLAY_EVENT,
  YUORBIT_INTRO_STORAGE_KEY,
  YuOrbitIntroOverlay,
} from "./yuorbit-intro-overlay"

describe("YuOrbitIntroOverlay", () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it("renders intro overlay on cold start when sessionStorage is empty", async () => {
    render(<YuOrbitIntroOverlay />)

    expect(
      await screen.findByTestId("yuorbit-intro-overlay")
    ).toBeInTheDocument()
    expect(screen.getByText("YuOrbit")).toBeInTheDocument()
    expect(screen.getByText("点击任意处或按 Esc 跳过")).toBeInTheDocument()
  })

  it("skips on overlay click and persists played flag to sessionStorage", async () => {
    render(<YuOrbitIntroOverlay />)

    const overlay = await screen.findByTestId("yuorbit-intro-overlay")
    fireEvent.click(overlay, { clientX: 120, clientY: 160 })

    expect(sessionStorage.getItem(YUORBIT_INTRO_STORAGE_KEY)).toBe("1")

    await waitFor(
      () => {
        expect(
          screen.queryByTestId("yuorbit-intro-overlay")
        ).not.toBeInTheDocument()
      },
      { timeout: 2500 }
    )
  })

  it("skips on Escape key press and persists played flag", async () => {
    render(<YuOrbitIntroOverlay />)

    expect(
      await screen.findByTestId("yuorbit-intro-overlay")
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: "Escape" })
    expect(sessionStorage.getItem(YUORBIT_INTRO_STORAGE_KEY)).toBe("1")

    await waitFor(
      () => {
        expect(
          screen.queryByTestId("yuorbit-intro-overlay")
        ).not.toBeInTheDocument()
      },
      { timeout: 2500 }
    )
  })

  it("does not render when already played in this session, and replays on custom event", async () => {
    sessionStorage.setItem(YUORBIT_INTRO_STORAGE_KEY, "1")
    render(<YuOrbitIntroOverlay />)

    expect(
      screen.queryByTestId("yuorbit-intro-overlay")
    ).not.toBeInTheDocument()

    act(() => {
      window.dispatchEvent(new Event(YUORBIT_INTRO_REPLAY_EVENT))
    })

    await waitFor(() => {
      expect(screen.getByTestId("yuorbit-intro-overlay")).toBeInTheDocument()
    })
  })
})
