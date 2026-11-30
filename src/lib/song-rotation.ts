// Repertoire rotation: new services reuse repertoires that were already created,
// grouped by celebration type, starting with the oldest one.
//
// "Source" repertoires are the ones from events before the rotation start date
// (app_settings.song_rotation_start, saved on the first run). The Nth event of a
// celebration type since that date reuses source[N % sources.length].

import { createServiceRoleClient } from '@/lib/supabase/server'

type ServiceClient = Awaited<ReturnType<typeof createServiceRoleClient>>

export interface RotationSong {
  title: string
  version: string | null
}

const ROTATION_START_KEY = 'song_rotation_start'
const PAGE_SIZE = 1000

// First Sunday of the month is always Ceia
export function isFirstSunday(eventDate: string): boolean {
  const d = new Date(`${eventDate}T12:00:00Z`)
  return d.getUTCDay() === 0 && d.getUTCDate() <= 7
}

export function isCeiaEvent(scaleName: string, eventDate: string): boolean {
  return scaleName.toUpperCase().includes('CEIA') || isFirstSunday(eventDate)
}

// Ceia services rotate among past Ceia repertoires of the same celebration type
export function rotationKey(scaleName: string, eventDate: string): string {
  const name = scaleName.trim().toUpperCase()
  return isCeiaEvent(scaleName, eventDate) ? `${name}|CEIA` : name
}

// Returns the rotation start date, saving `fallback` on the first run
export async function getRotationStart(serviceClient: ServiceClient, fallback: string): Promise<string> {
  const { data } = await serviceClient
    .from('app_settings').select('value').eq('key', ROTATION_START_KEY).maybeSingle()
  if (data?.value) return data.value

  await serviceClient.from('app_settings').insert({ key: ROTATION_START_KEY, value: fallback })
  return fallback
}

// Past repertoires (before `rotationStart`) grouped by rotation key, oldest first
export async function loadRotationSources(
  serviceClient: ServiceClient,
  rotationStart: string
): Promise<Map<string, RotationSong[][]>> {
  const sources = new Map<string, RotationSong[][]>()

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data } = await serviceClient
      .from('schedule_events')
      .select('id, event_date, scale_type:scale_types(name), songs(order_num, title, version)')
      .lt('event_date', rotationStart)
      .order('event_date')
      .order('id')
      .range(from, from + PAGE_SIZE - 1)

    const rows = (data as any[]) || []
    for (const ev of rows) {
      const songs = [...(ev.songs || [])].sort((a: any, b: any) => a.order_num - b.order_num)
      if (songs.length === 0) continue
      const key = rotationKey(ev.scale_type?.name || 'CELEBRAÇÃO', ev.event_date)
      if (!sources.has(key)) sources.set(key, [])
      sources.get(key)!.push(songs.map((s: any) => ({ title: s.title, version: s.version })))
    }
    if (rows.length < PAGE_SIZE) break
  }

  return sources
}

// How many events of each rotation key happened in [rotationStart, before)
export async function countRotationEvents(
  serviceClient: ServiceClient,
  rotationStart: string,
  before: string
): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  if (before <= rotationStart) return counts

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data } = await serviceClient
      .from('schedule_events')
      .select('id, event_date, scale_type:scale_types(name)')
      .gte('event_date', rotationStart)
      .lt('event_date', before)
      .order('event_date')
      .order('id')
      .range(from, from + PAGE_SIZE - 1)

    const rows = (data as any[]) || []
    for (const ev of rows) {
      const key = rotationKey(ev.scale_type?.name || 'CELEBRAÇÃO', ev.event_date)
      counts.set(key, (counts.get(key) || 0) + 1)
    }
    if (rows.length < PAGE_SIZE) break
  }

  return counts
}

// Position (0-based) that must hold the Ceia song: the 4th, or the last one in shorter repertoires
export function ceiaPosition(songCount: number): number {
  return Math.min(3, songCount - 1)
}

interface SetlistLike {
  id: string
  title: string
  version: string | null
  vocal_type: string | null
  worship_type: string | null
}

// Turns a past repertoire into setlist items for a new event.
// Songs no longer in the active Set List are kept (with unknown vocal type).
// On Ceia services the Ceia position always gets a CEIA song: reordered if the
// repertoire already has one, otherwise replaced by one from the Set List.
// If the repertoire is shorter than songCount the caller fills the rest.
export function buildRotationRepertoire<T extends SetlistLike>(
  source: RotationSong[],
  setlist: T[],
  songCount: number,
  isCeia: boolean,
  isUsed: (song: T) => boolean
): T[] {
  const byTitle = new Map<string, T>()
  for (const s of setlist) {
    const key = s.title.trim().toUpperCase()
    if (!byTitle.has(key)) byTitle.set(key, s)
  }

  const items = source.slice(0, songCount).map(s => {
    const key = s.title.trim().toUpperCase()
    const match = setlist.find(x => x.title.trim().toUpperCase() === key && (x.version || '') === (s.version || '')) || byTitle.get(key)
    return match || ({ id: `hist:${key}`, title: s.title, version: s.version, vocal_type: null, worship_type: null } as unknown as T)
  })

  const pos = ceiaPosition(songCount)
  if (!isCeia || items.length <= pos) return items

  const isCeiaSong = (s: T) => (s.worship_type || '').toUpperCase() === 'CEIA'
  if (isCeiaSong(items[pos])) return items

  const existing = items.findIndex(isCeiaSong)
  if (existing >= 0) {
    ;[items[pos], items[existing]] = [items[existing], items[pos]]
    return items
  }

  const ceiaSongs = setlist.filter(s => isCeiaSong(s) && !items.some(i => i.id === s.id))
  const fresh = ceiaSongs.filter(s => !isUsed(s))
  const pool = fresh.length > 0 ? fresh : ceiaSongs
  if (pool.length > 0) items[pos] = pool[Math.floor(Math.random() * pool.length)]
  return items
}
