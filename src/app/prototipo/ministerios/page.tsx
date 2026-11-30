'use client'

import { useState } from 'react'
import { ShieldPlus, Users, Gem, HandHeart, Music, SlidersVertical, ChevronRight, Plus } from 'lucide-react'
import { Card, PageTitle, PrimaryButton, IconBadge, C } from '../_ui'

const MINISTRIES = [
  { name: 'Centuriões', desc: 'Apoio, disciplina e ordem em eventos.', icon: ShieldPlus },
  { name: 'Conexão', desc: 'Acolhimento, integração e cuidado com pessoas.', icon: Users },
  { name: 'Excelência', desc: 'Qualidade, melhoria contínua e boas práticas.', icon: Gem },
  { name: 'Servos', desc: 'Apoio prático e serviço voluntário na igreja.', icon: HandHeart },
  { name: 'Louvor', desc: 'Condução da adoração e ministração musical.', icon: Music },
  { name: 'Backstage', desc: 'Suporte técnico, som, mídia e transmissão.', icon: SlidersVertical },
]

export default function MinisteriosPrototipo() {
  const [tab, setTab] = useState<'lista' | 'form'>('lista')

  return (
    <>
      <PageTitle title="Ministérios" subtitle="Diretório de todos os ministérios da igreja." />

      <div className="grid grid-cols-2 gap-1 rounded-2xl border p-1" style={{ borderColor: C.border, background: C.card }}>
        {(['lista', 'form'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className="min-h-[48px] rounded-xl text-base font-semibold transition" style={tab === t ? { background: C.mint, color: C.bg } : { color: C.text }}>
            {t === 'lista' ? 'Ministérios' : 'Formulário'}
          </button>
        ))}
      </div>

      {tab === 'lista' ? (
        <div className="flex flex-col gap-3">
          {MINISTRIES.map(({ name, desc, icon: Icon }) => (
            <Card key={name} className="flex items-center gap-4 p-4 transition active:scale-[0.98]">
              <IconBadge size="lg"><Icon className="h-7 w-7" strokeWidth={1.5} /></IconBadge>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold">{name}</p>
                <p className="text-sm leading-snug" style={{ color: C.muted }}>{desc}</p>
              </div>
              <ChevronRight className="h-6 w-6 shrink-0" style={{ color: C.muted }} />
            </Card>
          ))}
        </div>
      ) : (
        <Card className="p-6 text-center" style={{ color: C.muted }}>Aqui entraria o formulário de inscrição nos ministérios.</Card>
      )}

      <PrimaryButton><Plus className="h-5 w-5" /> Novo ministério</PrimaryButton>
    </>
  )
}
