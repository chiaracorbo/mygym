// Genera le icone PNG della PWA senza dipendenze esterne.
// Disegno originale: manubrio scuro su disco lime, sfondo quasi nero.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [11, 11, 12]
const LIME = [220, 245, 99]
const INK = [17, 18, 8]

function crc32(buf) {
  let c, crc = 0xffffffff
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    crc = (crc >>> 8) ^ c
  }
  return (crc ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel((x + 0.5) / size, (y + 0.5) / size, 1 / size)
      const i = y * (size * 4 + 1) + 1 + x * 4
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ])
}
const clamp = (v) => Math.max(0, Math.min(1, v))
// distanza firmata da un rettangolo arrotondato centrato in (cx, cy)
function sdRoundRect(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

function dumbbell(x, y, s) {
  // s = fattore di scala del disegno (1 = riempie il disco)
  const cx = 0.5, cy = 0.5
  const X = (x - cx) / s + cx, Y = (y - cy) / s + cy
  const parts = [
    sdRoundRect(X, Y, 0.5, 0.5, 0.2, 0.035, 0.02),     // barra
    sdRoundRect(X, Y, 0.27, 0.5, 0.045, 0.17, 0.03),   // dischi grandi
    sdRoundRect(X, Y, 0.73, 0.5, 0.045, 0.17, 0.03),
    sdRoundRect(X, Y, 0.185, 0.5, 0.03, 0.11, 0.025),  // dischi piccoli
    sdRoundRect(X, Y, 0.815, 0.5, 0.03, 0.11, 0.025),
  ]
  return Math.min(...parts) * s
}

function icon({ maskable }) {
  return (x, y, px) => {
    const discR = maskable ? 0.5 * Math.SQRT2 : 0.42
    const dDisc = Math.hypot(x - 0.5, y - 0.5) - discR
    let col = BG
    col = mix(col, LIME, clamp(0.5 - dDisc / px))
    const scale = maskable ? 0.62 : 0.78
    const dBell = dumbbell(x, y, scale)
    col = mix(col, INK, clamp(0.5 - dBell / px))
    return [...col, 255]
  }
}

writeFileSync('public/icon-192.png', png(192, icon({ maskable: false })))
writeFileSync('public/icon-512.png', png(512, icon({ maskable: false })))
writeFileSync('public/icon-maskable-512.png', png(512, icon({ maskable: true })))
writeFileSync('public/apple-touch-icon.png', png(180, icon({ maskable: true })))
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0b0c"/><circle cx="32" cy="32" r="27" fill="#dcf563"/><g fill="#111208"><rect x="19" y="29.5" width="26" height="5" rx="2"/><rect x="18" y="21" width="6" height="22" rx="2"/><rect x="40" y="21" width="6" height="22" rx="2"/><rect x="13" y="25" width="4" height="14" rx="2"/><rect x="47" y="25" width="4" height="14" rx="2"/></g></svg>\n`)
console.log('icone generate')
