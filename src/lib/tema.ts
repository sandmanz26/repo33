import { native } from './files'
export type Tema = 'ikut' | 'terang' | 'gelap'
const mq = matchMedia('(prefers-color-scheme: dark)')
let kini: Tema = 'ikut'
export function terapkanTema(t: Tema) {
  kini = t
  const gelap = t === 'gelap' || (t === 'ikut' && mq.matches)
  document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang'
  if (native) import('@capacitor/status-bar').then(({ StatusBar, Style }) => StatusBar.setStyle({ style: gelap ? Style.Dark : Style.Light })).catch(() => {})
}
mq.addEventListener('change', () => terapkanTema(kini))
