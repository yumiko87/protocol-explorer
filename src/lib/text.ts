import type { Lang, LText, Txt } from '../types'

/** Build a localised string: L('Client', 'Máy khách'). */
export const L = (en: string, vi: string): LText => ({ en, vi })

let current: Lang = 'en'
export const setLang = (l: Lang) => {
  current = l
}
export const getLang = (): Lang => current

/** Resolve a Txt into the current language. */
export const tx = (t: Txt | undefined | null): string => {
  if (t == null) return ''
  if (typeof t === 'string') return t
  return t[current] ?? t.en
}
