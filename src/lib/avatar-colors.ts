/** How many avatar colour pairs titan.css defines (--avatar-1 to --avatar-8). */
const PAIRS = 8

/**
 * The avatar colours for a person, fixed by their name, so the same person
 * shows the same colour on every screen. Pass the result to the library Avatar's `colors`.
 */
export function avatarColors(key: string) {
  let h = 0x811c9dc5 // FNV-1a: a stable pick from the key
  for (const ch of key.trim().toLowerCase()) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  const n = ((h >>> 0) % PAIRS) + 1
  return { fill: `var(--avatar-${n})`, text: `var(--avatar-${n}-foreground)` }
}
