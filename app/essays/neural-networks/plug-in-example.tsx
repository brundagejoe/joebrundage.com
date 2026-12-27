"use client"

import { RotateCcw } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/shared/ui/button"
import { Formula } from "./formula"
import { NetworkDiagram } from "./network-diagram"
import { TermHighlightProvider, type Term } from "./term-highlight"

// Runs one sample through the network: when the figure scrolls into view,
// the input, weight and bias drop out of the diagram into their places in the
// formula, then the formula (and the diagram's output) show the answer.
//
// Choreography for each number: a copy falls from the diagram; partway down,
// the word in its slot blurs away so the slot is empty when it arrives; the
// copy settles from blue to the text colour and, on landing, is swapped for
// the slot's own number at the same spot, so there is never a second fade.
//
// Easing follows the site's motion rules: strong ease-in-out for things
// travelling across the screen.
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)"
const FALL_MS = 620
const STAGGER_MS = 160
const CLEAR_AT = 0.45 // how far into the fall the word starts to leave
// The answer is the payoff, so it gets a beat after the last landing and a
// slower reveal in the formula and the diagram together (see .essay-reveal
// in essays.css).
const ANSWER_DELAY_MS = 380
const FALLING: Term[] = ["input", "weight", "bias"]

export function PlugInExample({
  input,
  weight,
  bias,
}: {
  input: number
  weight: number
  bias: number
}) {
  const output = input * weight + bias
  const rootRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  // Slots whose word is leaving, and slots showing their number.
  const [clearing, setClearing] = useState<Term[]>([])
  const [shown, setShown] = useState<Term[]>([])
  // Off under reduced motion: nothing falls, so numbers fade in instead.
  const [falling, setFalling] = useState(true)

  const stop = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    layerRef.current?.getAnimations({ subtree: true }).forEach((a) => a.cancel())
    layerRef.current?.replaceChildren()
  }, [])

  const play = useCallback(() => {
    const root = rootRef.current
    const layer = layerRef.current
    if (!root || !layer) return
    stop()
    setClearing([])
    setShown([])

    const later = (fn: () => void, ms: number) =>
      timers.current.push(window.setTimeout(fn, ms))
    const add =
      (term: Term) =>
      (current: Term[]): Term[] =>
        current.includes(term) ? current : [...current, term]
    const land = (term: Term) => setShown(add(term))

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    setFalling(!reduceMotion)
    if (reduceMotion) {
      setShown([...FALLING, "output"])
      return
    }

    FALLING.forEach((term, i) => {
      later(() => {
        const from = root.querySelector(`[data-value="${term}"]`)
        const to = root.querySelector<HTMLElement>(`[data-slot="${term}"]`)
        if (!from || !to) return land(term)

        const box = root.getBoundingClientRect()
        const a = from.getBoundingClientRect()
        const b = to.getBoundingClientRect()

        // A copy of the number, centred on its spot in the diagram, falls to
        // the centre of its slot in the formula.
        const copy = document.createElement("span")
        copy.className = "essay-falling-number"
        copy.textContent = to.textContent
        copy.style.left = `${a.left + a.width / 2 - box.left}px`
        copy.style.top = `${a.top + a.height / 2 - box.top}px`
        layer.append(copy)

        const dx = b.left + b.width / 2 - (a.left + a.width / 2)
        const dy = b.top + b.height / 2 - (a.top + a.height / 2)
        // Start at the diagram's (smaller) text size and grow into the slot.
        const startScale = a.height / b.height
        const at = (x: number, y: number, scale: number) =>
          `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${scale})`
        const brand = getComputedStyle(copy).color
        const text = getComputedStyle(to).color

        copy.animate(
          [
            { transform: at(0, 0, startScale), color: brand },
            { color: brand, offset: 0.55 },
            { transform: at(dx, dy, 1), color: text },
          ],
          { duration: FALL_MS, easing: EASE_IN_OUT, fill: "forwards" }
        )
        // A quick fade and un-blur as the copy lifts off the diagram.
        copy.animate(
          [
            { opacity: 0, filter: "blur(2px)" },
            { opacity: 1, filter: "blur(0px)" },
          ],
          { duration: 120, easing: "ease-out", fill: "forwards" }
        )

        later(() => setClearing(add(term)), FALL_MS * CLEAR_AT)
        later(() => {
          land(term)
          copy.remove()
        }, FALL_MS)
      }, i * STAGGER_MS)
    })

    const answerAt = (FALLING.length - 1) * STAGGER_MS + FALL_MS + ANSWER_DELAY_MS
    later(() => land("output"), answerAt)
  }, [stop])

  // Play once, the first time the whole figure has scrolled up past the
  // bottom third of the screen, so the reader is actually looking at it.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        play()
      },
      { threshold: 0.95, rootMargin: "0px 0px -33% 0px" }
    )
    observer.observe(root)
    return () => {
      observer.disconnect()
      stop()
    }
  }, [play, stop])

  return (
    <TermHighlightProvider>
      <div ref={rootRef} className="essay-plug-in">
        <NetworkDiagram
          input={input}
          weight={weight}
          bias={bias}
          output={output}
          outputShown={shown.includes("output")}
        />
        <Formula
          values={{ input, weight, bias, output }}
          shown={shown}
          clearing={clearing}
          handedOff={falling ? FALLING : []}
        />
        <div ref={layerRef} className="essay-falling-layer" aria-hidden />
        <Button
          variant="ghost"
          size="icon-sm"
          className="essay-replay"
          onClick={play}
          aria-label="Replay the animation"
        >
          <RotateCcw />
        </Button>
      </div>
    </TermHighlightProvider>
  )
}
