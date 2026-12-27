import "@fontsource/departure-mono/400.css"
import "../home.css"
import "./essays.css"
import { HomeShell } from "../home-shell"

// Every essay shares the home page's typography and column (app/home.css).
export default function EssaysLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <HomeShell>
      <article className="home-column mx-auto flex max-w-[60rem] flex-col px-6 pt-6 pb-32 sm:pt-14">
        {children}
      </article>
    </HomeShell>
  )
}
