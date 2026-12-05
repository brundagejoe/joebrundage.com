"use client"

// Live DialKit controls for the site background gradient (every page). NOT
// mounted: pages must not rely on DialKit. To tune again, render
// <HomeBackgroundTuner /> in app/page.tsx (outside <HomeShell>), then bake the
// values into the --site-bg-* / --site-header-* defaults in
// app/site-chrome.css and unmount it. Defaults here match site-chrome.css.

import { useEffect, useRef } from "react"
import {
  DialRoot,
  useDialKitController,
  type ActionConfig,
  type ColorConfig,
  type DialValue,
  type SelectConfig,
} from "dialkit"
import "dialkit/styles.css"

type Slider = [number, number, number, number]
type Control = Slider | string | boolean | SelectConfig | ColorConfig
type Controls = Record<string, Control>
type WithResets<T extends Controls> = T & {
  [K in keyof T as `${K & string}Reset`]: ActionConfig
}

const slider = (
  value: number,
  min: number,
  max: number,
  step: number
): Slider => [value, min, max, step]

const select = (
  options: SelectConfig["options"],
  value: string
): SelectConfig => ({
  type: "select",
  options,
  default: value,
})

const SHAPE = {
  type: select(["linear", "radial"], "linear"),
  angle: slider(159, 0, 360, 1),
  radialShape: select(["ellipse", "circle"], "ellipse"),
  radialCenter: select(
    [
      "top",
      "center",
      "bottom",
      "top left",
      "top right",
      "bottom left",
      "bottom right",
    ],
    "top"
  ),
  fixedToWindow: true,
}

const color = (value: string): ColorConfig => ({
  type: "color",
  default: value,
})

// Colours, stop positions (% of the gradient) and the midpoint, where the
// blend is halfway between the two colours.
function themeControls(from: string, to: string) {
  return {
    from: color(from),
    to: color(to),
    fromStop: slider(0, 0, 100, 1),
    toStop: slider(100, 0, 100, 1),
    midpoint: slider(50, 1, 99, 1),
  }
}

const LIGHT = {
  ...themeControls("oklch(0.9287 0 0)", "oklch(0.8332 0 0)"),
  fromStop: slider(25, 0, 100, 1),
}
const DARK = themeControls("oklch(0.1512 0 0)", "oklch(0.1974 0 0)")

const HEADER = {
  opacity: slider(1, 0, 1, 0.05),
  blur: slider(0, 0, 30, 1),
}

function withResets<T extends Controls>(controls: T): WithResets<T> {
  const out: Record<string, Control | ActionConfig> = {}
  for (const [key, control] of Object.entries(controls)) {
    out[key] = control
    out[`${key}Reset`] = { type: "action", label: "↺ Reset" }
  }
  return out as WithResets<T>
}

const FOLDERS = { shape: SHAPE, light: LIGHT, dark: DARK, header: HEADER }

const CONFIG = {
  shape: withResets(SHAPE),
  light: withResets(LIGHT),
  dark: withResets(DARK),
  header: withResets(HEADER),
}

function defaultOf(control: Control): DialValue {
  if (Array.isArray(control)) return control[0]
  if (typeof control === "object") return control.default ?? ""
  return control
}

const DEFAULTS: Record<string, DialValue> = Object.fromEntries(
  Object.entries(FOLDERS).flatMap(([folder, controls]) =>
    Object.entries(controls as Controls).map(([key, control]) => [
      `${folder}.${key}`,
      defaultOf(control),
    ])
  )
)

type Theme = {
  from: string
  to: string
  fromStop: number
  toStop: number
  midpoint: number
}

type Shape = {
  type: string
  angle: number
  radialShape: string
  radialCenter: string
}

function gradient(shape: Shape, t: Theme) {
  // The midpoint is a CSS colour hint, placed between the two stops.
  const hint = t.fromStop + ((t.toStop - t.fromStop) * t.midpoint) / 100
  const stops = `${t.from} ${t.fromStop}%, ${hint}%, ${t.to} ${t.toStop}%`
  return shape.type === "radial"
    ? `radial-gradient(${shape.radialShape} at ${shape.radialCenter}, ${stops})`
    : `linear-gradient(${shape.angle}deg, ${stops})`
}

function withOpacity(color: string, opacity: number) {
  return `color-mix(in srgb, ${color} ${Math.round(opacity * 100)}%, transparent)`
}

export function HomeBackgroundTuner() {
  const resetRef = useRef<(path: string) => void>(() => {})
  const dial = useDialKitController("Home background", CONFIG, {
    id: "home-background",
    persist: true,
    onAction: (path) => resetRef.current(path),
  })

  useEffect(() => {
    resetRef.current = (path) => {
      if (!path.endsWith("Reset")) return
      const target = path.slice(0, -"Reset".length)
      if (target in DEFAULTS) dial.setValue(target, DEFAULTS[target])
    }
  }, [dial])

  const { shape, light, dark, header } = dial.values
  const vars: Record<string, string> = {
    "--site-bg-light": gradient(shape, light),
    "--site-bg-dark": gradient(shape, dark),
    "--site-bg-attachment": shape.fixedToWindow ? "fixed" : "scroll",
    "--site-header-bg-light": withOpacity(light.from, header.opacity),
    "--site-header-bg-dark": withOpacity(dark.from, header.opacity),
    "--site-header-blur": `${header.blur}px`,
  }
  const varsKey = JSON.stringify(vars)

  useEffect(() => {
    const parsed: Record<string, string> = JSON.parse(varsKey)
    const root = document.documentElement
    for (const [key, value] of Object.entries(parsed)) {
      root.style.setProperty(key, value)
    }
    return () => {
      for (const key of Object.keys(parsed)) root.style.removeProperty(key)
    }
  }, [varsKey])

  return <DialRoot position="bottom-right" />
}
