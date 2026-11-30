import Link from 'next/link'
import { UserRound, Mic, Layers, Users, CalendarDays, ArrowRight } from 'lucide-react'
import { Card } from './_ui'
import { C } from './_tokens'

const KPIS = [
  { icon: UserRound, value: 2, label: 'Pastores' },
  { icon: Mic, value: 4, label: 'Ministros' },
  { icon: Layers, value: 32, label: 'Ministérios' },
  { icon: Users, value: 122, label: 'Membros' },
]

export default function DashboardPrototipo() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-[2.6rem] font-extrabold leading-tight tracking-tight">Olá, equipe!</h1>
        <p className="text-[15px]" style={{ color: C.muted }}>Aqui está um resumo da sua igreja.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {KPIS.map(({ icon: Icon, value, label }) => (
          <Card key={label} className="flex items-center gap-4 p-4 transition active:scale-95">
            <Icon className="h-9 w-9 shrink-0" strokeWidth={1.4} style={{ color: C.mint }} />
            <span className="h-12 w-px" style={{ background: C.border }} />
            <div>
              <p className="text-3xl font-bold leading-none tracking-tight">{value}</p>
              <p className="pt-1 text-sm" style={{ color: C.muted }}>{label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        {/* Stage illustration (placeholder for a real photo) */}
        <div className="relative h-48 overflow-hidden" style={{ background: 'linear-gradient(180deg,#0d1424 0%,#1b2236 60%,#2a1f1a 100%)' }}>
          {[12, 30, 48, 66, 84].map((x, i) => (
            <div key={x} className="absolute top-0 h-full w-24 -translate-x-1/2" style={{ left: `${x}%`, background: `linear-gradient(180deg, ${i % 2 ? 'rgba(96,165,250,.28)' : 'rgba(251,191,36,.25)'}, transparent 75%)`, clipPath: 'polygon(45% 0,55% 0,100% 100%,0 100%)' }} />
          ))}
          <div className="absolute right-[18%] top-6 h-28 w-2 rounded" style={{ background: '#f6c27a', boxShadow: '0 0 24px #f6a54a' }} />
          <div className="absolute right-[calc(18%-28px)] top-14 h-2 w-[60px] rounded" style={{ background: '#f6c27a', boxShadow: '0 0 24px #f6a54a' }} />
          <div className="absolute inset-x-0 bottom-0 h-12" style={{ background: 'linear-gradient(0deg,#131C2E,transparent)' }} />
        </div>
        <div className="flex flex-col gap-3 p-5">
          <p className="flex items-center gap-2 text-lg font-semibold" style={{ color: C.mint }}><CalendarDays className="h-5 w-5" /> Próximo culto</p>
          <p className="text-3xl font-extrabold tracking-tight">Culto de domingo</p>
          <p className="flex items-center gap-2 text-lg" style={{ color: C.muted }}><CalendarDays className="h-5 w-5" /> 06 dez · 19h</p>
          <Link href="/prototipo/escalas" className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl text-lg font-bold transition active:scale-[0.98]" style={{ background: C.mint, color: C.bg }}>
            Ver escala <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </Card>
    </>
  )
}
