'use client'

import { useState, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react'
import { getMinistryIcon3D } from '@/lib/ministry-icons'

interface Ministry {
  id: string
  name: string
  slug: string
  group_name: string | null
}

interface MinistryEvent {
  id: string
  event_date: string
  day_of_week: string
  scale_name: string | null
  num_celebrations: number
  assignments: { id: string; celebration_number: number; role_name: string | null; member: { id: string; name: string } | null }[]
}

const GROUP_ORDER = ['Integração', 'Culto', 'Esporte', 'Comunidade', 'Espiritual', 'Operacional', 'Alive', 'Comunicação', 'Administrativo', 'Outros']

export default function EscalasMinisteriosAdminPage() {
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [selectedMinistry, setSelectedMinistry] = useState<string | null>(null)
  const [events, setEvents] = useState<MinistryEvent[]>([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [loading, setLoading] = useState(true)
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [bgImage, setBgImage] = useState<string | null>(null)
  const [ministriesWithSchedule, setMinistriesWithSchedule] = useState<Set<string>>(new Set())
  const [query, setQuery] = useState('')

  useEffect(() => {
    loadMinistries()
    loadBackground()
  }, [])

  useEffect(() => {
    if (ministries.length > 0) loadScheduleStatus()
  }, [ministries, currentDate])

  async function loadBackground() {
    const res = await fetch('/api/app-settings?key=escalas_gerais_bg')
    if (res.ok) {
      const data = await res.json()
      if (data.value) setBgImage(data.value)
    }
  }

  useEffect(() => {
    if (selectedMinistry) loadEvents()
  }, [selectedMinistry, currentDate])

  async function loadMinistries() {
    const res = await fetch('/api/ministries')
    if (res.ok) {
      const data = await res.json()
      // Add Louvor as a virtual ministry (it uses separate tables)
      const louvor = { id: 'louvor', name: 'Louvor', slug: 'louvor', group_name: 'Culto' }
      const filtered = data.filter((m: any) => m.slug !== 'louvor')
      setMinistries([louvor, ...filtered])
    }
    setLoading(false)
  }

  async function loadScheduleStatus() {
    const month = currentDate.getMonth() + 1
    const year = currentDate.getFullYear()
    const res = await fetch(`/api/ministries/schedule-status-all?month=${month}&year=${year}`)
    if (res.ok) {
      const data = await res.json()
      setMinistriesWithSchedule(new Set(data.ministryIds || []))
    }
  }

  async function loadEvents() {
    setLoadingEvents(true)
    const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')
    const ministry = ministries.find(m => m.id === selectedMinistry)
    if (!ministry) { setLoadingEvents(false); return }

    if (ministry.slug === 'louvor') {
      // Louvor uses different API
      const res = await fetch(`/api/schedule-events?start=${start}&end=${end}`)
      if (res.ok) {
        const data = await res.json()
        const transformed = data.map((e: any) => ({
          id: e.id,
          event_date: e.event_date,
          day_of_week: e.day_of_week,
          scale_name: e.scale_type?.name || null,
          num_celebrations: 1,
          assignments: (e.assignments || []).map((a: any) => ({
            id: a.id,
            celebration_number: 1,
            role_name: a.role || 'Membro',
            member: a.member ? { id: a.member.id, name: a.member.name, nickname: null } : null,
          })),
        }))
        setEvents(transformed)
      } else setEvents([])
    } else {
      const res = await fetch(`/api/ministries/${ministry.slug}/events?start=${start}&end=${end}`)
      if (res.ok) setEvents(await res.json())
      else setEvents([])
    }
    setLoadingEvents(false)
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin" /></div>
  }

  const selectedMinistryData = ministries.find(m => m.id === selectedMinistry)

  // Flat list in group order, filtered by the search box
  const groupRank = (g: string | null) => { const i = GROUP_ORDER.indexOf(g || 'Outros'); return i === -1 ? GROUP_ORDER.length : i }
  const visibleMinistries = [...ministries]
    .sort((a, b) => groupRank(a.group_name) - groupRank(b.group_name))
    .filter(m => m.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h2 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Escalas Gerais</h2>
        <p className="text-[15px] text-[var(--muted-foreground)]">Selecione um ministério para visualizar e gerenciar a sua escala.</p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted-foreground)]" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar ministério..." style={{ paddingLeft: 48 }} />
      </div>

      {/* Ministry grid */}
      <div className="relative rounded-2xl overflow-hidden">
        {bgImage && (
          <div className="absolute inset-0">
            <img src={bgImage} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-[#0B1220]/85" />
          </div>
        )}
        <div className={`relative z-10 grid grid-cols-3 sm:grid-cols-4 gap-3 ${bgImage ? 'p-3' : ''}`}>
          {visibleMinistries.map(m => {
            const published = ministriesWithSchedule.has(m.id)
            const content = (
              <>
                {published && <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-green-400 shadow-[0_0_8px_#4ade80]" title="Escala publicada" />}
                <img src={getMinistryIcon3D(m.slug)} alt="" className="w-11 h-11 object-contain" />
                <span className={`text-[13px] font-bold text-center leading-tight break-words ${published ? 'text-green-300' : ''}`}>{m.name}</span>
              </>
            )
            const cls = `relative flex aspect-[0.95] flex-col items-center justify-center gap-3 rounded-2xl border p-2 transition active:scale-95 bg-gradient-to-b from-[#1A2540] to-[#131C2E] ${
              published ? 'border-green-500/50' : 'border-[var(--border)] hover:border-[#5EE6C0]/50'
            } ${selectedMinistry === m.id ? 'ring-2 ring-[var(--primary)]' : ''}`
            return m.slug === 'louvor'
              ? <button key={m.id} onClick={() => setSelectedMinistry(m.id)} className={cls}>{content}</button>
              : <a key={m.id} href={`/admin/ministerios/${m.slug}`} className={cls}>{content}</a>
          })}
        </div>
        {visibleMinistries.length === 0 && <p className="text-center text-sm text-[var(--muted-foreground)] py-6">Nenhum ministério encontrado.</p>}
      </div>
      <p className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]"><span className="w-2.5 h-2.5 rounded-full bg-green-400" /> Escala publicada no mês</p>

      {/* Selected ministry schedule */}
      {selectedMinistry && selectedMinistryData && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold">{selectedMinistryData.name}</h3>
            <button onClick={() => setSelectedMinistry(null)} className="min-h-[44px] px-3 text-sm text-[var(--muted-foreground)]">✕ Fechar</button>
          </div>

          {/* Month nav */}
          <div className="flex items-center justify-between">
            <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="w-11 h-11 flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]" aria-label="Mês anterior">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold capitalize">{format(currentDate, 'MMMM yyyy', { locale: ptBR })}</span>
            <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="w-11 h-11 flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)]" aria-label="Próximo mês">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {loadingEvents ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin" /></div>
          ) : events.length === 0 ? (
            <div className="card text-center py-8 text-[var(--muted-foreground)]">
              <p className="text-sm">Nenhuma escala para este mês.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map(event => (
                <div key={event.id} className="card space-y-2">
                  <div>
                    <span className="text-xs text-[var(--muted-foreground)] capitalize">{event.day_of_week}, {event.event_date.slice(8,10)}/{event.event_date.slice(5,7)}</span>
                    {event.scale_name && <span className="text-xs text-green-400 ml-2 font-medium">{event.scale_name}</span>}
                  </div>
                  <div className="space-y-1">
                    {event.assignments.sort((a, b) => a.celebration_number - b.celebration_number).map(a => (
                      <div key={a.id} className="flex items-center gap-2">
                        {event.num_celebrations > 1 && (
                          <span className="text-[10px] text-[var(--muted-foreground)]">C{a.celebration_number}:</span>
                        )}
                        <span className="text-sm font-medium">{a.member?.name || '-'}</span>
                        {a.role_name && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#5EE6C0]/15 text-[#5EE6C0] font-medium">{a.role_name}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
