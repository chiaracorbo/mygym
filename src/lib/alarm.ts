// Suono, vibrazione e Wake Lock. Tutto con fallback silenzioso.

let ctx: AudioContext | null = null

/** Va chiamata da un gesto dell'utente (tap) per sbloccare l'audio sui telefoni. */
export function primeAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    /* audio non disponibile */
  }
}

export function beep() {
  try {
    primeAudio()
    if (!ctx) return
    const t0 = ctx.currentTime
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = i === 2 ? 1175 : 880
      const s = t0 + i * 0.28
      gain.gain.setValueAtTime(0.0001, s)
      gain.gain.exponentialRampToValueAtTime(0.5, s + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, s + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(s)
      osc.stop(s + 0.24)
    }
  } catch {
    /* ignora */
  }
}

export function vibrate() {
  try {
    navigator.vibrate?.([300, 120, 300, 120, 500])
  } catch {
    /* ignora */
  }
}

type Sentinel = { release: () => Promise<void>; released?: boolean }
let lock: Sentinel | null = null

export async function acquireWakeLock() {
  try {
    const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } }).wakeLock
    if (!wl || (lock && !lock.released)) return
    lock = await wl.request('screen')
  } catch {
    lock = null // non supportato o negato: nessun errore visibile
  }
}

export async function releaseWakeLock() {
  try {
    await lock?.release()
  } catch {
    /* ignora */
  }
  lock = null
}
