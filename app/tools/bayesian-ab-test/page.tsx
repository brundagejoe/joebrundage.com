"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { CalibrationResult, SkepticalResult } from "bayes-ab"

import { Caption, ProbabilityStrip, Row, Section } from "@/shared/ui/plate"
import { signedPercent } from "@/shared/lib/plot"

import {
  BridgeFigure,
  LiftDistributionFigure,
  PastTestsFigure,
  ProbabilityStaircase,
  PullFigure,
  RateDistributionFigure,
  SensitivityFigure,
} from "./figures"
import {
  calibrate,
  createSearchParamsFromInputs,
  EXAMPLE_PAST_TESTS,
  FLAT_STATUS_LABEL,
  formatCount,
  formatLossPoints,
  formatPercent,
  formatSpreadInput,
  getInitialAnalysis,
  getInitialInputs,
  getInputsFromSearchParams,
  LIFT_PRIOR_STATUS_LABEL,
  validateAndCalculate,
  type Analysis,
  type Inputs,
  type PriorMode,
} from "./model"

const VERDICT_HEADLINE: Record<string, string> = {
  "Ship B": "Ship B.",
  "Keep A": "Keep A.",
  "Keep running": "Keep the test running.",
  "Call it a tie": "Call it a tie.",
  "No call yet": "No call yet.",
}

const DECISION_SUMMARY: Record<SkepticalResult["decision"]["status"], string> =
  {
    ship_b: "Both conditions for shipping B are met.",
    keep_a: "Both conditions for keeping A are met.",
    continue:
      "Neither block is complete and the result isn't a tie, so the test needs more data.",
    no_meaningful_difference:
      "Neither variant clears its block, but the 95% interval sits inside the tie range.",
  }

const label =
  "plate-label text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-70"

function Field({
  id,
  label: text,
  prefix,
  suffix,
  value,
  onChange,
}: {
  id: string
  label: string
  prefix?: string
  suffix?: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <label
      htmlFor={id}
      className="grid grid-cols-[1fr_auto] items-baseline gap-3 border-b border-current/20 py-1.5 transition-colors has-[:focus]:border-current/70"
    >
      <span className={label}>{text}</span>
      <span className="flex items-baseline gap-1">
        {prefix ? (
          <span className="text-[0.8em] opacity-50">{prefix}</span>
        ) : null}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          className="plate-data w-[5rem] bg-transparent text-right text-[1.05rem] outline-none"
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
          required
        />
        {suffix ? (
          <span className="w-2 text-[0.8em] opacity-50">{suffix}</span>
        ) : (
          <span className="w-2" aria-hidden />
        )}
      </span>
    </label>
  )
}

function Met({ value }: { value: boolean }) {
  return (
    <span className={value ? "" : "opacity-50"}>
      {value ? "yes" : "not yet"}
    </span>
  )
}

function PriorSwitch({
  value,
  onChange,
}: {
  value: PriorMode
  onChange: (next: PriorMode) => void
}) {
  const options: { mode: PriorMode; text: string }[] = [
    { mode: "lift", text: "On the lift" },
    { mode: "flat", text: "On each rate" },
  ]
  return (
    <div className="mt-2 grid grid-cols-2 border-b border-current/20">
      {options.map((option) => (
        <button
          key={option.mode}
          type="button"
          onClick={() => onChange(option.mode)}
          aria-pressed={value === option.mode}
          className={`plate-label py-1.5 text-[0.8rem] font-medium uppercase tracking-[0.1em] transition-opacity ${
            value === option.mode
              ? "border-b-2 border-current opacity-100"
              : "opacity-45 hover:opacity-75"
          }`}
        >
          {option.text}
        </button>
      ))}
    </div>
  )
}

export default function BayesianAbTestPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [inputs, setInputs] = React.useState<Inputs>(getInitialInputs)
  const [ready, setReady] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [analysis, setAnalysis] = React.useState<Analysis>(getInitialAnalysis)
  const [pastTests, setPastTests] = React.useState("")
  const [calibration, setCalibration] =
    React.useState<CalibrationResult | null>(null)
  const [calibrationError, setCalibrationError] = React.useState<string | null>(
    null
  )

  React.useEffect(() => {
    const nextInputs = searchParams
      ? getInputsFromSearchParams(searchParams)
      : getInitialInputs()
    const nextState = validateAndCalculate(nextInputs)
    setInputs(nextInputs)
    setError(nextState.error)
    if (nextState.analysis) setAnalysis(nextState.analysis)
    setReady(true)
  }, [searchParams])

  const setInput = (key: keyof Inputs) => (next: string) =>
    setInputs((previous) => ({ ...previous, [key]: next }))

  const apply = (nextInputs: Inputs) => {
    const nextState = validateAndCalculate(nextInputs)
    setError(nextState.error)
    if (!nextState.analysis) return
    setAnalysis(nextState.analysis)
    router.replace(
      `${pathname}?${createSearchParamsFromInputs(nextInputs).toString()}`,
      { scroll: false }
    )
  }

  const applyChange = (patch: Partial<Inputs>) => {
    const nextInputs = { ...inputs, ...patch }
    setInputs(nextInputs)
    apply(nextInputs)
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    apply(inputs)
  }

  const handleCalibrate = (text: string) => {
    const state = calibrate(text)
    setCalibrationError(state.error)
    setCalibration(state.calibration)
  }

  const {
    mode,
    liftPrior: sk,
    sensitivity,
    flat,
    rateChart,
    staircase,
    bridge,
  } = analysis
  const used = sk.inputs
  const isLiftPrior = mode === "lift"
  const lift = (value: number | null) =>
    value === null ? "n/a" : signedPercent(value)

  const spreadLabel = `±${formatPercent(used.liftPriorSd, 1)}`
  const barLabel = `${Number((used.minEffect * 100).toFixed(1))}%`
  const thresholdLabel = formatPercent(used.threshold, 0)
  const lossLabel = formatPercent(used.maxRelativeLoss, 2)
  const flatPriorLabel = `Beta(${flat.inputs.prior[0]}, ${flat.inputs.prior[1]})`

  const view = isLiftPrior
    ? {
        call: LIFT_PRIOR_STATUS_LABEL[sk.decision.status],
        bBeatsA: sk.probability.bBeatsA,
        median: sk.effect.relativeLift,
        lower: sk.effect.relativeLiftCI95[0],
        upper: sk.effect.relativeLiftCI95[1],
        overBar: sk.probability.meaningfulLift,
      }
    : {
        call: FLAT_STATUS_LABEL[flat.decision.status],
        bBeatsA: flat.probability.bBeatsA,
        median: flat.effect.relativeLiftMedian,
        lower: flat.effect.relativeLiftCI95[0],
        upper: flat.effect.relativeLiftCI95[1],
        overBar: flat.probability.meaningfulLift,
      }

  const comparison = [
    {
      name: `Lift prior, ${spreadLabel}`,
      active: isLiftPrior,
      lift: sk.effect.relativeLift,
      lower: sk.effect.relativeLiftCI95[0],
      upper: sk.effect.relativeLiftCI95[1],
      bBeatsA: sk.probability.bBeatsA,
      overBar: sk.probability.meaningfulLift,
      call: LIFT_PRIOR_STATUS_LABEL[sk.decision.status],
    },
    {
      name: `Flat prior, ${flatPriorLabel}`,
      active: !isLiftPrior,
      lift: flat.effect.relativeLiftMedian,
      lower: flat.effect.relativeLiftCI95[0],
      upper: flat.effect.relativeLiftCI95[1],
      bBeatsA: flat.probability.bBeatsA,
      overBar: flat.probability.meaningfulLift,
      call: FLAT_STATUS_LABEL[flat.decision.status],
    },
  ]
  const priorsAgree = comparison[0].call === comparison[1].call

  const bridgePoints = bridge.flatMap((scenario) => scenario.points)
  const bridgeX: [number, number] = [
    bridgePoints[0].visitorsPerVariant,
    Math.max(...bridgePoints.map((point) => point.visitorsPerVariant)),
  ]
  const bridgeValues = [
    0,
    ...bridge.map((scenario) => scenario.trueLift),
    ...bridgePoints.flatMap((point) => [point.liftPrior, point.flat]),
  ]
  const bridgeY: [number, number] = [
    Math.min(...bridgeValues),
    Math.max(...bridgeValues),
  ]
  const meetSentence = (scenario: (typeof bridge)[number]) =>
    scenario.meetsAt === null
      ? `If ${lift(scenario.trueLift)} is right, they are still more than a point apart at ${formatCount(bridgeX[1])} visitors per variant.`
      : `If ${lift(scenario.trueLift)} is right, they come within a point of each other at about ${formatCount(scenario.meetsAt)} visitors per variant, ${Math.round(scenario.meetsAt / bridgeX[0])} times what you have now.`

  const checkRows = [
    {
      group: "Ship B",
      check: "B is better than A",
      bar: `${thresholdLabel} sure`,
      now: formatPercent(sk.probability.bBeatsA, 1),
      met: sk.decision.checks.bBeatsAReached,
    },
    {
      group: "",
      check: "Expected loss if you ship B",
      bar: `≤ ${lossLabel}`,
      now: formatPercent(sk.expectedLoss.shipBRelative, 3),
      met: sk.decision.checks.shipBLossAcceptable,
    },
    {
      group: "Keep A",
      check: "A is better than B",
      bar: `${thresholdLabel} sure`,
      now: formatPercent(sk.probability.aBeatsB, 1),
      met: sk.decision.checks.aBeatsBReached,
    },
    {
      group: "",
      check: "Expected loss if you keep A",
      bar: `≤ ${lossLabel}`,
      now: formatPercent(sk.expectedLoss.shipARelative, 3),
      met: sk.decision.checks.keepALossAcceptable,
    },
    {
      group: "Tie",
      check: `95% interval inside ±${barLabel}, data outweighing the prior`,
      bar: "",
      now: "",
      met: sk.decision.checks.withinNoEffectBand,
    },
  ]

  const variantRows = (["A", "B"] as const).map((name) => ({
    name,
    visitors: sk.variants[name].visitors,
    conversions: sk.variants[name].conversions,
    observed: sk.variants[name].rate,
  }))

  return (
    <div className="plate min-h-screen bg-background pt-16">
      <div className="mx-auto max-w-[78rem] px-6 py-10">
        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[15rem_minmax(0,1fr)]"
        >
          <div className="lg:sticky lg:top-24">
            <p className={label}>The experiment</p>
            <div className="mt-3 grid">
              <p className={`mt-2 ${label}`}>Variant A</p>
              <Field
                id="visitors-a"
                label="Visitors"
                value={inputs.visitorsA}
                onChange={setInput("visitorsA")}
              />
              <Field
                id="conversions-a"
                label="Conversions"
                value={inputs.conversionsA}
                onChange={setInput("conversionsA")}
              />

              <p className={`mt-6 ${label}`}>Variant B</p>
              <Field
                id="visitors-b"
                label="Visitors"
                value={inputs.visitorsB}
                onChange={setInput("visitorsB")}
              />
              <Field
                id="conversions-b"
                label="Conversions"
                value={inputs.conversionsB}
                onChange={setInput("conversionsB")}
              />

              <p className={`mt-6 ${label}`}>Your prior</p>
              <PriorSwitch
                value={inputs.prior}
                onChange={(prior) => applyChange({ prior })}
              />
              {inputs.prior === "lift" ? (
                <Field
                  id="lift-prior-sd"
                  label="Typical lift"
                  prefix="±"
                  suffix="%"
                  value={inputs.liftPriorSdPercent}
                  onChange={setInput("liftPriorSdPercent")}
                />
              ) : (
                <>
                  <Field
                    id="prior-alpha"
                    label="Prior alpha"
                    value={inputs.priorAlpha}
                    onChange={setInput("priorAlpha")}
                  />
                  <Field
                    id="prior-beta"
                    label="Prior beta"
                    value={inputs.priorBeta}
                    onChange={setInput("priorBeta")}
                  />
                </>
              )}

              <p className={`mt-6 ${label}`}>Your rules</p>
              <Field
                id="threshold"
                label="Act above"
                suffix="%"
                value={inputs.thresholdPercent}
                onChange={setInput("thresholdPercent")}
              />
              <Field
                id="meaningful"
                label="Worth having"
                prefix="±"
                suffix="%"
                value={inputs.meaningfulLiftPercent}
                onChange={setInput("meaningfulLiftPercent")}
              />
              {inputs.prior === "lift" ? (
                <Field
                  id="max-loss"
                  label="Max loss"
                  suffix="%"
                  value={inputs.maxLossPercent}
                  onChange={setInput("maxLossPercent")}
                />
              ) : null}
            </div>

            <button
              type="submit"
              className="plate-label mt-6 w-full border border-current/40 py-2 text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-75 transition-opacity hover:opacity-100"
            >
              Recompute
            </button>

            {error ? (
              <p className="mt-3 text-[0.85em] text-destructive">{error}</p>
            ) : null}

            <p className="mt-6 text-[0.8em] leading-[1.4] opacity-70">
              {inputs.prior === "lift"
                ? "This prior assumes most tests do little. It pulls a big lift from a small test toward zero until enough data back it up."
                : "This prior says nothing about how close the two rates are, so the estimate follows your counts. It handles very small counts exactly, but it takes a lucky early lift at face value."}
            </p>
            <p className="mt-3 text-[0.8em] leading-[1.4] opacity-70">
              <em>Worth having</em> is the smallest lift you care about. Under
              the lift prior, a result whose 95% interval stays inside that
              range counts as a tie.
            </p>
          </div>

          <div className="min-w-0">
            <Row
              note={
                <>
                  Both models run on the same counts. The prior switch picks
                  which one gives the verdict.
                </>
              }
            >
              <h1 className="text-[1.9rem] leading-tight">Bayesian A/B Test</h1>
              <p className="mt-4 max-w-[35em]">
                Most A/B tests barely move conversion. This calculator starts
                from that assumption and pulls noisy early lifts toward zero.
                Switch the prior to see what your counts say on their own.
              </p>
            </Row>

            {!ready ? (
              <Section>Reading the experiment from the URL</Section>
            ) : (
              <>
                <Section>The verdict</Section>
                <Row
                  note={
                    <>
                      The strip runs from 0 to 100%. The short vertical tick
                      marks the {thresholdLabel} you said you would act above.
                    </>
                  }
                >
                  <p className="mt-4 max-w-[35em] text-[1.25rem] leading-[1.4] sm:text-[1.5rem]">
                    {VERDICT_HEADLINE[view.call]} B converts better than A with
                    probability{" "}
                    <span className="whitespace-nowrap">
                      <span className="plate-figures">
                        {formatPercent(view.bBeatsA, 1)}
                      </span>
                      <ProbabilityStrip
                        probability={view.bBeatsA}
                        threshold={used.threshold}
                      />
                      .
                    </span>{" "}
                    {isLiftPrior ? (
                      <>
                        Your counts alone say{" "}
                        <span className="plate-figures">
                          {lift(sk.effect.observedRelativeLift)}
                        </span>
                        . Weighed against how big lifts usually are, the lift is
                        most likely{" "}
                      </>
                    ) : (
                      <>The lift is most likely </>
                    )}
                    <span className="plate-figures">{lift(view.median)}</span>,
                    somewhere between{" "}
                    <span className="plate-figures">{lift(view.lower)}</span>{" "}
                    and{" "}
                    <span className="plate-figures">{lift(view.upper)}</span>.
                  </p>
                </Row>

                <Section>Same counts, two priors</Section>
                <Row
                  note={
                    <>
                      Picking a prior is a judgment call. If both rows reach the
                      same call, the choice doesn&rsquo;t matter here. If they
                      differ, the data haven&rsquo;t settled it.
                    </>
                  }
                >
                  <table className="plate-data mt-6 w-full max-w-[44rem] text-[0.94rem]">
                    <thead>
                      <tr className="plate-label border-b border-current/25 text-[0.8rem] uppercase tracking-[0.1em] opacity-70">
                        <th className="py-1 text-left font-medium">Prior</th>
                        <th className="py-1 pl-5 text-right font-medium">
                          Lift
                        </th>
                        <th className="py-1 pl-5 text-right font-medium">
                          95% interval
                        </th>
                        <th className="py-1 pl-5 text-right font-medium">
                          B better
                        </th>
                        <th className="py-1 pl-5 text-right font-medium">
                          Over {barLabel}
                        </th>
                        <th className="py-1 pl-5 text-right font-medium">
                          Call
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparison.map((row) => (
                        <tr
                          key={row.name}
                          className={row.active ? "" : "opacity-55"}
                        >
                          <td className="py-1.5 whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="py-1.5 pl-5 text-right">
                            {lift(row.lift)}
                          </td>
                          <td className="py-1.5 pl-5 text-right whitespace-nowrap">
                            {lift(row.lower)} to {lift(row.upper)}
                          </td>
                          <td className="py-1.5 pl-5 text-right">
                            {formatPercent(row.bBeatsA, 1)}
                          </td>
                          <td className="py-1.5 pl-5 text-right">
                            {formatPercent(row.overBar, 1)}
                          </td>
                          <td className="py-1.5 pl-5 text-right whitespace-nowrap">
                            {row.call}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Caption>
                    The verdict above uses the darker row.{" "}
                    {priorsAgree
                      ? "Both priors reach the same call."
                      : `They disagree. The flat prior takes the observed ${lift(sk.effect.observedRelativeLift)} close to face value. The lift prior needs more data before it believes a lift that size.`}
                  </Caption>
                </Row>

                <Section>More data brings them together</Section>
                <Row
                  note={
                    <>
                      This assumes traffic keeps arriving with A converting at
                      its current rate and B ahead by the assumed lift. It shows
                      how fast the gap closes, not which way it closes.
                    </>
                  }
                >
                  <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                    {bridge.map((scenario, index) => (
                      <div key={index}>
                        <p className={label}>
                          If the true lift is {lift(scenario.trueLift)}
                        </p>
                        <div className="mt-2">
                          <BridgeFigure
                            scenario={scenario}
                            xDomain={bridgeX}
                            yDomain={bridgeY}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <Caption>
                    Both estimates projected forward as visitors arrive, on the
                    same axes. The left panel assumes the true lift is the{" "}
                    {lift(bridge[0].trueLift)} you observed. The right assumes
                    it is the lift prior&rsquo;s {lift(bridge[1].trueLift)}. The
                    shading is the gap between the two estimates.{" "}
                    {bridge.map((scenario) => meetSentence(scenario)).join(" ")}{" "}
                    Either way the lines end up together. What the data
                    haven&rsquo;t told you yet is which line moves.
                  </Caption>
                </Row>

                {isLiftPrior ? (
                  <>
                    <Section>What the decision needs</Section>
                    <Row
                      note={
                        <>
                          Shipping B needs both lines in its block. B can be
                          probably better and still cost too much if it turns
                          out worse.
                        </>
                      }
                    >
                      <table className="plate-data mt-6 w-full max-w-[44rem] text-[0.94rem]">
                        <thead>
                          <tr className="plate-label border-b border-current/25 text-[0.8rem] uppercase tracking-[0.1em] opacity-70">
                            <th className="py-1 text-left font-medium">Call</th>
                            <th className="py-1 pl-5 text-left font-medium">
                              Condition
                            </th>
                            <th className="py-1 pl-5 text-right font-medium">
                              Bar
                            </th>
                            <th className="py-1 pl-5 text-right font-medium">
                              Now
                            </th>
                            <th className="py-1 pl-5 text-right font-medium">
                              Met
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {checkRows.map((row) => (
                            <tr
                              key={row.check}
                              className={
                                row.group && row.group !== "Ship B"
                                  ? "border-t border-current/15"
                                  : ""
                              }
                            >
                              <td className="py-1.5 align-top whitespace-nowrap">
                                {row.group}
                              </td>
                              <td className="py-1.5 pl-5 align-top">
                                {row.check}
                              </td>
                              <td className="py-1.5 pl-5 text-right align-top whitespace-nowrap">
                                {row.bar}
                              </td>
                              <td className="py-1.5 pl-5 text-right align-top whitespace-nowrap">
                                {row.now}
                              </td>
                              <td className="py-1.5 pl-5 text-right align-top whitespace-nowrap">
                                <Met value={row.met} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <Caption>
                        Losses are relative to the baseline rate. If you ship B
                        today, the expected cost is{" "}
                        {formatLossPoints(sk.expectedLoss.shipB)} of conversion
                        rate. {DECISION_SUMMARY[sk.decision.status]}
                      </Caption>
                    </Row>
                  </>
                ) : null}

                <Section>
                  Figure 1&nbsp;&middot;{" "}
                  {isLiftPrior
                    ? "The pull toward zero"
                    : "The difference itself"}
                </Section>
                <Row
                  note={
                    isLiftPrior ? (
                      <>
                        The dotted curve is the prior. The dashed curve is what
                        your counts say on their own. The solid curve combines
                        them, so it sits between the other two and is narrower
                        than either.
                      </>
                    ) : (
                      <>
                        The area left of the solid vertical line is the chance B
                        is worse. The area right of the dotted line on the right
                        is the chance the lift is worth having.
                      </>
                    )
                  }
                >
                  <div className="mt-6">
                    {isLiftPrior ? (
                      <PullFigure
                        points={sk.chart ?? []}
                        priorSd={sk.logLift.priorSd}
                        noise={sk.logLift.noise}
                        posteriorSd={sk.logLift.posteriorSd}
                        observed={sk.effect.observedRelativeLift ?? 0}
                        median={sk.effect.relativeLift}
                        lower={sk.effect.relativeLiftCI95[0]}
                        upper={sk.effect.relativeLiftCI95[1]}
                        minEffect={used.minEffect}
                      />
                    ) : (
                      <LiftDistributionFigure
                        points={flat.liftChart ?? []}
                        median={flat.effect.relativeLiftMedian}
                        intervalLower={flat.effect.relativeLiftCI95[0]}
                        intervalUpper={flat.effect.relativeLiftCI95[1]}
                        innerLower={flat.effect.relativeLiftIQR[0]}
                        innerUpper={flat.effect.relativeLiftIQR[1]}
                        meaningfulLift={used.minEffect}
                      />
                    )}
                  </div>
                  <Caption>
                    {isLiftPrior ? (
                      <>
                        Your counts alone center on{" "}
                        {lift(sk.effect.observedRelativeLift)}, with noise of
                        about ±{formatPercent(sk.logLift.noise, 1)}. The prior
                        centers on zero with a spread of {spreadLabel}. The data
                        carry {Math.round(sk.weights.dataShare * 100)}% of the
                        weight, so the estimate moves that share of the way from
                        zero toward your counts and lands at{" "}
                        {lift(sk.effect.relativeLift)}. The prior counts as much
                        as about{" "}
                        {formatCount(
                          sk.weights.priorEquivalentVisitorsPerVariant
                        )}{" "}
                        visitors per variant.
                      </>
                    ) : (
                      <>
                        How plausible each lift of B over A is. The bar
                        underneath spans the middle 95%, thicker across the
                        middle 50%, with the median at the dot.
                      </>
                    )}
                  </Caption>
                </Row>

                <Section>
                  Figure 2&nbsp;&middot; The same curve, cut at thresholds
                </Section>
                <Row
                  note={
                    <>
                      The dots step down like a staircase. It&rsquo;s Figure 1
                      again, cut at the lifts people usually ask about.
                    </>
                  }
                >
                  <ProbabilityStaircase
                    rows={staircase}
                    threshold={used.threshold}
                  />
                  <Caption>
                    The chance that each statement is true under the{" "}
                    {isLiftPrior ? "lift" : "flat"} prior. The short vertical
                    tick on each row marks your {thresholdLabel} bar for acting.
                  </Caption>
                </Row>

                {isLiftPrior ? (
                  <>
                    <Section>
                      Figure 3&nbsp;&middot; Does the answer depend on the
                      prior&rsquo;s width?
                    </Section>
                    <Row
                      note={
                        <>
                          If halving the typical lift or raising it by half
                          changes the call, the prior is making the call, not
                          the data.
                        </>
                      }
                    >
                      <div className="mt-6">
                        <SensitivityFigure
                          rows={sensitivity}
                          minEffect={used.minEffect}
                        />
                      </div>
                      <Caption>
                        The same counts under three spreads. The middle row is
                        yours at {spreadLabel}. The others are half and one and
                        a half times it. Each line is the 95% interval, with the
                        estimate at the dot.
                      </Caption>
                    </Row>
                  </>
                ) : null}

                <Section>
                  Figure {isLiftPrior ? 4 : 3}&nbsp;&middot; The two variants
                </Section>
                <Row
                  note={
                    <>
                      These rates always come from the flat model. The lift
                      prior describes only the ratio between the rates, not the
                      rates themselves.
                    </>
                  }
                >
                  <div className="mt-6 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1fr_1fr]">
                    <table className="plate-data w-full text-[0.94rem]">
                      <thead>
                        <tr className="plate-label border-b border-current/25 text-[0.8rem] uppercase tracking-[0.1em] opacity-70">
                          <th className="py-1 text-left font-medium">
                            Variant
                          </th>
                          <th className="py-1 pl-5 text-right font-medium">
                            Visitors
                          </th>
                          <th className="py-1 pl-5 text-right font-medium">
                            Conv.
                          </th>
                          <th className="py-1 pl-5 text-right font-medium">
                            Rate
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {variantRows.map((row) => (
                          <tr key={row.name}>
                            <td className="py-1.5">{row.name}</td>
                            <td className="py-1.5 pl-5 text-right">
                              {formatCount(row.visitors)}
                            </td>
                            <td className="py-1.5 pl-5 text-right">
                              {formatCount(row.conversions)}
                            </td>
                            <td className="py-1.5 pl-5 text-right">
                              {formatPercent(row.observed, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div>
                      <RateDistributionFigure
                        points={rateChart}
                        meanA={flat.variants.A.posteriorMean}
                        meanB={flat.variants.B.posteriorMean}
                      />
                    </div>
                  </div>
                  <Caption>
                    Plausible conversion rates for each variant. A is dashed and
                    B is solid. Where the curves overlap, the data can&rsquo;t
                    tell them apart yet.
                  </Caption>
                </Row>

                {isLiftPrior ? (
                  <>
                    <Section>Setting the typical lift from past tests</Section>
                    <Row
                      note={
                        <>
                          Past lifts vary because tests really differ and
                          because each test is noisy. The estimate removes the
                          noise and keeps the real spread.
                        </>
                      }
                    >
                      <p className="mt-4 max-w-[35em]">
                        Paste past tests, one per line as visitors A,
                        conversions A, visitors B, conversions B.
                      </p>
                      <textarea
                        aria-label="Past tests, one per line: visitorsA,conversionsA,visitorsB,conversionsB"
                        className="plate-data mt-4 block h-32 w-full max-w-[44rem] resize-y border border-current/25 bg-transparent p-2 text-[0.9rem] leading-[1.4] outline-none focus:border-current/60"
                        placeholder="visitorsA,conversionsA,visitorsB,conversionsB"
                        value={pastTests}
                        onChange={(event) => setPastTests(event.target.value)}
                      />
                      <div className="mt-3 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleCalibrate(pastTests)}
                          className="plate-label border border-current/40 px-4 py-2 text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-75 transition-opacity hover:opacity-100"
                        >
                          Estimate the spread
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPastTests(EXAMPLE_PAST_TESTS)
                            handleCalibrate(EXAMPLE_PAST_TESTS)
                          }}
                          className="plate-label px-2 py-2 text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-60 underline-offset-4 transition-opacity hover:underline hover:opacity-100"
                        >
                          Load made-up example
                        </button>
                      </div>
                      {calibrationError ? (
                        <p className="mt-3 text-[0.85em] text-destructive">
                          {calibrationError}
                        </p>
                      ) : null}
                      {calibration ? (
                        <>
                          <p className="mt-6 max-w-[35em]">
                            Across {calibration.tests} tests, the spread of real
                            lifts is about{" "}
                            <span className="plate-figures">
                              ±{formatPercent(calibration.liftPriorSd, 1)}
                            </span>
                            .
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              applyChange({
                                liftPriorSdPercent: formatSpreadInput(
                                  calibration.liftPriorSd
                                ),
                              })
                            }
                            className="plate-label mt-4 border border-current/40 px-4 py-2 text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-75 transition-opacity hover:opacity-100"
                          >
                            Use ±{formatSpreadInput(calibration.liftPriorSd)}%
                            as the prior
                          </button>
                          <div className="mt-6">
                            <PastTestsFigure calibration={calibration} />
                          </div>
                        </>
                      ) : null}
                    </Row>
                  </>
                ) : null}

                <Section>Notes</Section>
                <Row note={null}>
                  <div className="mt-4 max-w-[35em] space-y-3 text-[0.9em] leading-[1.4] opacity-70">
                    <p>
                      Detecting a ±{barLabel} difference at 80% power would take
                      about {formatCount(sk.sampleSize.requiredPerVariant)}{" "}
                      visitors per variant. The test has{" "}
                      {formatPercent(sk.sampleSize.progress, 0)} of that so far.
                    </p>
                    <p>
                      The two-sided p-value is{" "}
                      {formatPercent(flat.frequentist.pValueTwoSided, 1)}. The
                      decision doesn&rsquo;t use it. If the variants were
                      identical, a split this lopsided or worse would happen
                      that often.
                    </p>
                  </div>
                </Row>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
