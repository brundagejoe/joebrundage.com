import type { Metadata } from "next"
import { Formula } from "./formula"
import { NetworkDiagram } from "./network-diagram"
import { PlugInExample } from "./plug-in-example"
import { TermHighlightProvider, TermWord } from "./term-highlight"

const TITLE = "How Neural Networks Work"
const DESCRIPTION = "An essay on how neural networks work."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "article" },
  alternates: { canonical: "/essays/neural-networks" },
}

export default function Page() {
  return (
    <section>
      <h1>How neural networks work</h1>
      <p>
        The purpose of this essay is to give you an intuition for how neural
        networks work and how people use them.
      </p>
      <p>
        Imagine you are trying to convert Fahrenheit to Celsius, but you don’t
        know the conversion formula. You do know a few numbers: water boils
        at 212°F, which is 100°C, and freezes at 32°F, which is 0°C. With these
        two pieces of information and a very basic neural network, we can
        convert from one to the other.
      </p>
      <TermHighlightProvider>
        <p>
          A neural network is a network of{" "}
          <TermWord term="node">nodes</TermWord> connected by{" "}
          <TermWord term="edge">edges</TermWord>. Each node has a{" "}
          <TermWord term="bias">bias</TermWord>, and each edge has a{" "}
          <TermWord term="weight">weight</TermWord>. When you first
          set up a neural network, it knows nothing. But as you train it, it
          becomes more accurate.
        </p>
        <p>Here’s the most basic neural network you can make, untrained:</p>
        <NetworkDiagram weight={0} bias={0} />
        <p>Mathematically, this is the following formula:</p>
        <Formula />
      </TermHighlightProvider>
      <p>
        But because it’s untrained, it’s terrible. Let’s try our first sample
        point: 212°F to 100°C.
      </p>
      <PlugInExample input={212} weight={0} bias={0} />
      <p>
        See, awful! But that’s expected and okay, because we have to train it,
        and the first step in training it is to quantify how awful it actually
        is.
      </p>
      {/* Placeholder text, to be replaced as the essay is written. */}
      <p>
        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do
        eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
        enim ad minim veniam, quis nostrud exercitation ullamco laboris
        nisi ut aliquip ex ea commodo consequat.
      </p>
      <p>
        Duis aute irure dolor in reprehenderit in voluptate velit esse
        cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat
        cupidatat non proident, sunt in culpa qui officia deserunt
        mollit anim id est laborum.
      </p>
      <p>
        Sed ut perspiciatis unde omnis iste natus error sit voluptatem
        accusantium doloremque laudantium, totam rem aperiam, eaque ipsa
        quae ab illo inventore veritatis et quasi architecto beatae
        vitae dicta sunt explicabo.
      </p>
      <p>
        Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit
        aut fugit, sed quia consequuntur magni dolores eos qui ratione
        voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem
        ipsum quia dolor sit amet.
      </p>
      <p>
        At vero eos et accusamus et iusto odio dignissimos ducimus qui
        blanditiis praesentium voluptatum deleniti atque corrupti quos
        dolores et quas molestias excepturi sint occaecati cupiditate
        non provident.
      </p>
      <p>
        Similique sunt in culpa qui officia deserunt mollitia animi, id
        est laborum et dolorum fuga. Et harum quidem rerum facilis est
        et expedita distinctio. Nam libero tempore, cum soluta nobis est
        eligendi optio.
      </p>
    </section>
  )
}
