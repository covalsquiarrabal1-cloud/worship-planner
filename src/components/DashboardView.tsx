'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Loader2, UserRound, Mic, Layers, Users, CalendarDays, ArrowRight, X } from 'lucide-react'
import { getMinistryIcon3D } from '@/lib/ministry-icons'

interface DashboardData {
  ministryCounts: { id: string; name: string; slug: string; count: number }[]
  totalPeople: number
  allPeople: { name: string; email: string; roles: string[]; ministries: string[] }[]
  roleCounts: { id: string; name: string; count: number; people: { name: string; email: string; ministries: string[] }[] }[]
}

interface NextEvent {
  event_date: string
  day_of_week: string
  scale_type: { name: string } | null
}

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Dashboard shared by admin and staff members; scheduleHref is where "Ver escala" goes
export function DashboardView({ scheduleHref }: { scheduleHref: string }) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [nextEvent, setNextEvent] = useState<NextEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setData(d); setLoading(false) })
      .catch(() => setLoading(false))

    const today = new Date()
    const end = new Date(today); end.setDate(end.getDate() + 30)
    fetch(`/api/schedule-events?start=${isoDate(today)}&end=${isoDate(end)}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        const list: NextEvent[] = Array.isArray(d) ? d : d?.events || []
        const sorted = [...list].sort((a, b) => a.event_date.localeCompare(b.event_date))
        if (sorted[0]) setNextEvent(sorted[0])
      })
      .catch(() => {})
  }, [])

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin" /></div>
  if (!data) return null

  const pastores = data.roleCounts.find(r => r.name === 'Pastor')
  const ministros = data.roleCounts.find(r => r.name === 'Ministro')

  const cards = [
    { id: 'pastores', title: 'Pastores', count: pastores?.count || 0, Icon: UserRound },
    { id: 'ministros', title: 'Ministros', count: ministros?.count || 0, Icon: Mic },
    { id: 'ministerios', title: 'Ministérios', count: data.ministryCounts.length, Icon: Layers },
    { id: 'membros', title: 'Membros', count: data.totalPeople, Icon: Users },
  ]
  const open = cards.find(c => c.id === expanded)

  const nextDate = nextEvent ? new Date(`${nextEvent.event_date}T12:00:00`) : null

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-6 pb-8">
      <div className="flex flex-col gap-1">
        <h2 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Olá, equipe!</h2>
        <p className="text-[15px] text-[var(--muted-foreground)]">Aqui está um resumo da sua igreja.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {cards.map(({ id, title, count, Icon }) => (
          <button key={id} onClick={() => setExpanded(prev => prev === id ? null : id)} className="card p-4! flex items-center gap-3 text-left active:scale-95 transition">
            <Icon className="w-8 h-8 shrink-0 text-[var(--primary)]" strokeWidth={1.4} />
            <span className="h-11 w-px bg-[var(--border)]" />
            <div className="min-w-0">
              <p className="text-3xl font-bold leading-none tracking-tight">{count}</p>
              <p className="pt-1 text-sm text-[var(--muted-foreground)] truncate">{title}</p>
            </div>
          </button>
        ))}
      </div>

      {nextEvent && nextDate && (
        <div className="card p-0! overflow-hidden">
          {/* Stage illustration */}
          <div className="relative h-40 overflow-hidden" style={{ background: 'linear-gradient(180deg,#0d1424 0%,#1b2236 60%,#2a1f1a 100%)' }}>
            {[12, 30, 48, 66, 84].map((x, i) => (
              <div key={x} className="absolute top-0 h-full w-24 -translate-x-1/2" style={{ left: `${x}%`, background: `linear-gradient(180deg, ${i % 2 ? 'rgba(96,165,250,.28)' : 'rgba(251,191,36,.25)'}, transparent 75%)`, clipPath: 'polygon(45% 0,55% 0,100% 100%,0 100%)' }} />
            ))}
            <div className="absolute right-[18%] top-5 h-24 w-2 rounded" style={{ background: '#f6c27a', boxShadow: '0 0 24px #f6a54a' }} />
            <div className="absolute right-[calc(18%-24px)] top-12 h-2 w-[52px] rounded" style={{ background: '#f6c27a', boxShadow: '0 0 24px #f6a54a' }} />
            <div className="absolute inset-x-0 bottom-0 h-12" style={{ background: 'linear-gradient(0deg,#131C2E,transparent)' }} />
          </div>
          <div className="flex flex-col gap-3 p-5">
            <p className="flex items-center gap-2 font-semibold text-[var(--primary)]"><CalendarDays className="w-5 h-5" /> Próximo culto</p>
            <p className="text-2xl font-extrabold tracking-tight">{nextEvent.scale_type?.name || 'Culto'}</p>
            <p className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <CalendarDays className="w-5 h-5" />
              {nextEvent.day_of_week} · {nextDate.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')}
            </p>
            <Link href={scheduleHref} className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold active:scale-[0.98] transition">
              Ver escala <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      )}

      {/* Detail window for the tapped card */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setExpanded(null)}>
          <div className="w-full max-w-md max-h-[80vh] rounded-t-3xl sm:rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--card)]" onClick={e => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#5EE6C0]/10 text-[var(--primary)]"><open.Icon className="w-6 h-6" /></div>
                <div>
                  <p className="font-bold">{open.title}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{open.count} total</p>
                </div>
              </div>
              <button onClick={() => setExpanded(null)} className="w-11 h-11 rounded-xl bg-[var(--accent)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-white" aria-label="Fechar">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-3 py-3 overflow-y-auto max-h-[65vh]" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
              {expanded === 'ministerios' && data.ministryCounts.map(m => (
                <div key={m.id} className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-[var(--accent)] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#1A2540] border border-[#25324A] flex items-center justify-center">
                      <img src={getMinistryIcon3D(m.slug)} alt={m.name} className="w-5 h-5 object-contain" />
                    </div>
                    <span className="text-sm font-medium">{m.name}</span>
                  </div>
                  <span className="text-sm font-bold text-[var(--primary)]">{m.count}</span>
                </div>
              ))}

              {expanded === 'membros' && data.allPeople.map((person, idx) => (
                <div key={idx} className="py-2.5 px-3 rounded-xl hover:bg-[var(--accent)] transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{person.name}</span>
                    <div className="flex gap-1 flex-wrap justify-end">
                      {person.roles.map((role, i) => (
                        <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-medium">{role}</span>
                      ))}
                    </div>
                  </div>
                  {person.ministries.length > 0 && <p className="text-[11px] text-[var(--muted-foreground)] pt-0.5">{person.ministries.join(', ')}</p>}
                </div>
              ))}

              {(expanded === 'pastores' || expanded === 'ministros') && (() => {
                const people = (expanded === 'pastores' ? pastores : ministros)?.people || []
                return people.length === 0
                  ? <p className="text-sm text-[var(--muted-foreground)] text-center py-6">Nenhum cadastrado.</p>
                  : people.map((person, idx) => (
                    <div key={idx} className="py-2.5 px-3 rounded-xl hover:bg-[var(--accent)] transition-colors">
                      <span className="text-sm font-medium">{person.name}</span>
                      {person.ministries.length > 0 && <p className="text-[11px] text-[var(--muted-foreground)] pt-0.5">{person.ministries.join(', ')}</p>}
                    </div>
                  ))
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
