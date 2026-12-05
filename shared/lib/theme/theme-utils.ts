/** One light/dark/system choice for the whole site. */
export const SITE_THEME_STORAGE_KEY = "theme"
/** Tools used to keep their own theme under this key; it is cleared on load. */
export const RETIRED_TOOLS_THEME_STORAGE_KEY = "tools-theme"

export type AppTheme = "light" | "dark" | "system"
export type ResolvedAppTheme = Exclude<AppTheme, "system">

export function resolveAppTheme(
  theme: string | undefined,
  resolvedTheme: string | undefined
): ResolvedAppTheme {
  return resolvedTheme === "dark" ? "dark" : "light"
}
