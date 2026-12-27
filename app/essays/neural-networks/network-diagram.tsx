"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { useTerm, useTermHighlight, type Term } from "./term-highlight"

// The simplest network: one input node wired to one output node. The weight
// sits on the edge and the bias on the output node. Each label and the part
// it names light up with the matching word in the formula. A label's number
// is a <tspan data-value="term"> so the plug-in animation can find it. A
// label with `revealed` set draws its number as its own <text>, so the number
// can blur and scale in and out on its own.
const NODE_RADIUS = 14
const INPUT_X = 170
const OUTPUT_X = 370
const ROW_Y = 64
const LABEL_GAP = 14

function Label({
  term,
  name,
  value,
  revealed,
  x,
  y,
  anchor,
  muted,
}: {
  term: Term
  name: string
  value?: number | null
  revealed?: boolean
  x: number
  y: number
  anchor: "start" | "middle" | "end"
  muted?: boolean
}) {
  const { active, handlers } = useTerm(term)
  const nameRef = useRef<SVGTextElement>(null)
  const [nameWidth, setNameWidth] = useState(0)
  const separate = revealed !== undefined && value != null

  // A separate number sits just after the name; measure the name once the
  // web font has loaded. Only start-anchored labels use this.
  useLayoutEffect(() => {
    if (!separate) return
    let cancelled = false
    const measure = () => {
      if (!cancelled && nameRef.current)
        setNameWidth(nameRef.current.getComputedTextLength())
    }
    measure()
    document.fonts.ready.then(measure)
    return () => {
      cancelled = true
    }
  }, [separate, name])

  return (
    <g
      className="essay-term"
      data-active={active || undefined}
      tabIndex={0}
      {...handlers}
    >
      <text
        ref={nameRef}
        x={x}
        y={y}
        textAnchor={anchor}
        dominantBaseline="central"
        className="essay-diagram-text"
      >
        <tspan className={muted ? "essay-diagram-muted" : undefined}>
          {name}
        </tspan>
        {!separate && value != null && (
          <tspan data-value={term}> {value}</tspan>
        )}
      </text>
      {separate && (
        <text
          x={x + nameWidth}
          y={y}
          dominantBaseline="central"
          className="essay-diagram-text essay-swap essay-swap-start essay-reveal"
          data-shown={revealed || undefined}
          visibility={nameWidth ? undefined : "hidden"}
          xmlSpace="preserve"
        >
          {` ${value}`}
        </text>
      )}
    </g>
  )
}

export function NetworkDiagram({
  input,
  weight,
  bias,
  output,
  outputShown,
}: {
  input?: number | null
  weight: number
  bias: number
  output?: number | null
  /** With an output, whether it has been worked out yet (animates in). */
  outputShown?: boolean
}) {
  // The edge is the weight; the nodes are the input and (with its bias) the
  // output. Each also answers to "edge" or "node" in the prose.
  const { isActive, bind } = useTermHighlight()

  const parts = [`weight ${weight}`, `bias ${bias}`]
  if (input != null) parts.unshift(`input ${input}`)
  if (output != null && outputShown !== false) parts.push(`output ${output}`)

  return (
    <figure className="essay-diagram">
      <svg
        viewBox="0 0 540 128"
        role="img"
        aria-label={`A neural network with one input node connected to one output node: ${parts.join(", ")}.`}
      >
        <line
          x1={INPUT_X + NODE_RADIUS}
          y1={ROW_Y}
          x2={OUTPUT_X - NODE_RADIUS}
          y2={ROW_Y}
          className="essay-diagram-edge"
          data-active={isActive("weight", "edge") || undefined}
          {...bind("weight", "edge")}
        />

        <circle
          cx={INPUT_X}
          cy={ROW_Y}
          r={NODE_RADIUS}
          className="essay-diagram-node"
          data-active={isActive("input", "node") || undefined}
          {...bind("input", "node")}
        />
        <circle
          cx={OUTPUT_X}
          cy={ROW_Y}
          r={NODE_RADIUS}
          className="essay-diagram-node"
          data-active={isActive("bias", "output", "node") || undefined}
          {...bind("bias", "node")}
        />

        <Label
          term="input"
          name="INPUT"
          value={input}
          x={INPUT_X - NODE_RADIUS - LABEL_GAP}
          y={ROW_Y}
          anchor="end"
          muted
        />
        <Label
          term="output"
          name="OUTPUT"
          value={output}
          revealed={outputShown}
          x={OUTPUT_X + NODE_RADIUS + LABEL_GAP}
          y={ROW_Y}
          anchor="start"
          muted
        />
        <Label
          term="weight"
          name="WEIGHT"
          value={weight}
          x={(INPUT_X + OUTPUT_X) / 2}
          y={ROW_Y - 20}
          anchor="middle"
        />
        <Label
          term="bias"
          name="BIAS"
          value={bias}
          x={OUTPUT_X}
          y={ROW_Y + NODE_RADIUS + 20}
          anchor="middle"
        />
      </svg>
    </figure>
  )
}
