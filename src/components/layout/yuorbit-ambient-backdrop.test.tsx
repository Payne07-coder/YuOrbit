import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import { YuOrbitAmbientBackdrop } from "./yuorbit-ambient-backdrop"
import { StatusBarBackdrop } from "./status-bar-backdrop"

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute("data-yuorbit-backdrop")
})

describe("YuOrbitAmbientBackdrop + StatusBarBackdrop", () => {
  it("renders hero/subtle intensity and switches across all 3 presets without blur filters", () => {
    const { container, rerender } = render(
      <>
        <YuOrbitAmbientBackdrop intensity="hero" />
        <StatusBarBackdrop />
      </>
    )

    const backdrop = screen.getByTestId("yuorbit-ambient-backdrop")
    const toggle = screen.getByTestId("yuorbit-backdrop-toggle")

    expect(backdrop).toHaveAttribute("data-preset", "orbit")
    expect(backdrop).toHaveAttribute("data-intensity", "hero")
    expect(container.querySelector("feGaussianBlur")).toBeNull()

    fireEvent.click(toggle)
    expect(backdrop).toHaveAttribute("data-preset", "grid")
    expect(container.querySelector("feGaussianBlur")).toBeNull()

    fireEvent.click(toggle)
    expect(backdrop).toHaveAttribute("data-preset", "aurora")
    expect(container.querySelector("feGaussianBlur")).toBeNull()

    fireEvent.click(toggle)
    expect(backdrop).toHaveAttribute("data-preset", "orbit")

    rerender(
      <>
        <YuOrbitAmbientBackdrop intensity="subtle" />
        <StatusBarBackdrop />
      </>
    )
    expect(backdrop).toHaveAttribute("data-intensity", "subtle")
  })
})
