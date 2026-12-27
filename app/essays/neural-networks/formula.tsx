"use client"

import { useTerm, type Term } from "./term-highlight"

type FormulaTerm = "input" | "weight" | "bias" | "output"

const WORDS: Record<FormulaTerm, string> = {
  input: "input",
  weight: "weight",
  bias: "bias",
  output: "output",
}

// One slot of the formula. With a value, the word and the number share a
// grid cell and cross-fade, so swapping one for the other never shifts the
// line. The number is marked data-slot so the plug-in animation can aim at it.
function Slot({
  term,
  value,
  shown,
  clearing,
  handedOff,
}: {
  term: FormulaTerm
  value?: number
  shown: boolean
  clearing: boolean
  handedOff: boolean
}) {
  const { active, handlers } = useTerm(term)
  return (
    <span
      className="essay-term essay-formula-word"
      data-active={active || undefined}
      data-shown={shown || undefined}
      data-clearing={clearing || undefined}
      data-handed-off={handedOff || undefined}
      data-reveal={term === "output" || undefined}
      tabIndex={0}
      {...handlers}
    >
      <span className="essay-formula-name">{WORDS[term]}</span>
      {value != null && (
        <span className="essay-formula-value" data-slot={term}>
          {value}
        </span>
      )}
    </span>
  )
}

// input × weight + bias = output, each word linked to the diagram above.
// Pass values to plug numbers in. `shown` says which numbers are showing,
// `clearing` which words have started to leave ahead of their number, and
// `handedOff` which numbers arrive as a falling copy (so they appear at once,
// taking the copy's place, rather than fading in).
export function Formula({
  values,
  shown = [],
  clearing = [],
  handedOff = [],
}: {
  values?: Partial<Record<Term, number>>
  shown?: Term[]
  clearing?: Term[]
  handedOff?: Term[]
}) {
  const slot = (term: FormulaTerm) => (
    <Slot
      term={term}
      value={values?.[term]}
      shown={shown.includes(term)}
      clearing={clearing.includes(term)}
      handedOff={handedOff.includes(term)}
    />
  )
  return (
    <figure className="essay-diagram essay-formula">
      {slot("input")} × {slot("weight")} + {slot("bias")} = {slot("output")}
    </figure>
  )
}
