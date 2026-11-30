'use client'

import { useState } from 'react'
import { ShieldPlus, Users, Award, HandHeart, Music, BriefcaseBusiness, LampCeiling, Presentation, SlidersVertical } from 'lucide-react'
import { PageTitle, SearchBar, ExportButton, C } from '../_ui'

const MINISTRIES = [
  { name: 'Centuriões', icon: ShieldPlus },
  { name: 'Conexão', icon: Users },
  { name: 'Excelência', icon: Award },
  { name: 'Servos', icon: HandHeart },
  { name: 'Louvor', icon: Music },
  { name: 'Backstage', icon: BriefcaseBusiness },
  { name: 'Iluminação', icon: LampCeiling },
  { name: 'Projeção', icon: Presentation },
  { name: 'Som', icon: SlidersVertical },
]

export default function EscalasGeraisPrototipo() {
  const [q, setQ] = useState('')
  const list = MINISTRIES.filter(m => m.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Escalas Gerais" subtitle="Selecione um ministério para visualizar e gerenciar a sua escala." />
        <ExportButton label="PDF" options={[{ label: 'Escala geral do mês (PDF)', hint: 'Todos os ministérios juntos' }]} />
      </div>
      <SearchBar value={q} onChange={setQ} placeholder="Buscar ministério..." />
      <div className="grid grid-cols-3 gap-3">
        {list.map(({ name, icon: Icon }) => (
          <button key={name} className="flex aspect-[0.95] flex-col items-center justify-center gap-3 rounded-2xl border p-2 transition active:scale-95" style={{ borderColor: C.border, background: 'linear-gradient(180deg,#1A2540,#131C2E)' }}>
            <Icon className="h-11 w-11" strokeWidth={1.4} style={{ color: C.mint }} />
            <span className="text-center text-[13px] font-bold leading-tight">{name}</span>
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="text-center text-sm" style={{ color: C.muted }}>Nenhum ministério encontrado.</p>}
    </>
  )
}
