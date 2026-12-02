"use client"

import * as React from "react"
import type { CalibrationResult, SkepticalChartPoint } from "bayes-ab"

import {
  areaPath,
  linePath,
  makeScale,
  niceTicks,
  round,
  signedPercent,
  type Point,
} from "@/shared/lib/plot"

import type {
  BridgeScenario,
  LiftDensityPoint,
  PosteriorPoint,
  SensitivityRow,
} from "./model"

export function LiftDistributionFigure({
  points,
  median,
  intervalLower,
  intervalUpper,
  innerLower,
  innerUpper,
  meaningfulLift,
}: {
  points: LiftDensityPoint[]
  median: number
  intervalLower: number
  intervalUpper: number
  innerLower: number
  innerUpper: number
  meaningfulLift: number
}) {
  const width = 720
  const height = 300
  const plotTop = 36
  const plotBottom = 194
  const intervalY = 214
  const axisY = 258

  const lifts = points.map((point) => point.relativeLift)
  const domainLower = Math.min(...lifts, -meaningfulLift * 1.15, intervalLower)
  const domainUpper = Math.max(...lifts, meaningfulLift * 1.15, intervalUpper)
  const x = makeScale([domainLower, domainUpper], [14, width - 14])
  const y = makeScale([0, 1], [plotBottom, plotTop])

  const curve = points.map((point) => ({
    x: x(point.relativeLift),
    y: y(point.density),
  }))
  const harmCurve = curve.filter((_, index) => lifts[index] <= 0)
  if (harmCurve.length > 0) {
    harmCurve.push({ x: x(0), y: plotBottom })
  }

  const ticks = niceTicks(domainLower, domainUpper, 7)
  const curveStart = x(lifts[0])
  const curveEnd = x(lifts[lifts.length - 1])
  const thresholdLabelFits = x(meaningfulLift) - x(0) > 96

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="plate-chart h-auto w-full overflow-visible"
      role="img"
      aria-label="Posterior distribution of variant B’s relative lift over variant A"
    >
      <path d={areaPath(curve, plotBottom)} fill="currentColor" opacity={0.1} />
      <path
        d={areaPath(harmCurve, plotBottom)}
        fill="currentColor"
        opacity={0.22}
      />
      <path
        d={linePath(curve)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        opacity={0.75}
      />

      <line
        x1={x(0)}
        x2={x(0)}
        y1={plotTop - 14}
        y2={plotBottom}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.6}
      />
      <text
        x={x(0)}
        y={plotTop - 19}
        textAnchor="middle"
        fontSize={13}
        fill="currentColor"
        opacity={0.62}
      >
        no difference
      </text>

      {[
        { side: "lower", bound: -meaningfulLift },
        { side: "upper", bound: meaningfulLift },
      ].map(({ side, bound }) => (
        <line
          key={side}
          x1={x(bound)}
          x2={x(bound)}
          y1={plotTop - 14}
          y2={plotBottom}
          stroke="currentColor"
          strokeWidth={1}
          strokeDasharray="2 4"
          opacity={0.45}
        />
      ))}
      {thresholdLabelFits ? (
        <text
          x={x(meaningfulLift)}
          y={plotTop - 19}
          textAnchor="middle"
          fontSize={13}
          fill="currentColor"
          opacity={0.62}
        >
          {signedPercent(meaningfulLift, 0)} meaningful
        </text>
      ) : null}

      <line
        x1={curveStart}
        x2={curveEnd}
        y1={plotBottom}
        y2={plotBottom}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.35}
      />

      <line
        x1={x(intervalLower)}
        x2={x(intervalUpper)}
        y1={intervalY}
        y2={intervalY}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.75}
      />
      <line
        x1={x(innerLower)}
        x2={x(innerUpper)}
        y1={intervalY}
        y2={intervalY}
        stroke="currentColor"
        strokeWidth={5}
        opacity={0.35}
      />
      <circle cx={x(median)} cy={intervalY} r={3.5} fill="currentColor" />
      <text
        x={x(intervalLower) - 8}
        y={intervalY + 4}
        textAnchor="end"
        fontSize={13}
        fill="currentColor"
        opacity={0.62}
      >
        {signedPercent(intervalLower)}
      </text>
      <text
        x={x(intervalUpper) + 8}
        y={intervalY + 4}
        fontSize={13}
        fill="currentColor"
        opacity={0.62}
      >
        {signedPercent(intervalUpper)}
      </text>
      <text
        x={x(median)}
        y={intervalY + 20}
        textAnchor="middle"
        fontSize={13}
        fill="currentColor"
        opacity={0.5}
      >
        central 95% of the distribution
      </text>

      <line
        x1={x(ticks[0])}
        x2={x(ticks[ticks.length - 1])}
        y1={axisY}
        y2={axisY}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.35}
      />
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={x(tick)}
            x2={x(tick)}
            y1={axisY}
            y2={axisY + 5}
            stroke="currentColor"
            strokeWidth={1}
            opacity={0.35}
          />
          <text
            x={x(tick)}
            y={axisY + 20}
            textAnchor="middle"
            fontSize={13}
            fill="currentColor"
            opacity={0.7}
          >
            {signedPercent(tick, 0)}
          </text>
        </g>
      ))}
    </svg>
  )
}

export function RateDistributionFigure({
  points,
  meanA,
  meanB,
}: {
  points: PosteriorPoint[]
  meanA: number
  meanB: number
}) {
  const width = 420
  const height = 212
  const plotTop = 44
  const plotBottom = 156
  const axisY = 170

  const rates = points.map((point) => point.conversionRatePercent)
  const peak = Math.max(
    ...points.flatMap((point) => [point.variantA, point.variantB]),
    1
  )
  const x = makeScale(
    [Math.min(...rates), Math.max(...rates)],
    [12, width - 12]
  )
  const y = makeScale([0, peak], [plotBottom, plotTop])

  const curveA = points.map((point) => ({
    x: x(point.conversionRatePercent),
    y: y(point.variantA),
  }))
  const curveB = points.map((point) => ({
    x: x(point.conversionRatePercent),
    y: y(point.variantB),
  }))
  const ticks = niceTicks(Math.min(...rates), Math.max(...rates), 5)

  const apexOf = (curve: { x: number; y: number }[]) =>
    curve.reduce((best, point) => (point.y < best.y ? point : best))
  const apexA = apexOf(curveA)
  const apexB = apexOf(curveB)

  /* With equal rates both curves peak at the same place and the two direct
     labels land on top of each other. Stack them over the shared peak
     instead, B nearest the curves since it is the solid one. The trigger is
     the width the labels actually need, not a fixed guess: measured apex
     separations run ~4 units for equal rates and 60+ once they differ. */
  const textA = `A ${(meanA * 100).toFixed(2)}%`
  const textB = `B ${(meanB * 100).toFixed(2)}%`
  const labelSpan = ((textA.length + textB.length) / 2) * 6.4 + 6
  const stacked = Math.abs(apexA.x - apexB.x) < labelSpan
  const sharedX = Math.min(Math.max((apexA.x + apexB.x) / 2, 36), width - 36)

  const label = (
    text: string,
    apex: { x: number; y: number },
    opacity: number,
    stackOffset: number
  ) => (
    <text
      x={stacked ? sharedX : apex.x}
      y={apex.y - 8 - (stacked ? stackOffset : 0)}
      textAnchor="middle"
      fontSize={13}
      fill="currentColor"
      opacity={opacity}
    >
      {text}
    </text>
  )

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="plate-chart h-auto w-full overflow-visible"
      role="img"
      aria-label="Posterior conversion rates for variants A and B"
    >
      <path
        d={areaPath(curveA, plotBottom)}
        fill="currentColor"
        opacity={0.07}
      />
      <path
        d={areaPath(curveB, plotBottom)}
        fill="currentColor"
        opacity={0.07}
      />
      <path
        d={linePath(curveA)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="4 3"
        opacity={0.7}
      />
      <path
        d={linePath(curveB)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        opacity={0.9}
      />

      {label(textA, apexA, 0.7, 15)}
      {label(textB, apexB, 0.95, 0)}

      <line
        x1={x(ticks[0])}
        x2={x(ticks[ticks.length - 1])}
        y1={axisY}
        y2={axisY}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.35}
      />
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={x(tick)}
            x2={x(tick)}
            y1={axisY}
            y2={axisY + 5}
            stroke="currentColor"
            strokeWidth={1}
            opacity={0.35}
          />
          <text
            x={x(tick)}
            y={axisY + 20}
            textAnchor="middle"
            fontSize={13}
            fill="currentColor"
            opacity={0.7}
          >
            {tick.toFixed(1)}%
          </text>
        </g>
      ))}
    </svg>
  )
}

export function ProbabilityStaircase({
  rows,
  threshold,
}: {
  rows: { label: string; probability: number; emphasis?: boolean }[]
  threshold: number
}) {
  /* Narrow screens give the statement its own line, with the track and value
     beneath it. Squeezing all three into one row leaves the label a column so
     thin that every word wraps onto its own line. */
  const columns =
    "sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(8rem,17rem)_3.75rem] sm:gap-x-4"

  return (
    <div className="mt-6">
      <div
        className={`plate-label grid grid-cols-[1fr_auto] items-end gap-x-4 pb-2 text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-70 ${columns}`}
      >
        <span>Statement</span>
        <span className="relative hidden h-4 sm:block">
          <span className="absolute bottom-0 left-0">0%</span>
          <span className="absolute right-0 bottom-0">100%</span>
        </span>
        <span className="text-right">Chance</span>
      </div>
      <div className="border-t border-current/20 pt-1">
        {rows.map((row) => (
          <div
            key={row.label}
            className={`py-2 sm:items-center sm:py-[0.3rem] ${columns}`}
          >
            <span className={row.emphasis ? "" : "opacity-80"}>
              {row.label}
            </span>
            <div className="mt-1.5 flex items-center gap-3 sm:mt-0 sm:contents">
              <span className="relative block h-3 flex-1 sm:flex-none">
                <span className="absolute inset-x-0 top-1/2 block h-px -translate-y-1/2 bg-current opacity-15" />
                <span
                  className="absolute top-1/2 block h-px -translate-y-1/2 bg-current opacity-45"
                  style={{ left: 0, width: `${round(row.probability * 100)}%` }}
                />
                <span
                  className="absolute top-0 block h-3 w-px bg-current opacity-30"
                  style={{ left: `${round(threshold * 100)}%` }}
                />
                <span
                  className="absolute top-1/2 block size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
                  style={{
                    left: `${round(row.probability * 100)}%`,
                    opacity: row.emphasis ? 1 : 0.7,
                  }}
                />
              </span>
              <span className="plate-data w-[3rem] shrink-0 text-right text-[1rem] sm:w-auto">
                {(row.probability * 100).toFixed(1)}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-current/20" />
    </div>
  )
}

const LABEL = { fontSize: 13, fill: "currentColor" } as const

function Axis({
  ticks,
  x,
  y,
}: {
  ticks: number[]
  x: (value: number) => number
  y: number
}) {
  return (
    <>
      <line
        x1={x(ticks[0])}
        x2={x(ticks[ticks.length - 1])}
        y1={y}
        y2={y}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.35}
      />
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={x(tick)}
            x2={x(tick)}
            y1={y}
            y2={y + 5}
            stroke="currentColor"
            strokeWidth={1}
            opacity={0.35}
          />
          <text
            x={x(tick)}
            y={y + 20}
            textAnchor="middle"
            {...LABEL}
            opacity={0.7}
          >
            {signedPercent(tick, 0)}
          </text>
        </g>
      ))}
    </>
  )
}

/**
 * The prior, the data on its own, and the posterior, drawn as true
 * densities on one relative-lift axis. The library returns each curve scaled
 * to peak at 1; dividing that back out by its peak restores the real heights,
 * so the posterior is the tallest because it is the most certain of the three.
 */
export function PullFigure({
  points,
  priorSd,
  noise,
  posteriorSd,
  observed,
  median,
  lower,
  upper,
  minEffect,
}: {
  points: SkepticalChartPoint[]
  priorSd: number
  noise: number
  posteriorSd: number
  observed: number
  median: number
  lower: number
  upper: number
  minEffect: number
}) {
  const width = 720
  const height = 312
  const plotTop = 44
  const plotBottom = 206
  const intervalY = 228
  const axisY = 270

  /* Peak density of a normal on the log-lift scale is 1 / (sd·√2π). */
  const peak = (sd: number) => 1 / (sd * Math.sqrt(2 * Math.PI))
  const real = points.map((point) => ({
    lift: point.relativeLift,
    prior: point.prior * peak(priorSd),
    data: point.data * peak(noise),
    posterior: point.posterior * peak(posteriorSd),
  }))

  const lifts = real.map((point) => point.lift)
  const domainLower = Math.min(lifts[0], -minEffect * 1.2, lower)
  const domainUpper = Math.max(lifts[lifts.length - 1], minEffect * 1.2, upper)
  const x = makeScale([domainLower, domainUpper], [14, width - 14])
  const y = makeScale([0, peak(posteriorSd)], [plotBottom, plotTop])

  const curve = (key: "prior" | "data" | "posterior"): Point[] =>
    real.map((point) => ({ x: x(point.lift), y: y(point[key]) }))
  const prior = curve("prior")
  const data = curve("data")
  const posterior = curve("posterior")

  const apex = (points: Point[]) =>
    points.reduce((best, point) => (point.y < best.y ? point : best))
  const posteriorApex = apex(posterior)
  const dataApex = apex(data)

  /* The data curve can run off the right edge when the sample is tiny; the
     window is capped around the posterior. Say where it went instead. */
  const dataOffRight = observed > lifts[lifts.length - 1]
  const dataOffLeft = observed < lifts[0]
  const dataLabelText = `your data ${signedPercent(observed)}`
  const dataLabelClash = Math.abs(dataApex.x - posteriorApex.x) < 110
  const dataLabel = dataOffRight
    ? {
        x: width - 14,
        y: dataApex.y - 8,
        anchor: "end" as const,
        text: `${dataLabelText} →`,
      }
    : dataOffLeft
      ? {
          x: 14,
          y: dataApex.y - 8,
          anchor: "start" as const,
          text: `← ${dataLabelText}`,
        }
      : dataLabelClash
        ? {
            x: Math.min(
              x(Math.exp(Math.log1p(observed) + 1.3 * noise) - 1) + 6,
              width - 14
            ),
            y: y(peak(noise) * Math.exp(-0.5 * 1.3 * 1.3)) - 6,
            anchor: "start" as const,
            text: dataLabelText,
          }
        : {
            x: dataApex.x,
            y: dataApex.y - 8,
            anchor: "middle" as const,
            text: dataLabelText,
          }

  /* The prior is labelled on its left flank, where neither other curve sits
     unless the data point the wrong way, in which case use the right flank. */
  const flankSide = observed >= 0 ? -1 : 1
  const flankLift = Math.exp(flankSide * 1.4 * priorSd) - 1
  const priorLabel = {
    x: x(flankLift) + flankSide * 6,
    y: y(peak(priorSd) * Math.exp(-0.5 * 1.4 * 1.4)) - 4,
    anchor: flankSide < 0 ? ("end" as const) : ("start" as const),
  }

  const ticks = niceTicks(domainLower, domainUpper, 7)
  const bandLabelFits = (bound: number) =>
    Math.abs(x(bound) - posteriorApex.x) > 80 && x(bound) - x(0) > 30

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="plate-chart h-auto w-full overflow-visible"
      role="img"
      aria-label="The prior, the data and the posterior for the relative lift of B over A"
    >
      <path
        d={areaPath(posterior, plotBottom)}
        fill="currentColor"
        opacity={0.12}
      />
      <path
        d={linePath(prior)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="1.5 3"
        opacity={0.6}
      />
      <path
        d={linePath(data)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="5 3"
        opacity={0.65}
      />
      <path
        d={linePath(posterior)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        opacity={0.9}
      />

      <line
        x1={x(0)}
        x2={x(0)}
        y1={plotTop - 14}
        y2={plotBottom}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.5}
      />
      {minEffect > 0
        ? [-minEffect, minEffect].map((bound) => (
            <g key={bound}>
              <line
                x1={x(bound)}
                x2={x(bound)}
                y1={plotTop - 14}
                y2={plotBottom}
                stroke="currentColor"
                strokeWidth={1}
                strokeDasharray="2 4"
                opacity={0.4}
              />
              {bound > 0 && bandLabelFits(bound) ? (
                <text
                  x={x(bound)}
                  y={plotTop - 19}
                  textAnchor="middle"
                  {...LABEL}
                  opacity={0.55}
                >
                  ±{(minEffect * 100).toFixed(0)}% band
                </text>
              ) : null}
            </g>
          ))
        : null}

      <text
        x={posteriorApex.x}
        y={posteriorApex.y - 8}
        textAnchor="middle"
        {...LABEL}
        opacity={0.95}
      >
        estimate {signedPercent(median)}
      </text>
      <text
        x={dataLabel.x}
        y={dataLabel.y}
        textAnchor={dataLabel.anchor}
        {...LABEL}
        opacity={0.7}
      >
        {dataLabel.text}
      </text>
      <text
        x={priorLabel.x}
        y={priorLabel.y}
        textAnchor={priorLabel.anchor}
        {...LABEL}
        opacity={0.6}
      >
        prior
      </text>

      <line
        x1={x(lifts[0])}
        x2={x(lifts[lifts.length - 1])}
        y1={plotBottom}
        y2={plotBottom}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.35}
      />

      <line
        x1={x(lower)}
        x2={x(upper)}
        y1={intervalY}
        y2={intervalY}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.75}
      />
      <circle cx={x(median)} cy={intervalY} r={3.5} fill="currentColor" />
      <text
        x={x(lower) - 8}
        y={intervalY + 4}
        textAnchor="end"
        {...LABEL}
        opacity={0.62}
      >
        {signedPercent(lower)}
      </text>
      <text x={x(upper) + 8} y={intervalY + 4} {...LABEL} opacity={0.62}>
        {signedPercent(upper)}
      </text>

      <Axis ticks={ticks} x={x} y={axisY} />
    </svg>
  )
}

const STATUS_SHORT: Record<SensitivityRow["status"], string> = {
  ship_b: "ship B",
  keep_a: "keep A",
  continue: "keep running",
  no_meaningful_difference: "no meaningful difference",
}

/** The same data under three prior spreads, small multiples on one shared axis. */
export function SensitivityFigure({
  rows,
  minEffect,
}: {
  rows: SensitivityRow[]
  minEffect: number
}) {
  const width = 720
  const labelWidth = 96
  const decisionWidth = 190
  const rowHeight = 34
  const top = 14
  const axisY = top + rows.length * rowHeight + 6
  const height = axisY + 30

  const domainLower = Math.min(
    ...rows.map((row) => row.lower),
    -minEffect * 1.2,
    -0.01
  )
  const domainUpper = Math.max(
    ...rows.map((row) => row.upper),
    minEffect * 1.2,
    0.01
  )
  const x = makeScale(
    [domainLower, domainUpper],
    [labelWidth + 10, width - decisionWidth]
  )
  const ticks = niceTicks(domainLower, domainUpper, 5)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="plate-chart h-auto w-full overflow-visible"
      role="img"
      aria-label="Estimated lift and 95% interval under three prior spreads"
    >
      <line
        x1={x(0)}
        x2={x(0)}
        y1={top - 6}
        y2={axisY}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.5}
      />
      {minEffect > 0
        ? [-minEffect, minEffect].map((bound) => (
            <line
              key={bound}
              x1={x(bound)}
              x2={x(bound)}
              y1={top - 6}
              y2={axisY}
              stroke="currentColor"
              strokeWidth={1}
              strokeDasharray="2 4"
              opacity={0.4}
            />
          ))
        : null}

      {rows.map((row, index) => {
        const cy = top + index * rowHeight + rowHeight / 2
        const strength = row.current ? 1 : 0.6
        return (
          <g key={row.liftPriorSd}>
            <text x={0} y={cy + 4} {...LABEL} opacity={strength * 0.85}>
              prior ±
              {(row.liftPriorSd * 100).toFixed(
                row.liftPriorSd * 100 < 10 ? 1 : 0
              )}
              %
            </text>
            <line
              x1={x(row.lower)}
              x2={x(row.upper)}
              y1={cy}
              y2={cy}
              stroke="currentColor"
              strokeWidth={row.current ? 1.5 : 1}
              opacity={strength * 0.8}
            />
            <circle
              cx={x(row.median)}
              cy={cy}
              r={row.current ? 3.5 : 3}
              fill="currentColor"
              opacity={strength}
            />
            <text
              x={width - decisionWidth + 16}
              y={cy + 4}
              {...LABEL}
              opacity={strength * 0.85}
            >
              {STATUS_SHORT[row.status]}
            </text>
          </g>
        )
      })}

      <Axis ticks={ticks} x={x} y={axisY} />
    </svg>
  )
}

/**
 * Past tests, sorted by observed lift, each with its own 95% noise interval.
 * The band behind them is ±2 of the suggested spread: where true lifts mostly
 * fall. Intervals much wider than the band are tests too small to say much.
 */
export function PastTestsFigure({
  calibration,
}: {
  calibration: CalibrationResult
}) {
  const tests = [...calibration.perTest].sort(
    (a, b) => a.relativeLift - b.relativeLift
  )
  const width = 720
  const rowHeight = tests.length > 40 ? 6 : tests.length > 20 ? 10 : 16
  const top = 10
  const plotBottom = top + tests.length * rowHeight
  const axisY = plotBottom + 8
  const height = axisY + 30

  const intervals = tests.map((test) => ({
    lower: Math.exp(test.logLift - 1.96 * test.noise) - 1,
    upper: Math.exp(test.logLift + 1.96 * test.noise) - 1,
    lift: test.relativeLift,
  }))
  const spread = calibration.liftPriorSd
  const bandLower = Math.exp(-2 * spread) - 1
  const bandUpper = Math.exp(2 * spread) - 1
  const domainLower = Math.min(...intervals.map((row) => row.lower), bandLower)
  const domainUpper = Math.max(...intervals.map((row) => row.upper), bandUpper)
  const x = makeScale([domainLower, domainUpper], [14, width - 14])
  const ticks = niceTicks(domainLower, domainUpper, 7)

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="plate-chart h-auto w-full overflow-visible"
      role="img"
      aria-label="Observed lifts of past tests with their noise intervals"
    >
      <rect
        x={x(bandLower)}
        y={top - 4}
        width={round(x(bandUpper) - x(bandLower))}
        height={plotBottom - top + 8}
        fill="currentColor"
        opacity={0.08}
      />
      <line
        x1={x(0)}
        x2={x(0)}
        y1={top - 4}
        y2={plotBottom + 4}
        stroke="currentColor"
        strokeWidth={1}
        opacity={0.5}
      />
      {intervals.map((row, index) => {
        const cy = top + index * rowHeight + rowHeight / 2
        return (
          <g key={index}>
            <line
              x1={x(row.lower)}
              x2={x(row.upper)}
              y1={cy}
              y2={cy}
              stroke="currentColor"
              strokeWidth={1}
              opacity={0.45}
            />
            <circle
              cx={x(row.lift)}
              cy={cy}
              r={rowHeight > 8 ? 2.5 : 1.75}
              fill="currentColor"
              opacity={0.85}
            />
          </g>
        )
      })}
      <Axis ticks={ticks} x={x} y={axisY} />
    </svg>
  )
}

function visitorTicks(lower: number, upper: number): number[] {
  const ticks: number[] = []
  for (
    let power = Math.floor(Math.log10(lower));
    10 ** power <= upper;
    power++
  ) {
    for (const step of [1, 2, 5]) {
      const tick = step * 10 ** power
      if (tick >= lower && tick <= upper) ticks.push(tick)
    }
  }
  return ticks
}

function formatVisitors(value: number): string {
  if (value >= 1e6) return `${Number((value / 1e6).toFixed(1))}M`
  if (value >= 1e3) return `${Number((value / 1e3).toFixed(0))}k`
  return String(value)
}

/**
 * The lift-prior and flat estimates as traffic grows, if the true lift is the
 * scenario's. One panel per scenario; every panel shares the x and y domains
 * so the reader can compare where the lines meet.
 */
export function BridgeFigure({
  scenario,
  xDomain,
  yDomain,
}: {
  scenario: BridgeScenario
  xDomain: [number, number]
  yDomain: [number, number]
}) {
  const width = 360
  const height = 210
  const left = 44
  const right = 14
  const top = 16
  const axisY = height - 34

  const x = makeScale(
    [Math.log10(xDomain[0]), Math.log10(xDomain[1])],
    [left, width - right]
  )
  const xAt = (visitors: number) => x(Math.log10(visitors))
  const y = makeScale(yDomain, [axisY - 8, top])
  const yTicks = niceTicks(yDomain[0], yDomain[1], 4)
  const xTicks = visitorTicks(xDomain[0], xDomain[1])

  const line = (key: "liftPrior" | "flat") =>
    linePath(
      scenario.points.map((point) => ({
        x: xAt(point.visitorsPerVariant),
        y: y(point[key]),
      }))
    )

  const first = scenario.points[0]
  const flatAbove = first.flat >= first.liftPrior
  const labelOffset = (above: boolean) => (above ? -7 : 15)
  const startLabelsFit = Math.abs(y(first.flat) - y(first.liftPrior)) > 16
  const meetLabelWidth = 90
  const meetLabelFitsRight =
    scenario.meetsAt === null ||
    xAt(scenario.meetsAt) + 5 + meetLabelWidth <= width - right

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="plate-chart h-auto w-full overflow-visible"
      role="img"
      aria-label={`If the true lift is ${signedPercent(scenario.trueLift)}: lift-prior and flat estimates of the lift as visitors grow`}
    >
      {yTicks.map((tick) => (
        <g key={tick}>
          <line
            x1={left - 5}
            x2={left}
            y1={y(tick)}
            y2={y(tick)}
            stroke="currentColor"
            opacity={0.35}
          />
          <text
            x={left - 8}
            y={y(tick) + 4}
            textAnchor="end"
            {...LABEL}
            opacity={0.7}
          >
            {signedPercent(tick, 0)}
          </text>
        </g>
      ))}
      <line
        x1={left}
        x2={left}
        y1={y(yTicks[0])}
        y2={y(yTicks[yTicks.length - 1])}
        stroke="currentColor"
        opacity={0.35}
      />

      <path
        d={`${linePath(
          scenario.points.map((point) => ({
            x: xAt(point.visitorsPerVariant),
            y: y(point.flat),
          }))
        )} ${linePath(
          [...scenario.points].reverse().map((point) => ({
            x: xAt(point.visitorsPerVariant),
            y: y(point.liftPrior),
          }))
        ).replace(/^M/, "L")} Z`}
        fill="currentColor"
        opacity={0.08}
      />

      {scenario.meetsAt !== null ? (
        <g>
          <line
            x1={xAt(scenario.meetsAt)}
            x2={xAt(scenario.meetsAt)}
            y1={top}
            y2={axisY}
            stroke="currentColor"
            opacity={0.25}
          />
          <text
            x={xAt(scenario.meetsAt) + (meetLabelFitsRight ? 5 : -5)}
            y={axisY - 6}
            textAnchor={meetLabelFitsRight ? "start" : "end"}
            {...LABEL}
            opacity={0.7}
          >
            within 1 point
          </text>
        </g>
      ) : null}

      <path
        d={line("flat")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        strokeDasharray="5 4"
        opacity={0.7}
      />
      <path
        d={line("liftPrior")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        opacity={0.95}
      />

      {startLabelsFit ? (
        <>
          <text
            x={xAt(first.visitorsPerVariant) + 2}
            y={y(first.flat) + labelOffset(flatAbove)}
            {...LABEL}
            opacity={0.7}
          >
            flat
          </text>
          <text
            x={xAt(first.visitorsPerVariant) + 2}
            y={y(first.liftPrior) + labelOffset(!flatAbove)}
            {...LABEL}
            opacity={0.85}
          >
            lift prior
          </text>
        </>
      ) : null}

      <line
        x1={xAt(xTicks[0] ?? xDomain[0])}
        x2={xAt(xTicks[xTicks.length - 1] ?? xDomain[1])}
        y1={axisY}
        y2={axisY}
        stroke="currentColor"
        opacity={0.35}
      />
      {xTicks.map((tick) => (
        <g key={tick}>
          <line
            x1={xAt(tick)}
            x2={xAt(tick)}
            y1={axisY}
            y2={axisY + 5}
            stroke="currentColor"
            opacity={0.35}
          />
          <text
            x={xAt(tick)}
            y={axisY + 20}
            textAnchor="middle"
            {...LABEL}
            opacity={0.7}
          >
            {formatVisitors(tick)}
          </text>
        </g>
      ))}
    </svg>
  )
}
