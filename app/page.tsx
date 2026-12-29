import { Link } from "@/shared/ui/link"
import { Reveal, RevealLines } from "@/shared/ui/reveal"
import type { Metadata } from "next"
import Image from "next/image"
import "./home.css"
import { HomeShell } from "./home-shell"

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
  figure,
  children,
}: {
  title: string
  figure?: React.ReactNode
  children: React.ReactNode
}) {
  const text = (
    <Reveal as="p">
      <strong className="project-title">{title}.</strong> {children}
    </Reveal>
  )
  if (!figure) return text
  return (
    <div className="project">
      {text}
      <Reveal className="project-figure">{figure}</Reveal>
    </div>
  )
}

export default function Page() {
  return (
    <HomeShell>
      {/* One rhythm: paragraph gap between a heading and its paragraphs and
          between paragraphs, section gap between sections (see home.css). */}
      <div className="home-column mx-auto flex max-w-[60rem] flex-col px-6 pt-6 pb-32 sm:pt-14">
        <section>
          <RevealLines as="h1" variant="hero">
            Joe Brundage
          </RevealLines>
          <Reveal as="p">
            Hello! I’m a Senior Software Engineer and I’ve been at{" "}
            <Link href="https://neighbor.com" external>
              Neighbor
            </Link>{" "}
            since my internship there in 2022. I went to Brigham Young
            University and received a Bachelor’s degree in Computer Science with
            an emphasis in animation. I like finding and working on the most
            important problems to a business. I enjoy working with people who
            are thoughtful, focused, and ambitious. I believe there are lots of
            hard problems that software can solve, and I love building those
            solutions.
          </Reveal>
        </section>

        <section>
          <RevealLines as="h2">Some projects I’ve built</RevealLines>
          <Project
            title="Bayesian A/B testing calculator"
            figure={
              <Image
                src="/illustrations/bayes.webp"
                alt="Two overlapping bell curves drawn in fine engraved contour lines, the area they share filled in solid black"
                width={520}
                height={255}
                sizes="210px"
                unoptimized
                className="ink-image"
              />
            }
          >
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
          <Project
            title="Raytracer"
            figure={
              <Image
                src="/illustrations/raytracer.webp"
                alt="A mirror sphere and a glass sphere on a checkerboard floor that fades into the page, drawn in pen and ink"
                width={520}
                height={268}
                sizes="210px"
                unoptimized
                className="ink-image"
              />
            }
          >
            I built this for a class{" "}
            <Link
              href="https://github.com/brundagejoe/cs455-raytracer"
              external
            >
              my senior year in college
            </Link>
            , but had fun going above and beyond implementing full brute force
            path tracing. Building a raytracer from scratch in C++ makes you
            think hard about performance and tests that you really know your
            linear algebra. This was built before agentic coding was a thing,
            but I highly recommend people try and do it themselves.
          </Project>
          <Project
            title="Connect Actor Game"
            figure={
              <Image
                src="/illustrations/connect.webp"
                alt="A lattice of engraved spheres with one straight path between two endpoints picked out in solid black"
                width={520}
                height={253}
                sizes="210px"
                unoptimized
                className="ink-image"
              />
            }
          >
            This is one of my family’s{" "}
            <Link href="https://brundagejoe.github.io/connect-actors/" external>
              favorite games to play
            </Link>
            , and building a web version of it has made us play it so much more
            (in part, because it settles arguments). It’s simple and fun.
            Probably my most used project.
          </Project>
          <Project
            title="My local dev setup"
            figure={
              <Image
                src="/illustrations/devsetup.webp"
                alt="A cluster of sculpted mechanical keycaps drawn in pen and ink, the Escape key in solid black and one key marked with a colon"
                width={520}
                height={411}
                sizes="210px"
                unoptimized
                className="ink-image"
              />
            }
          >
            I love{" "}
            <Link href="https://www.superlogical.com/rex" external>
              Rex
            </Link>{" "}
            and have a couple things that make my development flow run smoothly.
            I use{" "}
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
          <Project
            title="Animated short film"
            figure={
              <Image
                src="/illustrations/film.webp"
                alt="A fire drawn in pen and ink that is built from coarse voxel cubes on the left and resolves into natural, licking flames and smoke on the right"
                width={520}
                height={223}
                sizes="210px"
                unoptimized
                className="ink-image"
              />
            }
          >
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
        </section>

        <section id="contact" className="scroll-mt-16">
          <RevealLines as="h2">Contact me</RevealLines>
          <Reveal as="p">
            You can email me{" "}
            <Link href="mailto:joebrundage@icloud.com">here</Link> or message me
            on{" "}
            <Link href="https://linkedin.com/in/brundagejoe" external>
              LinkedIn here
            </Link>
            .
          </Reveal>
        </section>
      </div>
    </HomeShell>
  )
}
