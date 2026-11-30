import { User, Bell, Moon, ShieldCheck, LogOut, ChevronRight, Tags, UserSearch, MessageCircle, Download } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Card, PageTitle } from '../_ui'
import { C } from '../_tokens'

type Item = { icon: LucideIcon; label: string; value?: string }

const GROUPS: { title: string; items: Item[] }[] = [
  { title: 'Conta', items: [{ icon: User, label: 'Perfil' }] },
  {
    title: 'Louvor',
    items: [
      { icon: Tags, label: 'Tipos de escala', value: '4 louvores' },
      { icon: UserSearch, label: 'Escala por membro' },
      { icon: MessageCircle, label: 'Mensagens WhatsApp' },
      { icon: Download, label: 'Exportar escala', value: 'PDF · CSV' },
    ],
  },
  { title: 'Preferências', items: [{ icon: Bell, label: 'Notificações' }, { icon: Moon, label: 'Aparência', value: 'Escura' }] },
  { title: 'Acesso', items: [{ icon: ShieldCheck, label: 'Permissões' }, { icon: LogOut, label: 'Sair da conta' }] },
]

export default function ConfigPrototipo() {
  return (
    <>
      <PageTitle title="Configurações" />
      {GROUPS.map(g => (
        <section key={g.title} className="flex flex-col gap-3">
          <h2 className="text-2xl font-bold">{g.title}</h2>
          <Card className="overflow-hidden">
            {g.items.map(({ icon: Icon, label, value }, i) => (
              <button key={label} className={`flex min-h-[68px] w-full items-center gap-4 px-5 text-left transition active:bg-white/5 ${i ? 'border-t' : ''}`} style={{ borderColor: C.border }}>
                <Icon className="h-7 w-7 shrink-0" strokeWidth={1.4} />
                <span className="h-9 w-px" style={{ background: C.border }} />
                <span className="flex-1 text-lg">{label}</span>
                {value && <span className="text-lg" style={{ color: C.mint }}>{value}</span>}
                <ChevronRight className="h-6 w-6" style={{ color: C.muted }} />
              </button>
            ))}
          </Card>
        </section>
      ))}
    </>
  )
}
