"use client"

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react"

// Links words (in the prose and the formula) to the parts of a diagram they
// name: pointing at (or focusing) one lights up the others. One element can
// stand for several terms; the input node is both "input" and a "node".
export type Term = "input" | "weight" | "bias" | "output" | "node" | "edge"

type TermState = [Term[], Dispatch<SetStateAction<Term[]>>]

const TermContext = createContext<TermState | null>(null)

export function TermHighlightProvider({ children }: { children: ReactNode }) {
  const state = useState<Term[]>([])
  return <TermContext.Provider value={state}>{children}</TermContext.Provider>
}

export function useTermHighlight() {
  const state = useContext(TermContext)
  if (!state)
    throw new Error("useTermHighlight must be used in TermHighlightProvider")
  const [active, setActive] = state

  const isActive = useCallback(
    (...terms: Term[]) => terms.some((term) => active.includes(term)),
    [active]
  )

  /** Pointer and focus handlers that make `terms` the highlighted ones. */
  const bind = (...terms: Term[]) => {
    const clear = () =>
      setActive((current) =>
        current.length === terms.length &&
        current.every((term, i) => term === terms[i])
          ? []
          : current
      )
    return {
      onPointerEnter: () => setActive(terms),
      onPointerLeave: clear,
      onFocus: () => setActive(terms),
      onBlur: clear,
    }
  }

  return { isActive, bind }
}

/** One term: whether it is lit, and the handlers that light it. */
export function useTerm(term: Term) {
  const { isActive, bind } = useTermHighlight()
  return { active: isActive(term), handlers: bind(term) }
}

/** A word in running prose that names a part of a diagram. */
export function TermWord({
  term,
  children,
}: {
  term: Term
  children: ReactNode
}) {
  const { active, handlers } = useTerm(term)
  return (
    <span
      className="essay-term essay-prose-term"
      data-active={active || undefined}
      tabIndex={0}
      {...handlers}
    >
      {children}
    </span>
  )
}
