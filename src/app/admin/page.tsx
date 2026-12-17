'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isToday,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  ChevronLeft,
  ChevronRight,
  Users,
  Music,
  Settings,
  FileDown,
  FileSpreadsheet,
  Loader2,
  Plus,
  Calendar,
  Church,
  CalendarDays,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import GoogleCalendarSection from '@/components/GoogleCalendarSection'

interface ScheduleEvent {
  id: string
  event_date: string
  day_of_week: string
  week_number: number
  scale_type: { id: string; name: string; type: string } | null
  assignments: {
    id: string
    role: string
    member: { id: string; name: string; nickname?: string | null } | null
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

export default function AdminPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<ScheduleEvent[]>([])
  const [selectedDates, setSelectedDates] = useState<Date[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'mensal' | 'semanal' | 'pessoa'>('mensal')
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
  const [members, setMembers] = useState<{ id: string; name: string }[]>([])
  const [editingCell, setEditingCell] = useState<{ eventId: string; role: string } | null>(null)
  const [editingDate, setEditingDate] = useState<string | null>(null)
  const [editingCelebration, setEditingCelebration] = useState<string | null>(null)
  const [scaleTypes, setScaleTypes] = useState<{ id: string; name: string }[]>([])
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(new Set())
  const [deletingEvents, setDeletingEvents] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const [isPublished, setIsPublished] = useState(false)

  const month = currentDate.getMonth() + 1
  const year = currentDate.getFullYear()

  useEffect(() => {
    loadEvents(true)
    loadMembers()
    loadScaleTypes()
    try {
      const saved = localStorage.getItem(`selectedDates_${month}_${year}`)
      if (saved) {
        const dates = JSON.parse(saved).map((d: string) => new Date(d + 'T12:00:00'))
        setSelectedDates(dates)
      } else {
        setSelectedDates([])
      }
    } catch {
      setSelectedDates([])
    }
  }, [month, year])

  async function loadEvents(showSpinner = false) {
    if (showSpinner) setLoading(true)
    const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')

    const res = await fetch(`/api/schedule-events?start=${start}&end=${end}`, { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      setEvents(Array.isArray(data) ? data : [])
    } else {
      setEvents([])
    }

    // Check publish status
    const pubRes = await fetch(`/api/schedule-events/publish-status?month=${month}&year=${year}`, { cache: 'no-store' })
    if (pubRes.ok) {
      const pubData = await pubRes.json()
      setIsPublished(pubData.is_published ?? false)
    } else {
      setIsPublished(false)
    }

    setLoading(false)
  }

  async function loadMembers() {
    const res = await fetch('/api/members')
    if (res.ok) {
      const data = await res.json()
      setMembers(Array.isArray(data) ? data.map((m: any) => ({ id: m.id, name: m.name })) : [])
    }
  }

  async function loadScaleTypes() {
    const res = await fetch('/api/scale-types')
    if (res.ok) {
      const data = await res.json()
      setScaleTypes(Array.isArray(data) ? data : [])
    }
  }

  async function exportMonthPDF() {
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    const doc = new jsPDF({ orientation: 'landscape' })
    const monthLabel = format(currentDate, "MMMM 'de' yyyy", { locale: ptBR })

    doc.setFontSize(16)
    doc.text('Worship Planner', 14, 16)
    doc.setFontSize(11)
    doc.text(`Escala — ${monthLabel}`, 14, 24)

    const tableData = events.map(ev => {
      const getRole = (role: string) => ev.assignments.find(a => a.role === role)?.member?.nickname || ev.assignments.find(a => a.role === role)?.member?.name || '-'
      const hasVocal4 = events.some(e => e.assignments.some(a => a.role === 'vocal_4'))
      return [
        ev.week_number.toString(),
        format(new Date(ev.event_date + 'T12:00:00'), 'dd/MM'),
        ev.day_of_week,
        ev.scale_type?.name || '-',
        getRole('vocal_1'),
        getRole('vocal_2'),
        getRole('vocal_3'),
        ...(hasVocal4 ? [getRole('vocal_4')] : []),
        getRole('bateria'),
        getRole('guitarra'),
        getRole('baixo'),
        getRole('teclado'),
      ]
    })

    const hasVocal4 = events.some(e => e.assignments.some(a => a.role === 'vocal_4'))
    const head = ['Sem', 'Data', 'Dia', 'Culto', 'Vocal 1', 'Vocal 2', 'Vocal 3', ...(hasVocal4 ? ['Vocal 4'] : []), 'Bateria', 'Guitarra', 'Baixo', 'Teclado']

    autoTable(doc, {
      startY: 30,
      head: [head],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [0, 0, 0], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 14, halign: 'center' },
        2: { cellWidth: 22, halign: 'center' },
      },
    })

    doc.save(`escala-${month}-${year}.pdf`)
  }

  function exportMonthExcel() {
    const hasVocal4 = events.some(e => e.assignments.some(a => a.role === 'vocal_4'))
    const header = [
      'Semana', 'Data', 'Dia', 'Culto',
      'Vocal 1', 'Vocal 2', 'Vocal 3',
      ...(hasVocal4 ? ['Vocal 4'] : []),
      'Bateria', 'Guitarra', 'Baixo', 'Teclado',
    ].join('\t')

    const rows = events.map(ev => {
      const getRole = (role: string) => ev.assignments.find(a => a.role === role)?.member?.nickname || ev.assignments.find(a => a.role === role)?.member?.name || '-'
      return [
        ev.week_number,
        format(new Date(ev.event_date + 'T12:00:00'), 'dd/MM/yyyy'),
        ev.day_of_week,
        ev.scale_type?.name || '-',
        getRole('vocal_1'),
        getRole('vocal_2'),
        getRole('vocal_3'),
        ...(hasVocal4 ? [getRole('vocal_4')] : []),
        getRole('bateria'),
        getRole('guitarra'),
        getRole('baixo'),
        getRole('teclado'),
      ].join('\t')
    }).join('\n')

    // TSV abre direto no Excel com formatação correta
    const blob = new Blob(['\ufeff' + header + '\n' + rows], { type: 'text/tab-separated-values;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `escala-${month}-${year}.xls`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function exportWeekPDF(weekEvents: ScheduleEvent[], week: number, date: Date) {
    const { jsPDF } = await import('jspdf')
    const { default: autoTable } = await import('jspdf-autotable')

    // Filter: only events that have songs (louvores)
    const eventsWithSongs = weekEvents.filter(e => (e.songs || []).length > 0)

    if (eventsWithSongs.length === 0) {
      alert('Nenhuma escala com louvores nesta semana para exportar.')
      return
    }

    const doc = new jsPDF({ orientation: 'portrait' })
    const monthName = format(date, "MMMM 'de' yyyy", { locale: ptBR })
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Title
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(`Escala da Semana ${week}`, pageWidth / 2, 12, { align: 'center' })
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.text(monthName, pageWidth / 2, 17, { align: 'center' })

    let currentY = 23

    // Calculate spacing to fit everything in one page
    const availableHeight = pageHeight - 30 // margins
    const numEvents = eventsWithSongs.length
    const estimatedPerEvent = availableHeight / numEvents

    // Render each louvor event that has songs
    for (const event of eventsWithSongs) {
      // Event header
      doc.setFontSize(7)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(120, 120, 120)
      doc.text(`${event.day_of_week}, ${event.event_date.slice(8,10)}/${event.event_date.slice(5,7)}`, pageWidth / 2, currentY, { align: 'center' })
      currentY += 4

      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(34, 197, 94)
      doc.text(event.scale_type?.name || '-', pageWidth / 2, currentY, { align: 'center' })
      currentY += 5
      doc.setTextColor(0, 0, 0)

      // Vocais
      const vocals = event.assignments.filter(a => a.role.startsWith('vocal_')).sort((a, b) => a.role.localeCompare(b.role))
      if (vocals.length > 0) {
        doc.setFontSize(7)
        doc.setFont('helvetica', 'normal')
        const vocalText = vocals.map(v => {
          const label = v.role === 'vocal_1' ? 'Vocal 1' : v.role === 'vocal_2' ? 'Vocal 2' : v.role === 'vocal_3' ? 'Vocal 3' : 'Vocal 4'
          return `${label}: ${v.member?.nickname || v.member?.name || '-'}`
        }).join('   |   ')
        doc.text(vocalText, pageWidth / 2, currentY, { align: 'center' })
        currentY += 4
      }

      // Instruments
      const instruments = event.assignments.filter(a => ['guitarra', 'baixo', 'bateria', 'teclado'].includes(a.role))
      if (instruments.length > 0) {
        doc.setFontSize(7)
        const instrText = instruments.map(i => {
          const labels: Record<string, string> = { guitarra: 'Guitarra', baixo: 'Baixo', bateria: 'Bateria', teclado: 'Teclado' }
          return `${labels[i.role] || i.role}: ${i.member?.nickname || i.member?.name || '-'}`
        }).join('   |   ')
        doc.text(instrText, pageWidth / 2, currentY, { align: 'center' })
        currentY += 4
      }

      // Songs table (compact)
      const songs = (event.songs || []).sort((a, b) => a.order_num - b.order_num)
      if (songs.length > 0) {
        const tableData = songs.map(s => [String(s.order_num), s.title, s.version || '-', s.minister || '-'])
        autoTable(doc, {
          startY: currentY,
          margin: { left: 15, right: 15 },
          head: [['#', 'Louvor', 'Versão', 'Ministro']],
          body: tableData,
          theme: 'grid',
          styles: { fontSize: 6, cellPadding: 1.5, lineWidth: 0.2 },
          headStyles: { fillColor: [30, 30, 30], textColor: [255, 255, 255], fontSize: 6 },
          columnStyles: { 0: { cellWidth: 8, halign: 'center' } },
        })
        currentY = (doc as any).lastAutoTable.finalY + 6
      }
    }

    doc.save(`escala-semana-${week}-${format(date, 'MM-yyyy')}.pdf`)
  }

  async function updateAssignment(eventId: string, role: string, assignmentId: string | null, memberId: string) {
    const updateRes = await fetch('/api/schedule-events/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignment_id: assignmentId, event_id: eventId, role, member_id: memberId }),
    })
    if (!updateRes.ok) {
      const data = await updateRes.json().catch(() => ({}))
      alert('Erro ao atualizar a escala: ' + (data.error || 'Erro desconhecido'))
    }
    setEditingCell(null)
    // Reload to get updated member names
    const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')
    const res = await fetch(`/api/schedule-events?start=${start}&end=${end}`, { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      setEvents(Array.isArray(data) ? data : [])
    }
  }

  async function updateEventDate(eventId: string, newDate: string) {
    const res = await fetch('/api/schedule-events/update-date', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, new_date: newDate }),
    })
    if (res.ok) {
      setEditingDate(null)
      loadEvents()
    } else {
      alert('Erro ao atualizar a data')
    }
  }

  async function updateEventCelebration(eventId: string, scaleTypeId: string) {
    const res = await fetch('/api/schedule-events/update-celebration', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, scale_type_id: scaleTypeId }),
    })
    if (res.ok) {
      setEditingCelebration(null)
      loadEvents()
    } else {
      alert('Erro ao atualizar a celebração')
    }
  }

  function toggleEventSelection(eventId: string) {
    setSelectedEventIds(prev => {
      const next = new Set(prev)
      if (next.has(eventId)) next.delete(eventId)
      else next.add(eventId)
      return next
    })
  }

  function toggleAllEvents() {
    if (selectedEventIds.size === events.length) {
      setSelectedEventIds(new Set())
    } else {
      setSelectedEventIds(new Set(events.map(e => e.id)))
    }
  }

  async function deleteSelectedEvents() {
    if (selectedEventIds.size === 0) return
    const count = selectedEventIds.size
    if (!confirm(`Excluir ${count} escala(s) selecionada(s)? Isso apagará também os louvores e membros atribuídos.`)) return

    setDeletingEvents(true)
    const res = await fetch('/api/schedule-events/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventIds: Array.from(selectedEventIds) }),
    })

    if (res.ok) {
      // Update local state immediately (optimistic)
      setEvents(prev => prev.filter(e => !selectedEventIds.has(e.id)))
      setSelectedEventIds(new Set())
    } else {
      const data = await res.json()
      alert('Erro: ' + (data.error || 'Erro desconhecido'))
    }
    setDeletingEvents(false)
  }

  // Calendar grid
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

  function hasEvent(date: Date): boolean {
    const dateStr = format(date, 'yyyy-MM-dd')
    return events.some((e) => e.event_date === dateStr)
  }

  function isSelected(date: Date): boolean {
    return selectedDates.some((d) => isSameDay(d, date))
  }

  function toggleDate(date: Date) {
    if (!isSameMonth(date, currentDate)) return
    setSelectedDates((prev) => {
      if (prev.some((d) => isSameDay(d, date))) {
        return prev.filter((d) => !isSameDay(d, date))
      }
      return [...prev, date].sort((a, b) => a.getTime() - b.getTime())
    })
  }

  function handleGerarEscala() {
    const dateStrs = selectedDates.map((d) => format(d, 'yyyy-MM-dd'))
    try {
      localStorage.setItem(`selectedDates_${month}_${year}`, JSON.stringify(dateStrs))
    } catch {}
    router.push(`/admin/escala/gerar?month=${month}&year=${year}&dates=${dateStrs.join(',')}`)
  }

  // Helper to get assignment by role
  function getAssignment(event: ScheduleEvent, role: string): string {
    const a = event.assignments.find(a => a.role === role)
    return a?.member?.nickname || a?.member?.name || '-'
  }

  function getAssignmentData(event: ScheduleEvent, role: string): { id: string; name: string; memberId: string } | null {
    const a = event.assignments.find(a => a.role === role)
    if (!a) return null
    return { id: a.id, name: a.member?.nickname || a.member?.name || '-', memberId: a.member?.id || '' }
  }

  function renderEditableCell(event: ScheduleEvent, role: string) {
    // No assignment yet (or removed with "-"): the cell stays editable so a member can be added
    const data = getAssignmentData(event, role)
    const isEditing = editingCell?.eventId === event.id && editingCell?.role === role

    if (isEditing) {
      return (
        <td className="px-1 py-1" onClick={(e) => e.stopPropagation()}>
          <select
            autoFocus
            defaultValue={data?.memberId || '_empty'}
            onChange={(e) => {
              // Empty member removes the assignment
              const memberId = e.target.value === '_empty' ? '' : e.target.value
              updateAssignment(event.id, role, data?.id || null, memberId)
            }}
            onBlur={() => setEditingCell(null)}
            className="!py-1 !px-1 text-xs w-full"
          >
            <option value="_empty">-</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </td>
      )
    }

    return (
      <td
        className={`px-3 py-2 text-xs cursor-pointer hover:bg-blue-500/10 rounded ${data ? '' : 'text-[var(--muted-foreground)]'}`}
        onClick={(e) => { e.stopPropagation(); setEditingCell({ eventId: event.id, role }) }}
      >
        {data?.name || '-'}
      </td>
    )
  }

  function renderEditableDate(event: ScheduleEvent) {
    const isEditing = editingDate === event.id

    if (isEditing) {
      return (
        <td className="px-1 py-1" onClick={(e) => e.stopPropagation()}>
          <input
            type="date"
            autoFocus
            defaultValue={event.event_date}
            onBlur={(e) => {
              if (e.target.value && e.target.value !== event.event_date) {
                updateEventDate(event.id, e.target.value)
              } else {
                setEditingDate(null)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur()
              } else if (e.key === 'Escape') {
                setEditingDate(null)
              }
            }}
            className="!py-1 !px-1 text-xs w-full"
          />
        </td>
      )
    }

    return (
      <td
        className="px-3 py-2 text-xs font-medium cursor-pointer hover:bg-blue-500/10 rounded"
        onClick={(e) => { e.stopPropagation(); setEditingDate(event.id) }}
      >
        {format(new Date(event.event_date + 'T12:00:00'), 'dd/MM')}
      </td>
    )
  }

  function renderEditableCelebration(event: ScheduleEvent) {
    const isEditing = editingCelebration === event.id

    if (isEditing) {
      return (
        <td className="px-1 py-1" onClick={(e) => e.stopPropagation()}>
          <select
            autoFocus
            defaultValue={event.scale_type?.id || '_empty'}
            onChange={(e) => {
              if (e.target.value !== '_empty') {
                updateEventCelebration(event.id, e.target.value)
              } else {
                setEditingCelebration(null)
              }
            }}
            onBlur={() => setEditingCelebration(null)}
            className="!py-1 !px-1 text-xs w-full"
          >
            <option value="_empty">-</option>
            {scaleTypes.map(st => (
              <option key={st.id} value={st.id}>{st.name}</option>
            ))}
          </select>
        </td>
      )
    }

    return (
      <td
        className="px-3 py-2 text-xs font-semibold text-green-400 cursor-pointer hover:bg-green-500/10 rounded"
        onClick={(e) => { e.stopPropagation(); setEditingCelebration(event.id) }}
      >
        {event.scale_type?.name || '-'}
      </td>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="space-y-2">
        <h2 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Escalas</h2>
        <p className="text-[15px] text-[var(--muted-foreground)]">Gere, publique e exporte as escalas do louvor.</p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        <Link href="/admin" className="shrink-0 flex items-center px-4 min-h-[44px] rounded-full text-sm font-bold bg-[#5EE6C0] text-[#0B1220]">
          Escalas
        </Link>
        <Link href="/admin/membros" className="shrink-0 flex items-center px-4 min-h-[44px] rounded-full text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Membros
        </Link>
        <Link href="/admin/musicas" className="shrink-0 flex items-center px-4 min-h-[44px] rounded-full text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Músicas
        </Link>
        <Link href="/admin/minha-escala" className="shrink-0 flex items-center px-4 min-h-[44px] rounded-full text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Minha Escala
        </Link>
        <Link href="/admin/mensagens" className="shrink-0 flex items-center px-4 min-h-[44px] rounded-full text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          💬 Mensagens
        </Link>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentDate(subMonths(currentDate, 1))}
          className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--card)] border border-[var(--border)] active:scale-95 transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold capitalize">
          {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
        </h2>
        <button
          onClick={() => setCurrentDate(addMonths(currentDate, 1))}
          className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--card)] border border-[var(--border)] active:scale-95 transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Calendar compact + Actions */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Mini Calendar */}
        <div className="card p-3! lg:w-72 shrink-0">
          <div className="grid grid-cols-7 mb-1">
            {weekDays.map((day, i) => (
              <div key={i} className="text-center text-xs font-semibold text-[var(--muted-foreground)] py-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day) => {
              const inMonth = isSameMonth(day, currentDate)
              const eventOnDay = hasEvent(day)
              const selected = isSelected(day)
              const today = isToday(day)

              return (
                <button
                  key={day.toISOString()}
                  onClick={() => toggleDate(day)}
                  disabled={!inMonth}
                  className={`
                    relative aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-semibold transition-all active:scale-95
                    ${!inMonth ? 'opacity-20 cursor-default' : 'cursor-pointer'}
                    ${selected ? 'bg-[#5EE6C0] text-[#0B1220] font-bold' : ''}
                    ${!selected && today ? 'ring-1 ring-[#5EE6C0]/60' : ''}
                    ${!selected && eventOnDay ? 'bg-[#5EE6C0]/15' : ''}
                    ${!selected && !eventOnDay && inMonth ? 'hover:bg-[var(--accent)]' : ''}
                  `}
                >
                  <span>{format(day, 'd')}</span>
                  {eventOnDay && <div className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${selected ? 'bg-[#0B1220]' : 'bg-[#5EE6C0]'}`} />}
                </button>
              )
            })}
          </div>
          {selectedDates.length > 0 && (
            <div className="mt-2 pt-2 border-t border-[var(--border)] flex justify-between items-center">
              <span className="text-xs text-[var(--muted-foreground)]">{selectedDates.length} dias selecionados</span>
              <button onClick={() => setSelectedDates([])} className="text-xs font-semibold text-[#F87171] px-2 py-1">Limpar</button>
            </div>
          )}
        </div>

        {/* Actions - grouped by priority */}
        <div className="flex-1 space-y-3">
          {/* Primary actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleGerarEscala}
              disabled={selectedDates.length === 0}
              className="flex flex-col items-center justify-center gap-2 bg-[#5EE6C0] text-[#0B1220] py-6 rounded-2xl disabled:opacity-40 hover:bg-[#4CD4AE] shadow-[0_4px_0_#3FB894] active:translate-y-0.5 active:shadow-none transition-all"
            >
              <Plus className="w-6 h-6" />
              <span className="text-sm font-bold">Gerar escala</span>
            </button>
            <button
              onClick={async () => {
                const newStatus = !isPublished
                const msg = newStatus
                  ? 'Publicar a escala deste mês para os membros?'
                  : 'Ocultar a escala deste mês? Os membros não poderão mais ver.'
                if (!confirm(msg)) return
                const res = await fetch('/api/schedule-events/publish', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ month, year, publish: newStatus }),
                })
                const data = await res.json()
                if (res.ok) {
                  setIsPublished(newStatus)
                  alert(newStatus ? 'Escala publicada! Os membros já podem ver.' : 'Escala ocultada.')
                } else {
                  alert('Erro: ' + data.error)
                }
              }}
              className={`flex flex-col items-center justify-center gap-2 py-6 rounded-2xl transition-all ${
                isPublished
                  ? 'bg-[var(--card)] border border-[#F87171]/40 hover:border-[#F87171] text-[#F87171]'
                  : 'bg-[var(--card)] border border-[#34D399]/40 hover:border-[#34D399] text-[#34D399]'
              }`}
            >
              {isPublished ? <EyeOff className="w-6 h-6" /> : <Eye className="w-6 h-6" />}
              <span className="text-sm font-bold">{isPublished ? 'Ocultar' : 'Publicar'}</span>
            </button>
          </div>
          {/* Secondary actions */}
          <div className="grid grid-cols-3 gap-3">
            <Link
              href="/admin/escala/manual"
              className="flex flex-col items-center justify-center gap-2 bg-[var(--card)] border border-[var(--border)] py-4 rounded-2xl hover:border-[var(--muted-foreground)] transition-colors"
            >
              <Calendar className="w-5 h-5 text-[var(--muted-foreground)]" />
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Escala Manual</span>
            </Link>
            <Link
              href="/admin/config/louvor"
              className="flex flex-col items-center justify-center gap-2 bg-[var(--card)] border border-[var(--border)] py-4 rounded-2xl hover:border-[#5EE6C0]/50 transition-colors"
            >
              <Settings className="w-5 h-5 text-[var(--muted-foreground)]" />
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Configuração</span>
            </Link>
            <button
              onClick={async () => {
                if (!confirm('ATENÇÃO: Excluir toda a escala deste mês?')) return
                if (!confirm('Confirma a exclusão?')) return
                const res = await fetch('/api/schedule-events/delete', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ month, year }),
                })
                const data = await res.json()
                if (res.ok) { setEvents([]); setIsPublished(false) }
                else alert('Erro: ' + data.error)
              }}
              className="flex flex-col items-center justify-center gap-2 bg-[var(--card)] border border-[var(--border)] py-4 rounded-2xl hover:border-[#F87171]/50 transition-colors"
            >
              <Trash2 className="w-5 h-5 text-[#F87171]" />
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Excluir</span>
            </button>
          </div>
          {/* Export actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={exportMonthPDF}
              disabled={events.length === 0}
              className="flex flex-col items-center justify-center gap-2 bg-[var(--card)] border border-[var(--border)] py-4 rounded-2xl hover:border-[#5EE6C0]/50 transition-colors disabled:opacity-40"
            >
              <FileDown className="w-5 h-5 text-[#5EE6C0]" />
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Exportar PDF</span>
            </button>
            <button
              onClick={exportMonthExcel}
              disabled={events.length === 0}
              className="flex flex-col items-center justify-center gap-2 bg-[var(--card)] border border-[var(--border)] py-4 rounded-2xl hover:border-[#5EE6C0]/50 transition-colors disabled:opacity-40"
            >
              <FileSpreadsheet className="w-5 h-5 text-[#5EE6C0]" />
              <span className="text-xs font-medium text-[var(--muted-foreground)]">Exportar Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* === VIEW TOGGLE === */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-1.5 grid grid-cols-3 gap-1" style={{ marginTop: '32px' }}>
        <button
          onClick={() => setView('semanal')}
          className={`min-h-[48px] rounded-xl text-sm font-semibold transition-all ${view === 'semanal' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-[0_2px_8px_rgba(94,230,192,0.3)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}`}
        >
          Semanal
        </button>
        <button
          onClick={() => setView('mensal')}
          className={`min-h-[48px] rounded-xl text-sm font-semibold transition-all ${view === 'mensal' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-[0_2px_8px_rgba(94,230,192,0.3)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}`}
        >
          Mensal
        </button>
        <button
          onClick={() => setView('pessoa')}
          className={`min-h-[48px] rounded-xl text-sm font-semibold transition-all ${view === 'pessoa' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-[0_2px_8px_rgba(94,230,192,0.3)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}`}
        >
          Por pessoa
        </button>
      </div>
      {view === 'semanal' && (
        <div className="flex items-center justify-center gap-4 mt-3">
          <button onClick={() => setCurrentWeek(w => Math.max(1, w - 1))} className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--card)] border border-[var(--border)] active:scale-95 transition">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-lg font-semibold min-w-[110px] text-center">Semana {currentWeek}</span>
          <button onClick={() => setCurrentWeek(w => w + 1)} className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--card)] border border-[var(--border)] active:scale-95 transition">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {view === 'semanal' && events.filter(e => e.week_number === currentWeek).length > 0 && (
        <div className="flex justify-center mt-2">
          <button
            onClick={() => exportWeekPDF(events.filter(e => e.week_number === currentWeek), currentWeek, currentDate)}
            className="flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[var(--card)] border border-[var(--border)] text-sm font-semibold hover:border-[#5EE6C0] transition-colors"
          >
            <FileDown className="w-4 h-4 text-[#5EE6C0]" /> Exportar semana (PDF)
          </button>
        </div>
      )}

      {/* === ESCALA TABLE === */}
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : events.length === 0 ? (
        <div className="card text-center py-8">
          <p className="text-sm text-[var(--muted-foreground)]">Nenhuma escala gerada para este mês.</p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">Selecione os dias no calendário e clique &quot;Gerar Escala&quot;.</p>
        </div>
      ) : view === 'pessoa' ? (
        <PersonView events={events} />
      ) : view === 'semanal' ? (
        <WeeklyView
          events={events.filter(e => e.week_number === currentWeek)}
          members={members}
          onUpdateAssignment={updateAssignment}
        />
      ) : (
        <div className="card p-0 overflow-x-auto">
          {selectedEventIds.size > 0 && (
            <div className="flex items-center justify-between px-4 py-2 bg-red-500/10 border-b border-red-500/20">
              <span className="text-xs text-red-400 font-medium">{selectedEventIds.size} selecionado(s)</span>
              <button
                onClick={deleteSelectedEvents}
                disabled={deletingEvents}
                className="text-xs font-semibold text-red-400 hover:text-red-300 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 transition-colors disabled:opacity-50"
              >
                {deletingEvents ? 'Excluindo...' : '🗑 Excluir Selecionados'}
              </button>
            </div>
          )}
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--accent)]">
                <th className="px-2 py-2.5 w-8">
                  <input
                    type="checkbox"
                    checked={events.length > 0 && selectedEventIds.size === events.length}
                    onChange={toggleAllEvents}
                    className="w-3.5 h-3.5 rounded cursor-pointer"
                  />
                </th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Sem</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Data</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Dia</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Culto</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Vocal 1</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Vocal 2</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Vocal 3</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Vocal 4</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Bateria</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Guitarra</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Baixo</th>
                <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Teclado</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event, idx, arr) => {
                const prevEvent = idx > 0 ? arr[idx - 1] : null
                const showWeekSeparator = prevEvent && prevEvent.week_number !== event.week_number

                return (
                  <tr
                    key={event.id}
                    className={`border-b border-[var(--border)] hover:bg-[var(--accent)]/50 ${showWeekSeparator ? 'border-t-2 border-t-[var(--muted-foreground)]/30' : ''} ${selectedEventIds.has(event.id) ? 'bg-red-500/5' : ''}`}
                  >
                    <td className="px-2 py-2">
                      <input
                        type="checkbox"
                        checked={selectedEventIds.has(event.id)}
                        onChange={() => toggleEventSelection(event.id)}
                        className="w-3.5 h-3.5 rounded cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2 text-xs text-[var(--muted-foreground)]">{event.week_number}</td>
                    {renderEditableDate(event)}
                    <td className="px-3 py-2 text-xs capitalize">{event.day_of_week}</td>
                    {renderEditableCelebration(event)}
                    {renderEditableCell(event, 'vocal_1')}
                    {renderEditableCell(event, 'vocal_2')}
                    {renderEditableCell(event, 'vocal_3')}
                    {renderEditableCell(event, 'vocal_4')}
                    {renderEditableCell(event, 'bateria')}
                    {renderEditableCell(event, 'guitarra')}
                    {renderEditableCell(event, 'baixo')}
                    {renderEditableCell(event, 'teclado')}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Google Calendar Section */}
      <GoogleCalendarSection />

      {/* Quick menu removed - available in bottom nav */}
    </div>
  )
}


function PersonView({ events }: { events: ScheduleEvent[] }) {
  const [reordering, setReordering] = useState(false)
  const [orderedNames, setOrderedNames] = useState<string[]>([])
  const [savingOrder, setSavingOrder] = useState(false)

  // Day of week mapping from day_of_week string to index
  const dayMap: Record<string, number> = {
    'domingo': 0,
    'segunda': 1,
    'terça': 2,
    'quarta': 3,
    'quinta': 4,
    'sexta-feira': 5,
    'sexta': 5,
    'sábado': 6,
  }

  const dayLabels = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM']
  const dayLabelToNum = [1, 2, 3, 4, 5, 6, 0]

  // Build person stats
  const personStats: Record<string, { name: string; memberId: string; days: number[] }> = {}

  for (const event of events) {
    const dow = dayMap[event.day_of_week.toLowerCase()] ?? -1
    if (dow === -1) continue

    for (const assignment of event.assignments) {
      const name = assignment.member?.name
      const memberId = assignment.member?.id
      if (!name || !memberId) continue

      if (!personStats[name]) {
        personStats[name] = { name, memberId, days: [0, 0, 0, 0, 0, 0, 0] }
      }
      personStats[name].days[dow]++
    }
  }

  const rows = Object.values(personStats)

  // Apply custom order if saved
  useEffect(() => {
    const saved = localStorage.getItem('memberOrder')
    if (saved) {
      setOrderedNames(JSON.parse(saved))
    }
  }, [])

  const sortedRows = orderedNames.length > 0
    ? [...rows].sort((a, b) => {
        const aIdx = orderedNames.indexOf(a.name)
        const bIdx = orderedNames.indexOf(b.name)
        if (aIdx === -1 && bIdx === -1) return a.name.localeCompare(b.name)
        if (aIdx === -1) return 1
        if (bIdx === -1) return -1
        return aIdx - bIdx
      })
    : [...rows].sort((a, b) => a.name.localeCompare(b.name))

  function moveRow(name: string, direction: 'up' | 'down') {
    const currentOrder = sortedRows.map(r => r.name)
    const idx = currentOrder.indexOf(name)
    if (idx === -1) return
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === currentOrder.length - 1) return

    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    const temp = currentOrder[idx]
    currentOrder[idx] = currentOrder[swapIdx]
    currentOrder[swapIdx] = temp

    setOrderedNames([...currentOrder])
  }

  async function saveOrder() {
    setSavingOrder(true)
    const currentOrder = sortedRows.map(r => r.name)
    localStorage.setItem('memberOrder', JSON.stringify(currentOrder))

    // Also save to server
    const ids = sortedRows.map(r => r.memberId)
    await fetch('/api/members/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: ids }),
    })

    setSavingOrder(false)
    setReordering(false)
    alert('Ordem salva!')
  }

  if (rows.length === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-sm text-[var(--muted-foreground)]">Nenhum dado disponível.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setReordering(!reordering)}
          className={`px-4 py-2 rounded-lg text-xs font-medium ${reordering ? 'bg-[#5EE6C0] text-[#0B1220]' : 'bg-[var(--accent)] text-[var(--muted-foreground)]'}`}
        >
          {reordering ? 'Cancelar' : '↕ Reordenar'}
        </button>
        {reordering && (
          <button
            onClick={saveOrder}
            disabled={savingOrder}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-green-600 text-white"
          >
            {savingOrder ? '...' : '💾 Salvar Ordem'}
          </button>
        )}
      </div>

      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--accent)]">
              {reordering && <th className="w-12"></th>}
              <th className="text-left px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">Nome</th>
              {dayLabels.map((label) => (
                <th key={label} className="text-center px-3 py-2.5 text-xs font-semibold text-[var(--muted-foreground)]">{label}</th>
              ))}
              <th className="text-center px-3 py-2.5 text-xs font-semibold text-white">Total</th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => {
              const total = row.days.reduce((sum, v) => sum + v, 0)
              return (
                <tr key={row.name} className="border-b border-[var(--border)] hover:bg-[var(--accent)]/50">
                  {reordering && (
                    <td className="px-1 py-1">
                      <div className="flex flex-col">
                        <button onClick={() => moveRow(row.name, 'up')} className="p-0.5 text-[var(--muted-foreground)] hover:text-white">▲</button>
                        <button onClick={() => moveRow(row.name, 'down')} className="p-0.5 text-[var(--muted-foreground)] hover:text-white">▼</button>
                      </div>
                    </td>
                  )}
                  <td className="px-3 py-2 text-xs font-medium">{row.name}</td>
                  {dayLabelToNum.map((dowNum, idx) => (
                    <td key={idx} className="text-center px-3 py-2 text-xs">
                      {row.days[dowNum] > 0 ? row.days[dowNum] : ''}
                    </td>
                  ))}
                  <td className="text-center px-3 py-2 text-xs font-bold">{total}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}


function WeeklyView({ events, members, onUpdateAssignment }: {
  events: ScheduleEvent[]
  members: { id: string; name: string }[]
  onUpdateAssignment: (eventId: string, role: string, assignmentId: string | null, memberId: string) => void
}) {
  if (events.length === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-sm text-[var(--muted-foreground)]">Nenhum evento nesta semana.</p>
      </div>
    )
  }

  const instrumentRoles = ['guitarra', 'baixo', 'bateria', 'teclado']
  const roleLabels: Record<string, string> = {
    bateria: 'Bateria', guitarra: 'Guitarra', baixo: 'Baixo', teclado: 'Teclado',
  }

  return (
    <div className="space-y-6">
      {events.map((event) => {
        const instruments = event.assignments.filter(a => instrumentRoles.includes(a.role))
        const songs = (event.songs || []).sort((a, b) => a.order_num - b.order_num)

        return (
          <div key={event.id} className="card space-y-4">
            {/* Header */}
            <div className="flex items-center gap-4 border-b border-[var(--border)] pb-4">
              <div className="w-14 h-14 shrink-0 rounded-2xl border border-[var(--border)] flex items-center justify-center text-[#5EE6C0]">
                <Church className="w-7 h-7" strokeWidth={1.4} />
              </div>
              <div className="min-w-0">
                <h3 className="text-xl font-bold leading-tight">{event.scale_type?.name || '-'}</h3>
                <p className="pt-1 flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] capitalize">
                  <CalendarDays className="w-4 h-4" /> {event.day_of_week}, {event.event_date.slice(8, 10)}/{event.event_date.slice(5, 7)}
                </p>
              </div>
            </div>

            {/* Vocais always visible */}
            {event.assignments.filter(a => a.role.startsWith('vocal_')).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {event.assignments.filter(a => a.role.startsWith('vocal_')).sort((a, b) => a.role.localeCompare(b.role)).map(a => (
                  <span key={a.id} className="badge-vocal">
                    🎤 {a.role === 'vocal_1' ? 'Vocal 1' : a.role === 'vocal_2' ? 'Vocal 2' : a.role === 'vocal_3' ? 'Vocal 3' : 'Vocal 4'} {a.member?.nickname || a.member?.name || '-'}
                  </span>
                ))}
              </div>
            )}

            {/* Louvores table */}
            {songs.length > 0 && (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="text-left py-2 px-2 text-[var(--muted-foreground)] font-semibold w-10">Ordem</th>
                    <th className="text-left py-2 px-2 text-[var(--muted-foreground)] font-semibold">Louvor</th>
                    <th className="text-left py-2 px-2 text-[var(--muted-foreground)] font-semibold">Versão</th>
                    <th className="text-left py-2 px-2 text-[var(--muted-foreground)] font-semibold">Ministro</th>
                  </tr>
                </thead>
                <tbody>
                  {songs.map(song => (
                    <tr key={song.id} className="border-b border-[var(--border)]/30">
                      <td className="py-2.5 px-2 text-center font-bold text-[#A78BFA]">{song.order_num}</td>
                      <td className="py-2.5 px-2 font-medium">{song.title}</td>
                      <td className="py-2.5 px-2 text-[var(--muted-foreground)]">{song.version || '-'}</td>
                      <td className="py-2.5 px-2 font-medium">{song.minister || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Músicos (bottom) */}
            {instruments.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--border)]">
                {instruments.map(a => {
                  const badgeClass = a.role === 'guitarra' ? 'badge-guitar' : a.role === 'baixo' ? 'badge-bass' : a.role === 'bateria' ? 'badge-drums' : 'badge-keys'
                  const icon = a.role === 'guitarra' ? '🎸' : a.role === 'baixo' ? '🎸' : a.role === 'bateria' ? '🥁' : '🎹'
                  return (
                    <span key={a.id} className={badgeClass}>
                      {icon} {roleLabels[a.role] || a.role} {a.member?.nickname || a.member?.name || '-'}
                    </span>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
