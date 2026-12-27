"use client"

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ElementType,
  type RefObject,
} from "react"
import { INTRO_ANIMATION_ID } from "@/shared/lib/reveal-intro"

/*
 * Reveal: text rises, sharpens from a blur and fades in as it enters the
 * viewport (styles and knobs in ./reveal.css).
 *
 * What's on screen at load is animated before hydration by an inline
 * script (shared/lib/reveal-intro.ts); <Reveal> takes over from it.
 *
 * Every <Reveal> on the page shares one scheduler. Whatever is in view at
 * the same moment is revealed together, ordered top-to-bottom then
 * left-to-right and staggered by STAGGER seconds, so a page's opening and
 * each block you scroll to come in as one wave. Nothing starts until the
 * fonts have loaded and the tab is visible, so lines don't reflow mid-
 * animation and the intro isn't spent in a background tab. With reduced
 * motion on, everything appears at once.
 */

const STAGGER = 0.07
/* An element counts as in view once its top passes 96% of the viewport. */
const VIEW_FRACTION = 0.96

type Variant = "default" | "hero"

const pending = new Map<HTMLElement, number>()
let observer: IntersectionObserver | null = null
let frame = 0
let ready = false
let starting = false

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function show(el: HTMLElement, delay: number) {
  el.style.setProperty("--reveal-delay", `${delay.toFixed(2)}s`)
  el.setAttribute("data-in", "")
}

function flush() {
  frame = 0
  if (!ready || pending.size === 0) return

  const fold = window.innerHeight * VIEW_FRACTION
  const due: {
    top: number
    left: number
    bottom: number
    hidden: boolean
    el: HTMLElement
  }[] = []
  for (const el of pending.keys()) {
    const rect = el.getBoundingClientRect()
    if (rect.top < fold) {
      // display:none at this width (e.g. desktop-only nav on a phone).
      const hidden = rect.width === 0 && rect.height === 0
      due.push({
        top: rect.top,
        left: rect.left,
        bottom: rect.bottom,
        hidden,
        el,
      })
    }
  }
  // Reading order: items whose vertical spans overlap share a row and go
  // left to right (a tall button and a short name in a header line up).
  due.sort((a, b) => {
    const sameRow = a.top < b.bottom && b.top < a.bottom
    return sameRow ? a.left - b.left : a.top - b.top
  })

  let step = 0
  for (const { bottom, hidden, el } of due) {
    const base = pending.get(el) ?? 0
    pending.delete(el)
    observer?.unobserve(el)
    // Anything already scrolled past, or not displayed, appears without
    // taking a turn.
    if (bottom < 0 || hidden) {
      show(el, 0)
    } else {
      show(el, base + step * STAGGER)
      step += 1
    }
  }

  if (pending.size === 0) stopListening()
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(flush)
}

function onResize() {
  observer?.disconnect()
  observer = null
  startObserving()
  schedule()
}

function startObserving() {
  if (observer || !("IntersectionObserver" in window)) return
  observer = new IntersectionObserver(schedule, {
    rootMargin: `0px 0px ${-(1 - VIEW_FRACTION) * 100}% 0px`,
  })
  for (const el of pending.keys()) observer.observe(el)
  window.addEventListener("scroll", schedule, { passive: true })
  window.addEventListener("resize", onResize)
}

function stopListening() {
  observer?.disconnect()
  observer = null
  window.removeEventListener("scroll", schedule)
  window.removeEventListener("resize", onResize)
}

function whenVisible() {
  if (document.visibilityState === "visible") return Promise.resolve()
  return new Promise<void>((resolve) => {
    const onChange = () => {
      if (document.visibilityState !== "visible") return
      document.removeEventListener("visibilitychange", onChange)
      resolve()
    }
    document.addEventListener("visibilitychange", onChange)
  })
}

function start() {
  if (ready || starting) return
  starting = true
  const fonts = document.fonts?.ready ?? Promise.resolve()
  Promise.all([fonts, whenVisible()]).then(() =>
    // Two frames so the hidden state is painted before it transitions.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ready = true
        schedule()
      })
    )
  )
}

/*
 * The first screen is animated before hydration by the inline script in
 * shared/lib/reveal-intro.ts. Returns that animation if it ran on `el`.
 */
function introAnimation(el: HTMLElement) {
  return el.getAnimations?.().find((a) => a.id === INTRO_ANIMATION_ID)
}

/* Hand an intro-animated element over: mark it revealed underneath the
   animation (without a transition), then drop the animation once done. */
function adoptIntro(el: HTMLElement, intro: Animation) {
  el.setAttribute("data-reveal-instant", "")
  show(el, 0)
  intro.finished.then(
    () => intro.cancel(),
    () => {}
  )
}

function register(el: HTMLElement, delay: number, instant: boolean) {
  const intro = introAnimation(el)
  if (intro) {
    adoptIntro(el, intro)
    return
  }
  if (instant || prefersReducedMotion()) {
    if (instant) el.setAttribute("data-reveal-instant", "")
    show(el, 0)
    return
  }
  pending.set(el, delay)
  startObserving()
  observer?.observe(el)
  start()
  schedule()
}

function unregister(el: HTMLElement) {
  if (!pending.delete(el)) return
  observer?.unobserve(el)
  if (pending.size === 0) stopListening()
}

function useReveal(
  ref: RefObject<HTMLElement | null>,
  delay: number,
  instant = false
) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    register(el, delay, instant)
    return () => unregister(el)
  }, [ref, delay, instant])
}

type RevealProps<T extends ElementType> = {
  as?: T
  /** Seconds added before this element's turn in the stagger. */
  delay?: number
  /** "hero" moves farther, blurs more and runs longer, for a headline. */
  variant?: Variant
} & Omit<ComponentPropsWithoutRef<T>, "as">

/**
 * Reveals one element as a unit. Use it on paragraphs, list items, images:
 * anything whose lines don't need to arrive one at a time. It must render a
 * block or inline-block box (transforms don't apply to inline boxes).
 */
export function Reveal<T extends ElementType = "div">({
  as,
  delay = 0,
  variant = "default",
  ...props
}: RevealProps<T>) {
  const Tag: ElementType = as ?? "div"
  const ref = useRef<HTMLElement>(null)
  useReveal(ref, delay)
  return <Tag ref={ref} data-reveal={variant} {...props} />
}

function RevealLine({
  text,
  delay,
  variant,
  instant,
}: {
  text: string
  delay: number
  variant: Variant
  instant: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useReveal(ref, delay, instant)
  return (
    <span className="reveal-line">
      <span ref={ref} data-reveal={variant}>
        {text}
      </span>
    </span>
  )
}

type RevealLinesProps<T extends ElementType> = {
  as?: T
  /** Plain text only: it is split into the lines the browser wraps it to. */
  children: string
  delay?: number
  variant?: Variant
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children">

/**
 * Reveals a heading line by line, as it wraps at the current width. The
 * text is measured after the fonts load and re-split when the width
 * changes; lines re-split after they've been revealed show at once.
 */
export function RevealLines<T extends ElementType = "p">({
  as,
  children,
  delay = 0,
  variant = "default",
  className,
  ...props
}: RevealLinesProps<T>) {
  const Tag: ElementType = as ?? "p"
  const ref = useRef<HTMLElement>(null)
  const [lines, setLines] = useState<string[] | null>(null)
  const [instant, setInstant] = useState(false)
  const words = children.trim().split(/\s+/)

  // Word mode: measure where the browser wrapped, then switch to lines.
  useLayoutEffect(() => {
    if (lines) return
    const el = ref.current
    if (!el) return
    let cancelled = false
    const measure = () => {
      if (cancelled) return
      // Revealed as a whole by the first-screen intro: its lines show at once.
      const intro = introAnimation(el)
      if (intro) {
        intro.finished.then(
          () => intro.cancel(),
          () => {}
        )
        setInstant(true)
      }
      const grouped: string[][] = []
      let lastTop: number | null = null
      el.querySelectorAll<HTMLElement>("[data-word]").forEach((word) => {
        if (word.offsetTop !== lastTop) {
          grouped.push([])
          lastTop = word.offsetTop
        }
        grouped[grouped.length - 1].push(word.textContent ?? "")
      })
      setLines(grouped.map((line) => line.join(" ")))
    }
    // Wrapping depends on the final font, so wait for it.
    ;(document.fonts?.ready ?? Promise.resolve()).then(measure)
    return () => {
      cancelled = true
    }
  }, [lines])

  // Re-split when the width changes.
  useEffect(() => {
    const el = ref.current
    if (!el || !("ResizeObserver" in window)) return
    let width = el.clientWidth
    let timer: ReturnType<typeof setTimeout> | undefined
    const resizeObserver = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      clearTimeout(timer)
      timer = setTimeout(() => {
        setInstant(el.querySelector("[data-in]") !== null)
        setLines(null)
      }, 150)
    })
    resizeObserver.observe(el)
    return () => {
      clearTimeout(timer)
      resizeObserver.disconnect()
    }
  }, [])

  return (
    <Tag
      ref={ref}
      // Hidden as a whole until it is split; an already-revealed heading
      // that is being re-measured stays visible.
      data-reveal={lines || instant ? undefined : variant}
      className={className}
      {...props}
    >
      {lines
        ? lines.map((line, i) => (
            <RevealLine
              key={`${i}:${line}`}
              text={line}
              delay={delay}
              variant={variant}
              instant={instant}
            />
          ))
        : words.map((word, i) => (
            <span key={i}>
              {i > 0 ? " " : null}
              <span data-word>{word}</span>
            </span>
          ))}
    </Tag>
  )
}
