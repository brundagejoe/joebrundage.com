import {
  analyze,
  analyzeSkeptical,
  calibrateLiftPrior,
  normalCdf,
  observedLogLift,
  parsePastTestsCsv,
  PRIOR_ALPHA,
  PRIOR_BETA,
  type AnalyzeResult,
  type CalibrationResult,
  type SkepticalResult,
  type SkepticalStatus,
} from "bayes-ab"

/* The math lives in the bayes-ab package (github.com/brundagejoe/bayes-ab),
   which the bayes-ab CLI also uses, so the page and the command line cannot
   disagree. This file parses the form, runs both models on the same counts,
   and formats numbers. */

export type PriorMode = "lift" | "flat"

export type Inputs = {
  visitorsA: string
  conversionsA: string
  visitorsB: string
  conversionsB: string
  prior: PriorMode
  liftPriorSdPercent: string
  priorAlpha: string
  priorBeta: string
  thresholdPercent: string
  maxLossPercent: string
  meaningfulLiftPercent: string
}

export type PosteriorPoint = {
  conversionRatePercent: number
  variantA: number
  variantB: number
  overlap: number
}

export type LiftDensityPoint = {
  relativeLift: number
  density: number
}

export type SensitivityRow = {
  liftPriorSd: number
  status: SkepticalStatus
  median: number
  lower: number
  upper: number
  current: boolean
}

export type StaircaseRow = {
  label: string
  probability: number
  emphasis?: boolean
}

export type BridgePoint = {
  visitorsPerVariant: number
  liftPrior: number
  flat: number
}

export type BridgeScenario = {
  trueLift: number
  points: BridgePoint[]
  /** Visitors per variant where the two estimates first come within BRIDGE_GAP of each other. */
  meetsAt: number | null
}

export type Analysis = {
  mode: PriorMode
  liftPrior: SkepticalResult
  sensitivity: SensitivityRow[]
  flat: AnalyzeResult
  rateChart: PosteriorPoint[]
  staircase: StaircaseRow[]
  bridge: BridgeScenario[]
}

const DEFAULT_INPUTS: Inputs = {
  visitorsA: "10000",
  conversionsA: "200",
  visitorsB: "10000",
  conversionsB: "230",
  prior: "lift",
  liftPriorSdPercent: "4",
  priorAlpha: String(PRIOR_ALPHA),
  priorBeta: String(PRIOR_BETA),
  thresholdPercent: "95",
  maxLossPercent: "0.1",
  meaningfulLiftPercent: "5",
}

const PARAM_KEYS = Object.keys(DEFAULT_INPUTS) as (keyof Inputs)[]

export function getInitialInputs(): Inputs {
  return { ...DEFAULT_INPUTS }
}

export function getInputsFromSearchParams(
  searchParams: URLSearchParams
): Inputs {
  const inputs = getInitialInputs()
  for (const key of PARAM_KEYS) {
    const value = searchParams.get(key)
    if (value === null) continue
    if (key === "prior") {
      inputs.prior = value === "flat" ? "flat" : "lift"
    } else {
      inputs[key] = value
    }
  }
  return inputs
}

export function createSearchParamsFromInputs(inputs: Inputs): URLSearchParams {
  const searchParams = new URLSearchParams()
  for (const key of PARAM_KEYS) searchParams.set(key, inputs[key])
  return searchParams
}

function parseWholeNumber(value: string): number | null {
  const cleaned = value.trim().replace(/[,_\s]/g, "")
  if (!/^\d+$/.test(cleaned)) return null
  const parsed = Number(cleaned)
  return Number.isSafeInteger(parsed) ? parsed : null
}

function parsePercent(value: string): number | null {
  const cleaned = value.trim().replace(/%$/, "")
  if (cleaned === "") return null
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed / 100 : null
}

function parsePositiveNumber(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === "") return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

const SENSITIVITY_FACTORS = [0.5, 1, 1.5]
const UPSIDE_CUTS = [0, 0.01, 0.05, 0.1]
const DOWNSIDE_CUTS = [0, 0.05, 0.1]

function percentLabel(cut: number): string {
  return `${Number((cut * 100).toFixed(1))}%`
}

function buildStaircase(
  bar: number,
  above: (cut: number) => number,
  below: (cut: number) => number
): StaircaseRow[] {
  const cuts = (base: number[]) =>
    [...new Set([...base, bar])].sort((a, b) => a - b)
  const describe = (direction: string, cut: number) =>
    cut === 0
      ? `B is ${direction} than A at all`
      : `B is ${direction} by more than ${percentLabel(cut)}${cut === bar ? " (your bar)" : ""}`
  return [
    ...cuts(UPSIDE_CUTS).map((cut) => ({
      label: describe("better", cut),
      probability: above(cut),
      emphasis: cut === bar,
    })),
    ...cuts(DOWNSIDE_CUTS).map((cut) => ({
      label: describe("worse", cut),
      probability: below(cut),
      emphasis: cut === bar,
    })),
  ].filter((row) => Number.isFinite(row.probability))
}

/* The lift-prior posterior is normal on the log lift, so the chance of
   clearing any cut is one normalCdf. */
function liftPriorStaircase(
  result: SkepticalResult,
  bar: number
): StaircaseRow[] {
  const { posteriorMean: m, posteriorSd: s } = result.logLift
  return buildStaircase(
    bar,
    (cut) => 1 - normalCdf((Math.log(1 + cut) - m) / s),
    (cut) => normalCdf((Math.log(1 - cut) - m) / s)
  )
}

/* The flat model samples its lift, and the library reports only these cuts. */
function flatStaircase(result: AnalyzeResult, bar: number): StaircaseRow[] {
  const { probability: p } = result
  const above = new Map([
    [0, p.bBeatsA],
    [0.01, p.liftAbove1pct],
    [0.05, p.liftAbove5pct],
    [bar, p.meaningfulLift],
  ])
  const below = new Map([
    [0, p.harmful],
    [0.05, p.harmBeyond5pct],
    [0.1, p.harmBeyond10pct],
    [bar, p.meaningfulHarm],
  ])
  return buildStaircase(
    bar,
    (cut) => above.get(cut) ?? Number.NaN,
    (cut) => below.get(cut) ?? Number.NaN
  )
}

export const BRIDGE_GAP = 0.01
const BRIDGE_STEPS = 48
const BRIDGE_MARGIN = 1.6
const BRIDGE_MIN_MULTIPLE = 4
const BRIDGE_MAX_MULTIPLE = 100

/* The flat model's median lift, from a normal approximation to each arm's
   log rate under its Beta posterior. The projection runs dozens of these per
   recompute, too many for the sampled analysis. */
function flatMedianLift(
  counts: { cA: number; nA: number; cB: number; nB: number },
  prior: [number, number]
): number {
  const logMean = (c: number, n: number) => {
    const alpha = prior[0] + c
    const beta = prior[1] + n - c
    return Math.log(alpha / (alpha + beta))
  }
  return (
    Math.exp(logMean(counts.cB, counts.nB) - logMean(counts.cA, counts.nA)) - 1
  )
}

/* Both estimates if traffic keeps coming and the true lift is trueLift:
   the counts so far, plus future visitors converting at A's observed rate
   and at that rate times 1 + trueLift. */
/* Both estimates if traffic keeps coming and the true lift is trueLift:
   the counts so far, plus future visitors converting at A's observed rate
   and at that rate times 1 + trueLift. Expected counts stay fractional so
   the curves are smooth; both estimates are closed form. */
function projectBridge(
  counts: {
    visitorsA: number
    conversionsA: number
    visitorsB: number
    conversionsB: number
  },
  trueLift: number,
  horizon: number,
  liftPriorSd: number,
  prior: [number, number]
): BridgeScenario {
  const now = Math.min(counts.visitorsA, counts.visitorsB)
  const rateA = counts.conversionsA / counts.visitorsA
  const rateB = Math.min(rateA * (1 + trueLift), 1)
  const priorWeight = 1 / (liftPriorSd * liftPriorSd)

  const points = Array.from({ length: BRIDGE_STEPS }, (_, index) => {
    const total = now * (horizon / now) ** (index / (BRIDGE_STEPS - 1))
    const extra = total - now
    const nA = counts.visitorsA + extra
    const nB = counts.visitorsB + extra
    const cA = counts.conversionsA + extra * rateA
    const cB = counts.conversionsB + extra * rateB
    const { logLift, noise } = observedLogLift(nA, cA, nB, cB)
    const dataWeight = 1 / (noise * noise)
    const posteriorMean = (dataWeight * logLift) / (priorWeight + dataWeight)
    return {
      visitorsPerVariant: Math.round(total),
      liftPrior: Math.exp(posteriorMean) - 1,
      flat: flatMedianLift({ cA, nA, cB, nB }, prior),
    }
  })

  const meeting = points.find(
    (point) => Math.abs(point.liftPrior - point.flat) < BRIDGE_GAP
  )
  return {
    trueLift,
    points,
    meetsAt: meeting ? meeting.visitorsPerVariant : null,
  }
}

export function validateAndCalculate(
  inputs: Inputs
): { error: string; analysis: null } | { error: null; analysis: Analysis } {
  const visitorsA = parseWholeNumber(inputs.visitorsA)
  const conversionsA = parseWholeNumber(inputs.conversionsA)
  const visitorsB = parseWholeNumber(inputs.visitorsB)
  const conversionsB = parseWholeNumber(inputs.conversionsB)
  const liftPriorSd = parsePercent(inputs.liftPriorSdPercent)
  const priorAlpha = parsePositiveNumber(inputs.priorAlpha)
  const priorBeta = parsePositiveNumber(inputs.priorBeta)
  const threshold = parsePercent(inputs.thresholdPercent)
  const maxRelativeLoss = parsePercent(inputs.maxLossPercent)
  const minEffect = parsePercent(inputs.meaningfulLiftPercent)

  const fail = (error: string) => ({ error, analysis: null })

  if (
    visitorsA === null ||
    conversionsA === null ||
    visitorsB === null ||
    conversionsB === null
  ) {
    return fail("Visitors and conversions must be whole numbers.")
  }
  if (visitorsA < 1 || visitorsB < 1) {
    return fail("Each variant needs at least one visitor.")
  }
  if (conversionsA > visitorsA || conversionsB > visitorsB) {
    return fail("Conversions cannot exceed visitors.")
  }
  if (liftPriorSd === null || liftPriorSd <= 0 || liftPriorSd > 0.5) {
    return fail("Typical lift must be a percent above 0 and at most 50.")
  }
  if (priorAlpha === null || priorBeta === null) {
    return fail("Prior alpha and beta must be numbers greater than 0.")
  }
  if (threshold === null || threshold <= 0.5 || threshold >= 1) {
    return fail("Act above must be a percent between 50 and 100.")
  }
  if (maxRelativeLoss === null || maxRelativeLoss < 0 || maxRelativeLoss >= 1) {
    return fail("Max loss must be a percent from 0 up to 100.")
  }
  if (minEffect === null || minEffect < 0 || minEffect >= 1) {
    return fail("Worth having must be a percent from 0 up to 100.")
  }

  const counts = { visitorsA, conversionsA, visitorsB, conversionsB }
  const rules = { threshold, maxRelativeLoss, minEffect }

  const liftPrior = analyzeSkeptical({
    ...counts,
    ...rules,
    liftPriorSd,
    includeChart: true,
  })
  /* The library's sensitivity rows carry the decision and the estimate; the
     figure also wants each interval, so rerun the cheap closed form. */
  const sensitivity = SENSITIVITY_FACTORS.map((factor) => {
    const row =
      factor === 1
        ? liftPrior
        : analyzeSkeptical({
            ...counts,
            ...rules,
            liftPriorSd: liftPriorSd * factor,
          })
    return {
      liftPriorSd: liftPriorSd * factor,
      status: row.decision.status,
      median: row.effect.relativeLift,
      lower: row.effect.relativeLiftCI95[0],
      upper: row.effect.relativeLiftCI95[1],
      current: factor === 1,
    }
  })

  const flat = analyze({
    ...counts,
    threshold,
    minEffect,
    prior: [priorAlpha, priorBeta],
    includeChart: true,
  })

  const now = Math.min(visitorsA, visitorsB)
  const scenarioLifts = [
    liftPrior.effect.observedRelativeLift ?? 0,
    liftPrior.effect.relativeLift,
  ]
  const project = (horizon: number) =>
    scenarioLifts.map((trueLift) =>
      projectBridge(counts, trueLift, horizon, liftPriorSd, [
        priorAlpha,
        priorBeta,
      ])
    )
  /* Run out to the cap once to find where each scenario's lines meet, then
     draw only as far as the later meeting needs. */
  const farthest = now * BRIDGE_MAX_MULTIPLE
  const meetings = project(farthest).map(
    (scenario) => scenario.meetsAt ?? farthest
  )
  const bridge = project(
    Math.min(
      Math.max(
        Math.max(...meetings) * BRIDGE_MARGIN,
        now * BRIDGE_MIN_MULTIPLE
      ),
      farthest
    )
  )

  return {
    error: null,
    analysis: {
      bridge,
      mode: inputs.prior,
      liftPrior,
      sensitivity,
      flat,
      rateChart: (flat.chart ?? []).map((point) => ({
        conversionRatePercent: point.rate * 100,
        variantA: point.densityA,
        variantB: point.densityB,
        overlap: Math.min(point.densityA, point.densityB),
      })),
      staircase:
        inputs.prior === "lift"
          ? liftPriorStaircase(liftPrior, minEffect)
          : flatStaircase(flat, minEffect),
    },
  }
}

export function getInitialAnalysis(): Analysis {
  const state = validateAndCalculate(DEFAULT_INPUTS)
  if (!state.analysis) throw new Error(state.error)
  return state.analysis
}

export const LIFT_PRIOR_STATUS_LABEL: Record<SkepticalStatus, string> = {
  ship_b: "Ship B",
  keep_a: "Keep A",
  continue: "Keep running",
  no_meaningful_difference: "Call it a tie",
}

export const FLAT_STATUS_LABEL: Record<
  AnalyzeResult["decision"]["status"],
  string
> = {
  ship_b: "Ship B",
  keep_a: "Keep A",
  continue: "Keep running",
  inconclusive: "No call yet",
}

export const EXAMPLE_PAST_TESTS = `visitorsA,conversionsA,visitorsB,conversionsB
150000,2984,150000,3000
240000,4810,240000,4696
200000,4046,200000,4064
240000,4703,240000,4809
150000,3031,150000,3056
120000,2392,120000,2342
240000,4832,240000,5158
240000,4773,240000,4529
200000,4069,200000,3645
180000,3626,180000,3736
150000,3081,150000,3010
200000,3938,200000,3700
180000,3587,180000,3465
120000,2492,120000,2369
150000,2954,150000,2899`

export function calibrate(
  text: string
):
  | { error: string; calibration: null }
  | { error: null; calibration: CalibrationResult } {
  try {
    return {
      error: null,
      calibration: calibrateLiftPrior(parsePastTestsCsv(text)),
    }
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : String(error),
      calibration: null,
    }
  }
}

/** A prior spread as the input shows it: one decimal, trailing zero dropped. */
export function formatSpreadInput(liftPriorSd: number): string {
  return String(Number((liftPriorSd * 100).toFixed(1)))
}

export function formatPercent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`
}

export function formatCount(value: number): string {
  return Math.round(value).toLocaleString("en-US")
}

export function formatLossPoints(value: number): string {
  const points = value * 100
  return `${points.toFixed(points >= 0.01 ? 3 : 4)} pp`
}
