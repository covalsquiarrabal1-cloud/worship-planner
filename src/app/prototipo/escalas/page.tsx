'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Church, CalendarDays, Clock, Music, Volume2, Monitor, Check, Plus, FileText, FileSpreadsheet, Sheet, CalendarPlus, User, Mic } from 'lucide-react'
import { Card, PageTitle, PrimaryButton, Segmented, ExportButton, IconSelect, C } from '../_ui'

type View = 'semana' | 'mes' | 'pessoa'

const DAYS = [
  ['Dom', '30'], ['Seg', '01'], ['Ter', '02'], ['Qua', '03'], ['Qui', '04'], ['Sex', '05'], ['Dom', '06'],
]

const TEAMS = [
  { icon: Music, name: 'Louvor', desc: 'Banda e ministério de louvor', ok: true },
  { icon: Volume2, name: 'Som', desc: 'Sonorização do culto', ok: true },
  { icon: Monitor, name: 'Projeção', desc: 'Letras, vídeos e apresentações', ok: false },
]

// Sample December services: day -> celebration
const MONTH: Record<number, string> = {
  1: 'Semeando', 2: 'Semeando', 3: 'Semeando', 4: 'Semeando', 5: 'Semeando · Alive', 6: 'Celebração (Ceia)',
  7: 'Semeando', 8: 'Semeando', 9: 'Semeando', 10: 'Semeando', 11: 'Semeando', 12: 'Semeando · Alive', 13: 'Celebração',
  14: 'Semeando', 19: 'Alive', 20: 'Celebração', 27: 'Celebração',
}

const PEOPLE: Record<string, { date: string; event: string; role: string }[]> = {
  'Covalsqui Arrabal': [
    { date: 'Ter, 01 dez', event: 'Semeando', role: 'Vocal 1' },
    { date: 'Qua, 09 dez', event: 'Semeando', role: 'Vocal 1' },
    { date: 'Sex, 11 dez', event: 'Semeando', role: 'Vocal 1' },
  ],
  'Matheus Almeida': [
    { date: 'Sex, 04 dez', event: 'Semeando', role: 'Vocal 1' },
    { date: 'Seg, 07 dez', event: 'Semeando', role: 'Vocal 1' },
    { date: 'Sáb, 12 dez', event: 'Alive', role: 'Vocal 1' },
    { date: 'Dom, 13 dez', event: 'Celebração', role: 'Vocal 1' },
  ],
  'Érica Alencar': [
    { date: 'Ter, 01 dez', event: 'Semeando', role: 'Vocal 2' },
    { date: 'Sáb, 05 dez', event: 'Semeando', role: 'Vocal 2' },
    { date: 'Seg, 14 dez', event: 'Semeando', role: 'Vocal 2' },
  ],
}

const EXPORTS = [
  { label: 'Exportar semana (PDF)', hint: 'Só os cultos desta semana', icon: FileText },
  { label: 'Escala do mês (PDF)', hint: 'Mês inteiro, pronto para imprimir', icon: FileText },
  { label: 'Excel', hint: 'Planilha .xlsx do mês', icon: FileSpreadsheet },
  { label: 'CSV', hint: 'Para importar em outros sistemas', icon: Sheet },
  { label: 'Google Calendar', hint: 'Adicionar os cultos à agenda', icon: CalendarPlus },
]

export default function EscalasPrototipo() {
  const [view, setView] = useState<View>('semana')

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Escalas" subtitle="Veja as escalas da semana e os detalhes de cada culto." />
        <ExportButton options={EXPORTS} />
      </div>

      <Segmented<View>
        value={view}
        onChange={setView}
        options={[{ value: 'semana', label: 'Semanal' }, { value: 'mes', label: 'Mensal' }, { value: 'pessoa', label: 'Por pessoa' }]}
      />

      {view === 'semana' && <WeekView />}
      {view === 'mes' && <MonthView />}
      {view === 'pessoa' && <PersonView />}

      <PrimaryButton><Plus className="h-5 w-5" /> Nova escala</PrimaryButton>
    </>
  )
}

function NavRow({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-between">
      <button className="flex h-12 w-12 items-center justify-center rounded-xl border" style={{ borderColor: C.border, background: C.card }} aria-label="Anterior"><ChevronLeft className="h-5 w-5" /></button>
      <p className="text-lg font-semibold">{label}</p>
      <button className="flex h-12 w-12 items-center justify-center rounded-xl border" style={{ borderColor: C.border, background: C.card }} aria-label="Próximo"><ChevronRight className="h-5 w-5" /></button>
    </div>
  )
}

function WeekView() {
  const [day, setDay] = useState(6)
  const [d, n] = DAYS[day]
  return (
    <>
      <NavRow label="30 nov – 06 dez" />
      <div className="grid grid-cols-7 gap-1.5">
        {DAYS.map(([wd, num], i) => {
          const active = i === day
          return (
            <button key={i} onClick={() => setDay(i)} className="flex min-h-[64px] flex-col items-center justify-center rounded-xl border transition active:scale-95" style={{ borderColor: active ? C.mint : C.border, background: active ? C.mint : C.card, color: active ? C.bg : C.text }}>
              <span className="text-xs">{wd}</span>
              <span className="text-lg font-bold">{num}</span>
            </button>
          )
        })}
      </div>
      <ServiceCard title={`Culto de ${d === 'Dom' ? 'Domingo' : 'Semana'}`} date={`${d}, ${n} dez`} />
    </>
  )
}

function ServiceCard({ title, date }: { title: string; date: string }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-4 border-b p-5" style={{ borderColor: C.border }}>
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border" style={{ borderColor: C.border, color: C.mint }}><Church className="h-8 w-8" strokeWidth={1.4} /></div>
        <div className="min-w-0">
          <p className="text-xl font-bold">{title}</p>
          <p className="pt-1 flex flex-wrap items-center gap-x-3 text-sm" style={{ color: C.muted }}>
            <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> {date}</span>
            <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> 19h</span>
          </p>
        </div>
      </div>
      {TEAMS.map(({ icon: Icon, name, desc, ok }, i) => (
        <button key={name} className={`flex min-h-[72px] w-full items-center gap-3 px-5 py-3 text-left transition active:bg-white/5 ${i ? 'border-t' : ''}`} style={{ borderColor: C.border }}>
          <Icon className="h-6 w-6 shrink-0" strokeWidth={1.5} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{name}</p>
            <p className="truncate text-sm" style={{ color: C.muted }}>{desc}</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold" style={ok ? { color: C.mint, borderColor: 'rgba(94,230,192,.35)', background: 'rgba(94,230,192,.1)' } : { color: C.text, borderColor: C.border }}>
            {ok ? <Check className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />} {ok ? 'Confirmado' : 'Pendente'}
          </span>
          <ChevronRight className="h-5 w-5 shrink-0" style={{ color: C.muted }} />
        </button>
      ))}
    </Card>
  )
}

function MonthView() {
  const [sel, setSel] = useState(6)
  // December 2026 starts on a Tuesday (index 2, Sunday first)
  const cells = [...Array(2).fill(null), ...Array.from({ length: 31 }, (_, i) => i + 1)]
  return (
    <>
      <NavRow label="Dezembro 2026" />
      <Card className="p-3">
        <div className="grid grid-cols-7 pb-2 text-center text-xs font-semibold" style={{ color: C.muted }}>
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((w, i) => <span key={i}>{w}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (!day) return <span key={i} />
            const has = !!MONTH[day]
            const active = day === sel
            return (
              <button key={i} onClick={() => setSel(day)} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold transition active:scale-95" style={active ? { background: C.mint, color: C.bg } : { color: has ? C.text : C.muted }}>
                {day}
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: has ? (active ? C.bg : C.mint) : 'transparent' }} />
              </button>
            )
          })}
        </div>
      </Card>
      {MONTH[sel]
        ? <ServiceCard title={MONTH[sel]} date={`${String(sel).padStart(2, '0')} dez`} />
        : <Card className="p-5 text-center text-sm" style={{ color: C.muted }}>Nenhum culto neste dia.</Card>}
    </>
  )
}

function PersonView() {
  const [person, setPerson] = useState('Matheus Almeida')
  const list = PEOPLE[person] || []
  return (
    <>
      <IconSelect icon={<User className="h-5 w-5" />} placeholder="Selecione a pessoa" options={Object.keys(PEOPLE)} value={person} onChange={setPerson} />
      <p className="text-sm" style={{ color: C.muted }}>{list.length} escalas em dezembro</p>
      <Card className="overflow-hidden">
        {list.map((e, i) => (
          <div key={i} className={`flex min-h-[68px] items-center gap-4 px-5 py-3 ${i ? 'border-t' : ''}`} style={{ borderColor: C.border }}>
            <CalendarDays className="h-6 w-6 shrink-0" strokeWidth={1.5} style={{ color: C.mint }} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{e.date}</p>
              <p className="text-sm" style={{ color: C.muted }}>{e.event}</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold" style={{ background: 'rgba(96,165,250,.12)', color: '#60A5FA' }}><Mic className="h-3.5 w-3.5" /> {e.role}</span>
          </div>
        ))}
      </Card>
    </>
  )
}
