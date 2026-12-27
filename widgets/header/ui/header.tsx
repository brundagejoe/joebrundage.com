"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"

import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Reveal } from "@/shared/ui/reveal"
import { ThemeToggle } from "./theme-toggle"

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const pathname = usePathname()
  const currentPathname = pathname ?? ""

  // The home page has its own restyled header (app/home.css) and name.
  const isHome = currentPathname === "/"
  const navItems = [{ href: "/tools", label: "Tools" }]

  const isActive = (href: string) => currentPathname === href

  return (
    <>
      <header
        data-site-header
        className="fixed top-0 left-0 right-0 z-50 border-b border-current/15 bg-background">
        <div className="mx-auto max-w-7xl px-6">
          <div className="site-header-bar flex h-16 items-center justify-between">
            {/* Logo/Name */}
            {/* Each item is wrapped (a div, not a span: .site-header-bar > span
                is styled) so the entrance never slows the links' hover fade. */}
            <Reveal>
              <Link
                href="/"
                className="site-header-name text-[1.2rem] transition-opacity hover:opacity-70"
              >
                {isHome ? "joebrundage.com" : "Joe Brundage"}
              </Link>
            </Reveal>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              {navItems.map((item) => (
                <Reveal key={item.href}>
                  <Link
                    href={item.href}
                    data-active={isActive(item.href) || undefined}
                    className={cn(
                      "site-header-link plate-label text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-70 transition-opacity hover:opacity-100",
                      isActive(item.href) && "opacity-100"
                    )}
                  >
                    {item.label}
                  </Link>
                </Reveal>
              ))}
              <Reveal>
                <ThemeToggle />
              </Reveal>
            </nav>

            {/* Mobile Menu Button */}
            <Reveal className="md:hidden flex items-center gap-2">
              <ThemeToggle />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </Button>
            </Reveal>
          </div>
        </div>
      </header>

      {/* Mobile Menu - Full Screen */}
      <div
        data-site-header
        className={cn(
          "fixed inset-0 bg-background z-50 md:hidden",
          "transition-opacity duration-300",
          mobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Menu Header */}
          <div className="site-header-bar flex h-16 items-center justify-between border-b border-current/15 px-6">
            <span className="plate-label text-[0.8rem] font-medium uppercase tracking-[0.1em] opacity-70">
              Menu
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X className="size-5" />
            </Button>
          </div>

          {/* Menu Navigation */}
          <nav className="flex flex-col gap-6 px-6 pt-8">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                data-active={isActive(item.href) || undefined}
                className={cn(
                  "site-header-link text-left text-[1.75rem] opacity-70 transition-opacity hover:opacity-100",
                  isActive(item.href) && "opacity-100"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </>
  )
}
