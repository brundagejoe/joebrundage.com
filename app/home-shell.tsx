"use client"

import { useEffect, type ReactNode } from "react"

// Wraps the home page. app/home.css styles the page and the header (which
// renders outside it) by keying off :root:has(.home-page); Safari doesn't
// reliably match that, so this also marks <html> with data-home-page while
// the home page is mounted.
export function HomeShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute("data-home-page", "")
    return () => root.removeAttribute("data-home-page")
  }, [])

  return <div className="home-page min-h-screen">{children}</div>
}
