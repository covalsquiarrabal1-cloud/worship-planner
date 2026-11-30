// Helpers shared by the automatic setlist generators (/api/gerar-louvores)

export const DEFAULT_SONG_COUNT = 4
export const MAX_SONG_COUNT = 10

// Number of songs for a scale type; falls back to 4 when the column is missing/empty
export function getSongCount(scaleType: { song_count?: number | null } | null | undefined): number {
  const n = Number(scaleType?.song_count)
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SONG_COUNT
  return Math.min(Math.floor(n), MAX_SONG_COUNT)
}

function pick<T>(options: T[]): T {
  return options[Math.floor(Math.random() * options.length)]
}

// Worship type for each position: starts with CELEBRAÇÃO, moves to DECLARAÇÃO,
// ends with ADORAÇÃO (or CEIA on communion services)
export function chooseWorshipOrder(isCeia: boolean, count: number = DEFAULT_SONG_COUNT): string[] {
  const last = isCeia ? 'CEIA' : 'ADORAÇÃO'

  if (count === 1) return [last]
  if (count === 2) return ['CELEBRAÇÃO', last]
  if (count === 3) {
    return pick(isCeia
      ? [['CELEBRAÇÃO', 'DECLARAÇÃO', 'CEIA'], ['CELEBRAÇÃO', 'ADORAÇÃO', 'CEIA']]
      : [['CELEBRAÇÃO', 'DECLARAÇÃO', 'ADORAÇÃO'], ['CELEBRAÇÃO', 'CELEBRAÇÃO', 'ADORAÇÃO']])
  }
  if (count === 4) {
    return pick(isCeia
      ? [
          ['CELEBRAÇÃO', 'CELEBRAÇÃO', 'DECLARAÇÃO', 'CEIA'],
          ['CELEBRAÇÃO', 'DECLARAÇÃO', 'DECLARAÇÃO', 'CEIA'],
          ['CELEBRAÇÃO', 'DECLARAÇÃO', 'ADORAÇÃO', 'CEIA'],
        ]
      : [
          ['CELEBRAÇÃO', 'CELEBRAÇÃO', 'DECLARAÇÃO', 'ADORAÇÃO'],
          ['CELEBRAÇÃO', 'DECLARAÇÃO', 'DECLARAÇÃO', 'ADORAÇÃO'],
          ['CELEBRAÇÃO', 'DECLARAÇÃO', 'ADORAÇÃO', 'ADORAÇÃO'],
        ])
  }

  // 5+ songs: ~40% celebração, ~30% declaração, rest adoração (4th one CEIA if applicable)
  const celebracao = Math.round(count * 0.4)
  const declaracao = Math.max(1, Math.round(count * 0.3))
  const adoracao = count - celebracao - declaracao
  const order = [
    ...Array(celebracao).fill('CELEBRAÇÃO'),
    ...Array(declaracao).fill('DECLARAÇÃO'),
    ...Array(adoracao).fill('ADORAÇÃO'),
  ]
  if (isCeia) order[3] = 'CEIA'
  return order
}

// Adapts a 4-position vocal pattern to `count` positions.
// Extra positions repeat the pattern (without repeating the duet).
export function fitVocalPattern(pattern: string[], count: number): string[] {
  if (count <= pattern.length) return pattern.slice(0, count)
  const result = [...pattern]
  for (let i = pattern.length; i < count; i++) {
    const vt = pattern[i % pattern.length]
    result.push(vt === 'MASCULINO / FEMININO' ? 'UNISEX' : vt)
  }
  return result
}
