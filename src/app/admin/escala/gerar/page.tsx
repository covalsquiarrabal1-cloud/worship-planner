'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams, useRouter } from 'next/navigation'
import { format, getDay } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Loader2, Calendar, ArrowLeft, X, Plus } from 'lucide-react'
import Link from 'next/link'

interface ScaleType {
  id: string
  name: string
}

interface SelectedDay {
  date: string
  dayOfWeek: string
  scaleName: string
  uid: string
}

const dayNames: Record<number, string> = {
  0: 'Domingo',
  1: 'Segunda',
  2: 'Terça',
  3: 'Quarta',
  4: 'Quinta',
  5: 'Sexta-Feira',
  6: 'Sábado',
}

export default function GerarEscalaPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const month = parseInt(searchParams.get('month') || String(new Date().getMonth() + 1))
  const year = parseInt(searchParams.get('year') || String(new Date().getFullYear()))
  const preSelectedDates = searchParams.get('dates')

  const [selectedDays, setSelectedDays] = useState<SelectedDay[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [scaleNames, setScaleNames] = useState<string[]>([])
  const [newQuickName, setNewQuickName] = useState('')
  const supabase = createClient()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    // Load scale types and day defaults in parallel
    const [scaleTypesRes, dayDefaultsRes] = await Promise.all([
      fetch('/api/scale-types'),
      fetch('/api/day-defaults'),
    ])

    let existingNames: string[] = []
    if (scaleTypesRes.ok) {
      const stData = await scaleTypesRes.json()
      if (Array.isArray(stData)) {
        existingNames = stData.map((st: ScaleType) => st.name)
      }
    }
    setScaleNames(existingNames)

    // Load day defaults
    let dayDefaultsData: { day_of_week: number; scale_name: string; is_variable: boolean }[] = []
    if (dayDefaultsRes.ok) {
      const dd = await dayDefaultsRes.json()
      if (Array.isArray(dd)) dayDefaultsData = dd
    }

    // Initialize days from URL params
    if (preSelectedDates) {
      const dates = preSelectedDates.split(',')
      const days: SelectedDay[] = dates.map((dateStr) => {
        const dateObj = new Date(dateStr + 'T12:00:00')
        const dow = getDay(dateObj)
        const dayOfWeek = dayNames[dow] || ''

        // Auto-fill from day defaults
        const defaultForDay = dayDefaultsData.find(d => d.day_of_week === dow)
        let autoName = ''
        if (defaultForDay && !defaultForDay.is_variable && defaultForDay.scale_name) {
          autoName = defaultForDay.scale_name
        }

        return { date: dateStr, dayOfWeek, scaleName: autoName, uid: crypto.randomUUID() }
      })

      // Override with localStorage saved names if they match
      try {
        const saved = localStorage.getItem('lastScaleConfig')
        if (saved) {
          const config = JSON.parse(saved)
          if (config.selectedDays && Array.isArray(config.selectedDays) && config.month === month && config.year === year) {
            days.forEach((day) => {
              const savedDay = config.selectedDays.find((sd: any) => sd.date === day.date)
              if (savedDay && savedDay.scaleName) {
                day.scaleName = savedDay.scaleName
              }
            })
          }
        }
      } catch {}

      setSelectedDays(days.sort((a, b) => a.date.localeCompare(b.date)))
    }

    setLoading(false)
  }

  function setDayScaleName(uid: string, scaleName: string) {
    setSelectedDays(prev =>
      prev.map(d => d.uid === uid ? { ...d, scaleName } : d)
    )
  }

  function removeDay(uid: string) {
    setSelectedDays(prev => prev.filter(d => d.uid !== uid))
  }

  function addExtraCelebration(dateStr: string, dayOfWeek: string) {
    setSelectedDays(prev => {
      const newDay: SelectedDay = {
        date: dateStr,
        dayOfWeek,
        scaleName: '',
        uid: crypto.randomUUID(),
      }
      // Insert after the last entry with the same date
      const lastIndex = prev.reduce((acc, d, i) => d.date === dateStr ? i : acc, -1)
      const result = [...prev]
      result.splice(lastIndex + 1, 0, newDay)
      return result
    })
  }

  function addQuickName() {
    if (newQuickName.trim() && !scaleNames.includes(newQuickName.trim())) {
      setScaleNames(prev => [...prev, newQuickName.trim()])
      fetch('/api/scale-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newQuickName.trim(), type: 'normal' }),
      })
      setNewQuickName('')
    }
  }

  async function generateSchedule() {
    if (selectedDays.length === 0) return
    setGenerating(true)

    // Save config for next time
    try {
      localStorage.setItem('lastScaleConfig', JSON.stringify({
        selectedDays,
        month,
        year,
      }))
    } catch {}

    try {
      const res = await fetch('/api/gerar-escala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year, selectedDays }),
      })

      if (!res.ok) {
        const data = await res.json()
        alert('Erro ao gerar escala: ' + (data.error || 'Erro desconhecido'))
        setGenerating(false)
        return
      }

      router.push('/admin')
    } catch {
      alert('Erro de conexão ao gerar escala')
      setGenerating(false)
    }
  }

  async function appendToSchedule() {
    if (selectedDays.length === 0) return
    setGenerating(true)

    try {
      const res = await fetch('/api/gerar-escala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year, selectedDays, append: true }),
      })

      if (!res.ok) {
        const data = await res.json()
        alert('Erro: ' + (data.error || 'Erro desconhecido'))
        setGenerating(false)
        return
      }

      alert('Escala incluída com sucesso!')
      router.push('/admin')
    } catch {
      alert('Erro de conexão')
      setGenerating(false)
    }
  }

  async function saveChanges() {
    setSaving(true)
    try {
      const res = await fetch('/api/schedule-events/save-changes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year, selectedDays }),
      })
      const data = await res.json()
      if (res.ok) {
        alert('Alterações salvas!')
      } else {
        alert('Erro: ' + (data.error || 'Erro desconhecido'))
      }
    } catch {
      alert('Erro de conexão')
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  if (selectedDays.length === 0) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="p-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--border)]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h2 className="text-lg font-bold">Gerar Escala</h2>
        </div>
        <div className="card text-center py-12">
          <p className="text-sm text-[var(--muted-foreground)]">
            Nenhum dia selecionado. Volte ao calendário e selecione os dias desejados.
          </p>
          <Link href="/admin" className="inline-block mt-4 text-sm bg-[#5EE6C0] text-[#0B1220] font-medium px-5 py-2.5 rounded-lg hover:bg-[#4CD4AE]">
            Voltar ao Calendário
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="p-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--border)]">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h2 className="text-lg font-bold">Gerar Escala</h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            Defina o nome da escala para cada dia.
          </p>
        </div>
      </div>

      {/* Generate button at TOP */}
      <div className="flex gap-2">
        <button
          onClick={generateSchedule}
          disabled={generating || selectedDays.length === 0}
          className="flex-1 bg-[#5EE6C0] text-[#0B1220] font-semibold py-3 rounded-xl disabled:opacity-40 flex items-center justify-center gap-2 text-sm hover:bg-[#4CD4AE] transition-colors"
        >
          {generating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Gerando...
            </>
          ) : (
            <>
              <Calendar className="w-4 h-4" />
              Gerar Escala ({selectedDays.length} dias)
            </>
          )}
        </button>
        <button
          onClick={saveChanges}
          disabled={saving || selectedDays.length === 0}
          className="px-6 bg-green-600 text-white font-semibold py-3 rounded-xl disabled:opacity-40 flex items-center justify-center gap-2 text-sm hover:bg-green-700 transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : '💾 Salvar'}
        </button>
      </div>

      {/* Append button */}
      <button
        onClick={appendToSchedule}
        disabled={generating || selectedDays.length === 0}
        className="w-full bg-[#1A2540] border border-[#5EE6C0] text-[#5EE6C0] font-semibold py-3 rounded-xl disabled:opacity-40 flex items-center justify-center gap-2 text-sm hover:bg-[#5EE6C0]/10 transition-colors"
      >
        <Plus className="w-4 h-4" />
        Incluir na Escala Existente
      </button>

      {/* Add new scale name */}
      <div className="card space-y-3">
        <label className="text-sm font-medium text-[var(--muted-foreground)] block">Adicionar novo tipo</label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Novo nome (ex: ALIVE, Celebração...)"
            value={newQuickName}
            onChange={(e) => setNewQuickName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addQuickName())}
            className="flex-1"
          />
          <button
            onClick={addQuickName}
            disabled={!newQuickName.trim()}
            className="px-4 py-2 bg-[#5EE6C0] text-[#0B1220] rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-[#4CD4AE] shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Selected days with scale name SELECT */}
      <div className="space-y-2">
        {selectedDays.map((day) => {
          const dateObj = new Date(day.date + 'T12:00:00')
          return (
            <div key={day.uid} className={`card ${day.scaleName ? 'border-green-500/30' : ''}`}>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-sm font-semibold">
                      {format(dateObj, 'dd/MM')}
                    </span>
                    <span className="text-sm text-[var(--muted-foreground)]">
                      {day.dayOfWeek}
                    </span>
                  </div>
                  <select
                    value={day.scaleName}
                    onChange={(e) => setDayScaleName(day.uid, e.target.value)}
                  >
                    <option value="">— Selecione o tipo —</option>
                    {scaleNames.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  {/* Quick select buttons */}
                  {!day.scaleName && scaleNames.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {scaleNames.map((name) => (
                        <button
                          key={name}
                          onClick={() => setDayScaleName(day.uid, name)}
                          className="px-3 py-1.5 text-xs rounded-lg bg-[var(--accent)] text-[var(--muted-foreground)] hover:bg-[var(--border)] hover:text-white transition-colors"
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => addExtraCelebration(day.date, day.dayOfWeek)}
                    className="p-2 rounded-lg hover:bg-[var(--accent)] text-[var(--muted-foreground)]"
                    title="Adicionar outra celebração neste dia"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeDay(day.uid)}
                    className="p-2 rounded-lg hover:bg-[var(--accent)] text-[var(--muted-foreground)]"
                    title="Remover"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom spacer */}
      <div style={{ height: '120px' }} />
    </div>
  )
}
