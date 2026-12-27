import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useState } from "react"

import { Button } from "@/shared/ui/button"
import { Reveal, RevealLines } from "@/shared/ui/reveal"
import "@/shared/ui/reveal.css"
import { StorySurface } from "./helpers"

// app/layout.tsx sets this from an inline script; Storybook has no layout.
if (typeof document !== "undefined") {
  document.documentElement.setAttribute("data-reveal-js", "")
}

const meta = {
  title: "Components/Reveal",
  component: Reveal,
  tags: ["autodocs"],
} satisfies Meta<typeof Reveal>

export default meta

type Story = StoryObj<typeof meta>

function Replay({ children }: { children: React.ReactNode }) {
  const [run, setRun] = useState(0)
  return (
    <StorySurface>
      <Button variant="outline" onClick={() => setRun((n) => n + 1)}>
        Replay
      </Button>
      <div key={run} className="mt-8 flex max-w-xl flex-col gap-4">
        {children}
      </div>
    </StorySurface>
  )
}

export const Page: Story = {
  render: () => (
    <Replay>
      <RevealLines as="h1" variant="hero" className="text-4xl">
        Long-term bets to improve the world, one line at a time
      </RevealLines>
      <Reveal as="p">
        Each paragraph rises a few pixels, sharpens from a blur and fades in.
        Everything in view at once is staggered top to bottom.
      </Reveal>
      <Reveal as="p">
        A second paragraph arrives a beat after the first.
      </Reveal>
    </Replay>
  ),
}

export const Scaled: Story = {
  render: () => (
    <Replay>
      <div style={{ "--reveal-scale": 0.985 } as React.CSSProperties}>
        <Reveal as="p">
          The same entrance with --reveal-scale set to 0.985 on an ancestor.
        </Reveal>
      </div>
    </Replay>
  ),
}
