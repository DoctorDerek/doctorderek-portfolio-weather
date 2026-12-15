"use client"

import dynamic from "next/dynamic"
import BackgroundImage from "@/src/components/BackgroundImage"
import WeatherNotices from "@/src/components/WeatherNotices"
import WeatherSearch from "@/src/components/WeatherSearch"
import type { WeatherResult } from "@/src/types/weather"

const ToggleDarkMode = dynamic(
  () => import("@/src/components/ToggleDarkMode"),
  { ssr: false },
)

export default function App({
  initialCity,
  weatherResult,
}: {
  initialCity: string | null
  weatherResult: WeatherResult | null
}) {
  return (
    <>
      <div className="grid h-dvh grid-rows-[minmax(0,1fr)_auto] lg:contents">
        <div
          data-search-viewport=""
          className="relative min-h-0 overflow-y-auto lg:contents"
        >
          <ToggleDarkMode />
          <WeatherSearch
            initialCity={initialCity}
            weatherResult={weatherResult}
          />
        </div>
        <WeatherNotices />
      </div>
      <BackgroundImage />
    </>
  )
}
