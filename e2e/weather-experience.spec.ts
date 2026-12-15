import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"
import test from "./fixtures"

const NARROW_VIEWPORT = { width: 320, height: 568 }
const LIVE_WEATHER_TEST_CITY = "San Francisco"

const getThemeToggle = (page: Page) => page.getByTestId("theme-toggle")

test("keeps the complete forecast workspace inside a narrow viewport", async ({
  page,
}) => {
  await page.setViewportSize(NARROW_VIEWPORT)
  await page.addInitScript(() => {
    window.localStorage.setItem("theme", "light")
  })
  await page.goto("/?city=San%20Francisco")

  const workspace = page.getByTestId("weather-workspace")
  const themeToggle = getThemeToggle(page)

  await expect(workspace).toBeVisible()
  await expect(themeToggle).toBeVisible()
  await expect(
    page.getByRole("heading", { name: LIVE_WEATHER_TEST_CITY }),
  ).toBeVisible()

  const temperatures = workspace.locator('dl[aria-label="Temperature"]')
  await expect(temperatures).toBeInViewport({ ratio: 1 })
  await expect(temperatures.getByText("Fahrenheit")).toBeInViewport({
    ratio: 1,
  })
  await expect(temperatures.getByText("Celsius")).toBeInViewport({ ratio: 1 })

  const workspaceBounds = await workspace.boundingBox()
  const themeToggleBounds = await themeToggle.boundingBox()

  if (!workspaceBounds || !themeToggleBounds) {
    throw new Error("Responsive weather controls were not measurable")
  }

  const documentWidth = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  const controlsOverlap = !(
    themeToggleBounds.y + themeToggleBounds.height <= workspaceBounds.y ||
    workspaceBounds.y + workspaceBounds.height <= themeToggleBounds.y ||
    themeToggleBounds.x + themeToggleBounds.width <= workspaceBounds.x ||
    workspaceBounds.x + workspaceBounds.width <= themeToggleBounds.x
  )

  expect(workspaceBounds.x).toBeGreaterThanOrEqual(0)
  expect(workspaceBounds.x + workspaceBounds.width).toBeLessThanOrEqual(
    NARROW_VIEWPORT.width,
  )
  expect(documentWidth.scrollWidth).toBeLessThanOrEqual(
    documentWidth.clientWidth,
  )
  expect(controlsOverlap).toBe(false)
})

test("keeps enlarged forecast labels and values whole while reading a multiword city", async ({
  page,
}) => {
  await page.setViewportSize(NARROW_VIEWPORT)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?city=San%20Francisco")
  const heading = page.getByRole("heading", { name: LIVE_WEATHER_TEST_CITY })
  const toggle = getThemeToggle(page)
  await expect(heading).toBeVisible()
  await expect(toggle).toBeVisible()
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%"
  })

  const temperatures = page.getByLabel("Temperature", { exact: true })
  await temperatures.evaluate((element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  )
  const lineCounts = await temperatures.locator("dt, dd").evaluateAll((nodes) =>
    nodes.map((node) => {
      const range = document.createRange()
      range.selectNodeContents(node)
      return new Set(
        Array.from(range.getClientRects())
          .filter((rect) => rect.width > 0)
          .map((rect) => rect.top),
      ).size
    }),
  )
  expect(lineCounts).toEqual([1, 1, 1, 1])
  await expect(toggle).not.toBeInViewport()
  await toggle.focus()
  await expect(toggle).toBeInViewport({ ratio: 1 })
})

test("renders the weather workspace as a translucent backdrop surface", async ({
  page,
}) => {
  await page.goto("/")

  const workspace = page.getByTestId("weather-workspace")
  await expect(workspace).toBeVisible()

  const visualContract = await workspace.evaluate((element) => {
    const computedStyle = getComputedStyle(element)

    return {
      backdropFilter: computedStyle.backdropFilter,
      backgroundColor: computedStyle.backgroundColor,
      borderRadius: computedStyle.borderRadius,
    }
  })

  expect(visualContract.backdropFilter).toContain("blur")
  expect(visualContract.backgroundColor).not.toBe("rgba(0, 0, 0, 0)")
  expect(visualContract.borderRadius).toBe("32px")
})

test("keeps the workspace static and removes forecast motion when requested", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?city=San%20Francisco")

  await expect(page.getByTestId("weather-workspace")).toHaveCSS(
    "transform",
    "none",
  )
  await expect(page.getByTestId("forecast-transition")).toHaveCSS(
    "transform",
    "none",
  )
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto")
  await expect(page.locator("body")).toHaveCSS("scroll-behavior", "auto")
})
