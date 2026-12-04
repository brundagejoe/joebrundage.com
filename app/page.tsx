import { Link } from "@/shared/ui/link"
import { Row, Section } from "@/shared/ui/plate"
import type { Metadata } from "next"

// The title comes from the root layout default; the description and
// canonical are home-specific so they don't leak to other routes.
const DESCRIPTION = "My homepage."

export const metadata: Metadata = {
  description: DESCRIPTION,
  openGraph: { description: DESCRIPTION },
  alternates: { canonical: "/" },
}

function Project({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <Row>
      <p className="mt-6 max-w-[35em]">
        <strong className="font-semibold">{title}.</strong> {children}
      </p>
    </Row>
  )
}

export default function Page() {
  return (
    <div className="min-h-screen pt-16">
      <div className="mx-auto max-w-[60rem] px-6 pt-14 pb-32">
        <Row>
          <h1 className="text-[1.9rem] leading-tight">Joe Brundage</h1>
          <p className="mt-6 max-w-[35em] text-[1.35rem] leading-[1.4]">
            Hello! I’m a Senior Software Engineer and I’ve been at{" "}
            <Link href="https://neighbor.com" external>
              Neighbor
            </Link>{" "}
            since my internship there in 2022. I went to Brigham Young
            University and received a Bachelor’s degree in Computer Science,
            with an emphasis in animation. I like finding and working on the
            most important problems to a business. I enjoy working with people
            who are thoughtful, focused, and ambitious. I believe there are
            lots of hard problems that software can solve, and I love building
            those solutions.
          </p>
        </Row>

        <Section>Some projects I’ve built</Section>
        <Project title="Bayesian A/B testing calculator">
          Bayesian statistics helps you make good decisions in low information
          environments. Running tests through this calculator allows you to
          quantify risks and take action quickly. You can either download the
          CLI and give your agent access to it{" "}
          <Link href="https://github.com/brundagejoe/bayes-ab" external>
            here
          </Link>{" "}
          or you can use a{" "}
          <Link href="/tools/bayesian-ab-test">web version of it</Link>.
        </Project>
        <Project title="Raytracer">
          I built this for a class{" "}
          <Link href="https://github.com/brundagejoe/cs455-raytracer" external>
            my senior year in college
          </Link>
          , but had fun going above and beyond implementing full brute force
          path tracing. Building a raytracer from scratch in C++ makes you think
          hard about performance, and tests that you really know your linear
          algebra. This was built before agentic coding was a thing, but I
          highly recommend people try and do it themselves.
        </Project>
        <Project title="Connect Actor Game">
          This is one of my family’s{" "}
          <Link href="https://brundagejoe.github.io/connect-actors/" external>
            favorite games to play
          </Link>
          , and building a web version of it has made us play it so much more
          (in part, because it settles arguments).
          It’s simple and fun. Probably my most used project.
        </Project>
        <Project title="My local dev setup">
          I love{" "}
          <Link href="https://www.superlogical.com/rex" external>
            Rex
          </Link>{" "}
          and have a couple things that make my development flow run
          smoothly. I use{" "}
          <Link href="https://hunk.dev" external>
            Hunk
          </Link>{" "}
          and{" "}
          <Link href="https://github.com/brundagejoe/neovim" external>
            Neovim
          </Link>
          , and with that have two plugins,{" "}
          <Link href="https://github.com/brundagejoe/hunk-rex" external>
            hunk-rex
          </Link>{" "}
          and{" "}
          <Link href="https://github.com/brundagejoe/nvim-review" external>
            nvim-review
          </Link>
          . Both of these allow you to take code you’re looking at and
          immediately put it into an active Claude Code session.
        </Project>
        <Project title="Animated short film">
          I was an FX Technical Director on a capstone project,{" "}
          <Link href="https://animation.byu.edu/the-witchs-cat-2023" external>
            The Witch’s Cat
          </Link>
          . I designed, simulated, and rendered all the fire throughout the
          short. I used{" "}
          <Link href="https://www.sidefx.com/products/houdini/" external>
            Houdini
          </Link>{" "}
          for all the pyro solvers.
        </Project>

        <div id="contact" className="scroll-mt-16">
          <Section>Contact me</Section>
          <Row>
            <p className="mt-4 max-w-[35em]">
              You can email me{" "}
              <Link href="mailto:joebrundage@icloud.com">here</Link> or message
              me on{" "}
              <Link href="https://linkedin.com/in/brundagejoe" external>
                LinkedIn here
              </Link>
              .
            </p>
          </Row>
        </div>
      </div>
    </div>
  )
}
