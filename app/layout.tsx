import type { Metadata } from "next"
import {
  Source_Code_Pro,
  Source_Sans_3,
  Source_Serif_4,
} from "next/font/google"
import localFont from "next/font/local"
import "./globals.css"
import "./site-chrome.css"
import "@/shared/ui/reveal.css"
import { SITE_NAME, SITE_URL } from "@/shared/lib/metadata"
import { REVEAL_INTRO_SCRIPT } from "@/shared/lib/reveal-intro"
import { AppQueryProvider } from "@/shared/lib/query"
import {
  RETIRED_TOOLS_THEME_STORAGE_KEY,
  SITE_THEME_STORAGE_KEY,
  ThemeProvider,
} from "@/shared/lib/theme"
import { HeaderRouter } from "@/widgets/header"
import { Analytics } from "@vercel/analytics/react"

// Allo (header and home page) is on every page, so it's the one preloaded.
// app/fonts/allo-latin.woff2 is allo-font's AlloVariableFriendly (roundness
// fixed at 50, the only value the site uses) subset to Latin with every
// axis and OpenType feature kept: 177 KB instead of 926 KB. Rebuild it with
//   pyftsubset node_modules/allo-font/fonts/webfonts/AlloVariableFriendly.woff2 \
//     --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2318,U+2325,U+21E7,U+FEFF,U+FFFD" \
//     --layout-features='*' --flavor=woff2 --output-file=app/fonts/allo-latin.woff2
// Licence: app/fonts/ALLO-OFL.txt.
const allo = localFont({
  src: "./fonts/allo-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-allo",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
})

// The Source fonts are only used on tool pages: don't preload them everywhere.
const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  preload: false,
})

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-plate-serif",
  display: "swap",
  preload: false,
})

const sourceCode = Source_Code_Pro({
  subsets: ["latin"],
  variable: "--font-code",
  display: "swap",
  preload: false,
})

const HOME_TITLE = "Joe Brundage — Software Engineer"
const HOME_DESCRIPTION =
  "Joe Brundage is a software engineer at Neighbor working on performance, experimentation, and technical SEO for large consumer-facing systems."

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: `%s — ${SITE_NAME}`,
  },
  description: HOME_DESCRIPTION,
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    siteName: SITE_NAME,
    type: "website",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${allo.variable} ${sourceSans.variable} ${sourceCode.variable} ${sourceSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  // One theme for the whole site; tools no longer keep their own.
                  var storageKey = '${SITE_THEME_STORAGE_KEY}';
                  localStorage.removeItem('${RETIRED_TOOLS_THEME_STORAGE_KEY}');
                  var defaultTheme = 'system';
                  var theme = localStorage.getItem(storageKey) || defaultTheme;

                  // Terminal was retired; anyone who saved it goes back to system.
                  if (theme === 'terminal') {
                    theme = 'system';
                    localStorage.setItem(storageKey, 'system');
                  }

                  var resolvedTheme = theme === 'system'
                    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
                    : theme;

                  document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
                } catch (e) {}
                // Lets <Reveal> hide content before it animates in; without
                // JavaScript this never runs and everything stays visible.
                // Reduced motion: never hide anything.
                if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                  document.documentElement.setAttribute('data-reveal-js', '');
                }
              })();
            `,
          }}
        />
      </head>
      <body className="plate antialiased">
        <AppQueryProvider>
          <ThemeProvider>
            <HeaderRouter />
            {children}
          </ThemeProvider>
        </AppQueryProvider>
        {/* After the content: animates the first screen in before hydration. */}
        <script dangerouslySetInnerHTML={{ __html: REVEAL_INTRO_SCRIPT }} />
        <Analytics />
      </body>
    </html>
  )
}
