import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  categoryCopy,
  detectLocale,
  persistLocale,
  t,
  type Locale,
} from "./i18n"
import type { CategoryId } from "./types"

interface LocaleApi {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  t: (key: string, vars?: Record<string, string | number>) => string
  category: (id: CategoryId) => { label: string; blurb: string }
}

const LocaleContext = createContext<LocaleApi | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const initial = detectLocale()
    persistLocale(initial)
    return initial
  })

  const setLocale = useCallback((next: Locale) => {
    persistLocale(next)
    setLocaleState(next)
  }, [])

  const toggleLocale = useCallback(() => {
    setLocale(locale === "es" ? "en" : "es")
  }, [locale, setLocale])

  const value = useMemo<LocaleApi>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: (key, vars) => t(locale, key, vars),
      category: (id) => categoryCopy(locale, id),
    }),
    [locale, setLocale, toggleLocale],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error("useLocale needs LocaleProvider")
  return ctx
}
