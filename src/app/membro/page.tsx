'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { playClick } from '@/lib/sounds'
import PushNotificationToggle from '@/components/PushNotificationToggle'

interface ScheduleEvent {
  id: string
  event_date: string
  day_of_week: string
  week_number: number
  scale_type: { id: string; name: string } | null
  assignments: {
    id: string
    role: string
    member: { id: string; name: string } | null
  }[]
  songs: {
    id: string
    order_num: number
    title: string
    version: string | null
    minister: string | null
    youtube_url: string | null
  }[]
}

export default function MemberSchedulePage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<ScheduleEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [memberName, setMemberName] = useState('')
  const [view, setView] = useState<'mensal' | 'semanal'>('semanal')
  const [currentWeek, setCurrentWeek] = useState(() => {
    const today = new Date()
    const day = today.getDate()
    const month = today.getMonth()
    const year = today.getFullYear()
    let firstSunday = 1
    while (new Date(year, month, firstSunday).getDay() !== 0) firstSunday++
    if (day <= firstSunday) return 1
    const lastDay = new Date(year, month + 1, 0).getDate()
    let lastSunday = lastDay
    while (new Date(year, month, lastSunday).getDay() !== 0) lastSunday--
    const sundaysCount = Math.floor((lastSunday - firstSunday) / 7) + 1
    const totalWeeks = Math.max(sundaysCount - 1, 1)
    return Math.min(Math.ceil((day - firstSunday) / 7) + 1, totalWeeks)
  })
  const [hideOtherMembers, setHideOtherMembers] = useState(false)
  const [verse, setVerse] = useState({ text: '', reference: '' })
  const [myMinistries, setMyMinistries] = useState<{ id: string; name: string; slug: string }[]>([])
  const [isWorshipMember, setIsWorshipMember] = useState<boolean | null>(null)
  const [selectedMinistry, setSelectedMinistry] = useState<string | null>(null)
  const [ministryEvents, setMinistryEvents] = useState<any[]>([])
  const [loadingMinistry, setLoadingMinistry] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    loadMemberInfo()
    loadPrivacySetting()
    loadVerse()
    loadMyMinistries()
  }, [])

  useEffect(() => {
    loadEvents()
  }, [currentDate])

  async function loadMemberInfo() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: member } = await supabase
      .from('members')
      .select('name')
      .eq('email', user.email)
      .single()

    if (member?.name) {
      setMemberName(member.name)
    } else {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single()
      if (profile?.full_name) setMemberName(profile.full_name)
    }
  }

  async function loadPrivacySetting() {
    try {
      const res = await fetch('/api/app-settings?key=hide_other_members')
      if (res.ok) {
        const data = await res.json()
        setHideOtherMembers(data.value === 'true')
      }
    } catch {}
  }

  async function loadVerse() {
    try {
      const [textRes, refRes] = await Promise.all([
        fetch('/api/app-settings?key=verse_text'),
        fetch('/api/app-settings?key=verse_reference'),
      ])
      if (textRes.ok && refRes.ok) {
        const textData = await textRes.json()
        const refData = await refRes.json()
        if (textData.value) {
          setVerse({ text: textData.value, reference: refData.value || '' })
        }
      }
    } catch {}
  }

  async function loadMyMinistries() {
    const res = await fetch('/api/my-ministries')
    if (res.ok) {
      const data = await res.json()
      setIsWorshipMember(data.isWorshipMember)
      setMyMinistries(data.ministries || [])
      // Auto-select first ministry if not worship member
      if (!data.isWorshipMember && data.ministries.length > 0) {
        setSelectedMinistry(data.ministries[0].slug)
      }
    } else {
      setIsWorshipMember(false)
    }
  }

  async function loadMinistryEvents(slug: string) {
    setLoadingMinistry(true)
    const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')
    const res = await fetch(`/api/ministries/${slug}/events?start=${start}&end=${end}`)
    if (res.ok) setMinistryEvents(await res.json())
    else setMinistryEvents([])
    setLoadingMinistry(false)
  }

  useEffect(() => {
    if (selectedMinistry && !isWorshipMember) {
      loadMinistryEvents(selectedMinistry)
    }
  }, [selectedMinistry, currentDate])

  async function loadEvents() {
    setLoading(true)
    const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')

    const res = await fetch(`/api/schedule-events?start=${start}&end=${end}`)
    if (res.ok) {
      const data = await res.json()
      setEvents(Array.isArray(data) ? data : [])
    } else {
      setEvents([])
    }
    setLoading(false)
  }

  const roleLabels: Record<string, string> = {
    vocal_1: 'Vocal 1',
    vocal_2: 'Vocal 2',
    vocal_3: 'Vocal 3',
    vocal_4: 'Vocal 4',
    guitarra: 'Guitarra',
    baixo: 'Baixo',
    bateria: 'Bateria',
    teclado: 'Teclado',
    back: 'Back',
  }

  // Sort roles: vocals first, then instruments
  const vocalRoles = ['vocal_1', 'vocal_2', 'vocal_3', 'vocal_4']
  const instrumentRoles = ['bateria', 'guitarra', 'baixo', 'teclado']

  function sortedAssignments(assignments: ScheduleEvent['assignments']) {
    const vocals = assignments.filter(a => vocalRoles.includes(a.role)).sort((a, b) => a.role.localeCompare(b.role))
    const instruments = assignments.filter(a => instrumentRoles.includes(a.role)).sort((a, b) => {
      const order = instrumentRoles
      return order.indexOf(a.role) - order.indexOf(b.role)
    })
    const others = assignments.filter(a => !vocalRoles.includes(a.role) && !instrumentRoles.includes(a.role))
    return { vocals, instruments: [...instruments, ...others] }
  }

  function isMe(name: string | undefined): boolean {
    if (!name || !memberName) return false
    return name.toUpperCase() === memberName.toUpperCase()
  }

  const groupedByWeek = events.reduce((acc, event) => {
    const week = event.week_number
    if (!acc[week]) acc[week] = []
    acc[week].push(event)
    return acc
  }, {} as Record<number, ScheduleEvent[]>)

  const weeks = Object.keys(groupedByWeek).map(Number).sort((a, b) => a - b)

  const displayedEvents = view === 'semanal'
    ? groupedByWeek[currentWeek] || []
    : events

  // If not a worship member, show ministry schedules instead
  if (isWorshipMember === false && myMinistries.length > 0) {
    return (
      <div className="space-y-4">
        <PushNotificationToggle />

        {/* Ministry tabs */}
        {myMinistries.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {myMinistries.map(m => (
              <button
                key={m.slug}
                onClick={() => setSelectedMinistry(m.slug)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedMinistry === m.slug
                    ? 'bg-[#5EE6C0] text-[#0B1220] shadow-lg shadow-[#5EE6C0]/20'
                    : 'bg-[#1A2540] border border-[#25324A] text-[#94A3B8]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}

        {myMinistries.length === 1 && (
          <h2 className="text-lg font-bold">{myMinistries[0].name}</h2>
        )}

        {/* Month nav */}
        <div className="flex items-center justify-between">
          <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-3 rounded-xl bg-[#1A2540] border border-[#25324A]">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-base font-semibold capitalize">{format(currentDate, 'MMMM yyyy', { locale: ptBR })}</span>
          <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-3 rounded-xl bg-[#1A2540] border border-[#25324A]">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Events */}
        {loadingMinistry ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : ministryEvents.length === 0 ? (
          <div className="card text-center py-8 text-[var(--muted-foreground)]">
            <p className="text-sm">Nenhuma escala para este mês.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ministryEvents.map((event: any) => (
              <div key={event.id} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[var(--muted-foreground)] capitalize">{event.day_of_week}, {event.event_date.slice(8,10)}/{event.event_date.slice(5,7)}</span>
                    {event.scale_name && <span className="text-xs text-green-400 ml-2 font-medium">{event.scale_name}</span>}
                  </div>
                </div>
                <div className="space-y-1">
                  {(event.assignments || [])
                    .sort((a: any, b: any) => a.celebration_number - b.celebration_number)
                    .map((a: any) => (
                    <div key={a.id} className="flex items-center gap-2">
                      {event.num_celebrations > 1 && (
                        <span className="text-[10px] text-[var(--muted-foreground)]">C{a.celebration_number}:</span>
                      )}
                      <span className={`text-sm font-medium ${a.member?.name === memberName ? 'text-green-400' : ''}`}>
                        {a.member?.nickname || a.member?.name || '-'}
                      </span>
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
    )
  }

  // If still loading membership info, show spinner
  if (isWorshipMember === null) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin" /></div>
  }

  // Original louvor schedule below
  return (
    <div className="space-y-4">
      {/* Greeting */}
      {memberName && (
        <div className="card border-[var(--border)] bg-gradient-to-br from-[var(--card)] to-[var(--accent)]">
          <h2 className="text-lg font-bold mb-2">Olá, {memberName}! 👋</h2>
          {verse.text && (
            <>
              <p className="text-sm text-[var(--muted-foreground)] italic leading-relaxed">
                &ldquo;{verse.text}&rdquo;
              </p>
              {verse.reference && (
                <p className="text-xs text-[var(--muted-foreground)] mt-1">{verse.reference}</p>
              )}
            </>
          )}
        </div>
      )}

      {/* Push Notifications */}
      <PushNotificationToggle />

      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentDate(subMonths(currentDate, 1))}
          className="p-2 rounded-lg bg-[var(--accent)]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold capitalize">
          {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
        </h2>
        <button
          onClick={() => setCurrentDate(addMonths(currentDate, 1))}
          className="p-2 rounded-lg bg-[var(--accent)]"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* View Toggle */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => { playClick(); setView('mensal') }}
          className={`py-5 rounded-2xl text-sm font-semibold transition-all ${view === 'mensal' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-lg shadow-[#5EE6C0]/20' : 'bg-[#1A2540] border border-[#25324A] text-[#94A3B8]'}`}
        >
          Mensal
        </button>
        <button
          onClick={() => { playClick(); setView('semanal') }}
          className={`py-5 rounded-2xl text-sm font-semibold transition-all ${view === 'semanal' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-lg shadow-[#5EE6C0]/20' : 'bg-[#1A2540] border border-[#25324A] text-[#94A3B8]'}`}
        >
          Semanal
        </button>
      </div>
      {view === 'semanal' && weeks.length > 0 && (
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => setCurrentWeek(w => Math.max(1, w - 1))} className="p-2 rounded-xl bg-[#1A2540] border border-[#25324A]">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium">Sem {currentWeek}</span>
          <button onClick={() => setCurrentWeek(w => w + 1)} className="p-2 rounded-xl bg-[#1A2540] border border-[#25324A]">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Events */}
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-8 text-[var(--muted-foreground)]">
          <p>Nenhuma escala publicada para este mês.</p>
        </div>
      ) : displayedEvents.length === 0 ? (
        <div className="text-center py-8 text-[var(--muted-foreground)]">
          <p>Nenhum evento na semana {currentWeek}.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedEvents.map((event) => {
            const { vocals, instruments } = sortedAssignments(event.assignments)
            const imOnThisDay = event.assignments.some(a => isMe(a.member?.name))
            const shouldHideNames = hideOtherMembers && !imOnThisDay

            return (
              <div key={event.id} className={`card relative ${imOnThisDay ? 'border-green-500/40' : ''}`}>
                {imOnThisDay && <div className="absolute inset-0 rounded-2xl border-flow-card" style={{ '--flow-color': '#22c55e' } as React.CSSProperties} />}
                <div className="relative">
                <div className="mb-3">
                  <span className="text-xs text-[var(--muted-foreground)] capitalize">
                    {event.day_of_week}, {format(new Date(event.event_date + 'T12:00:00'), 'dd/MM')}
                  </span>
                  <h4 className="font-bold text-green-400">{event.scale_type?.name || '-'}</h4>
                </div>

                {/* Vocais */}
                {vocals.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {vocals.map((a, idx) => (
                      <span key={idx} className={`badge-vocal ${isMe(a.member?.name) ? '!bg-green-500/20 !text-green-400 font-bold' : ''}`}>
                        🎤 {roleLabels[a.role]} {shouldHideNames ? '••••' : (a.member?.name || '-')}
                      </span>
                    ))}
                  </div>
                )}

                {/* Louvores */}
                {event.songs && event.songs.length > 0 && (
                  <div className="mb-3">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)]">
                          <th className="text-left py-1.5 px-1 text-[var(--muted-foreground)] font-semibold w-8">#</th>
                          <th className="text-left py-1.5 px-1 text-[var(--muted-foreground)] font-semibold">Louvor</th>
                          <th className="text-left py-1.5 px-1 text-[var(--muted-foreground)] font-semibold">Versão</th>
                          <th className="text-left py-1.5 px-1 text-[var(--muted-foreground)] font-semibold">Ministro</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...event.songs].sort((a, b) => a.order_num - b.order_num).map(song => (
                          <tr key={song.id} className="border-b border-[var(--border)]/30">
                            <td className="py-2 px-1 text-center font-bold">{song.order_num}</td>
                            <td className={`py-2 px-1 font-medium ${song.minister && isMe(song.minister.split(' / ').find(n => isMe(n)) || '') ? 'text-green-300' : ''}`}>{song.title}</td>
                            <td className="py-2 px-1 text-[var(--muted-foreground)]">{song.version || '-'}</td>
                            <td className={`py-2 px-1 ${song.minister && song.minister.toUpperCase().includes(memberName.toUpperCase()) ? 'text-green-300 font-bold' : ''}`}>{shouldHideNames ? '••••' : (song.minister || '-')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Músicos at bottom */}
                <div className="border-t border-[var(--border)] pt-3">
                  <div className="flex flex-wrap gap-2">
                    {instruments.map((a, idx) => {
                      const badgeClass = a.role === 'guitarra' ? 'badge-guitar' : a.role === 'baixo' ? 'badge-bass' : a.role === 'bateria' ? 'badge-drums' : 'badge-keys'
                      const icon = a.role === 'guitarra' ? '🎸' : a.role === 'baixo' ? '🎸' : a.role === 'bateria' ? '🥁' : '🎹'
                      return (
                        <span key={idx} className={`${badgeClass} ${isMe(a.member?.name) ? '!bg-green-500/20 !text-green-400 font-bold' : ''}`}>
                          {icon} {roleLabels[a.role] || a.role} {shouldHideNames ? '••••' : (a.member?.name || '-')}
                        </span>
                      )
                    })}
                  </div>
                </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Bottom spacer for fixed nav */}
      <div className="h-24" />
    </div>
  )
}
