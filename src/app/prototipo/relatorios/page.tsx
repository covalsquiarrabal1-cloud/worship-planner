import { CalendarDays, ChartColumn, Info, ChevronDown } from 'lucide-react'
import { Card, PageTitle, ExportButton } from '../_ui'
import { C } from '../_tokens'

const DATA = [
  { name: 'Louvor', value: 28 },
  { name: 'Som', value: 20 },
  { name: 'Projeção', value: 14 },
  { name: 'Conexão', value: 10 },
]

export default function RelatoriosPrototipo() {
  const max = Math.max(...DATA.map(d => d.value))
  return (
    <>
      <PageTitle title="Relatórios" />

      <button className="flex min-h-[60px] w-full items-center gap-4 rounded-2xl border px-5 text-lg" style={{ borderColor: C.border, background: C.card }}>
        <CalendarDays className="h-6 w-6" strokeWidth={1.5} /> <span className="flex-1 text-left">Novembro 2026</span> <ChevronDown className="h-5 w-5" />
      </button>

      <Card className="flex flex-col gap-5 p-5">
        <p className="flex items-center gap-3 text-xl font-bold"><ChartColumn className="h-7 w-7" style={{ color: C.mint }} /> Participação por ministério</p>
        <div className="flex flex-col gap-4">
          {DATA.map(d => (
            <div key={d.name} className="grid grid-cols-[84px_1fr_auto] items-center gap-3">
              <span className="text-[15px]">{d.name}</span>
              <div className="h-3 overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,.07)' }}>
                <div className="h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: C.mint }} />
              </div>
              <span className="text-sm tabular-nums" style={{ color: C.muted }}>{d.value} participações</span>
            </div>
          ))}
        </div>
        <p className="flex items-center gap-2 border-t pt-4 text-sm" style={{ borderColor: C.border, color: C.muted }}><Info className="h-5 w-5" style={{ color: C.mint }} /> Unidade: participações</p>
      </Card>

      <ExportButton primary label="Exportar relatório" />
    </>
  )
}
