'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calendar, Users, Music, Settings, User, LayoutGrid, Layers, UserPlus, ChartColumn } from 'lucide-react'
import { playClick } from '@/lib/sounds'

interface NavItem {
  href: string
  icon: React.ReactNode
  label: string
}

const icon = 'w-6 h-6'

// Fixed bottom bar: equal-width items, mint top indicator on the active one
function NavBar({ items, isActive }: { items: NavItem[]; isActive: (item: NavItem) => boolean }) {
  return (
    <nav
      style={{ position: 'fixed', bottom: 0, left: 0, right: 0, width: '100%', overflow: 'hidden', zIndex: 50, paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="bg-[#0B1220]/90 backdrop-blur-xl border-t border-[#25324A]"
    >
      <div className="max-w-5xl mx-auto flex">
        {items.map((item) => {
          const active = isActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => playClick()}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 min-w-0 min-h-[64px] px-0.5 pt-3 pb-2 transition active:scale-95 ${active ? 'text-[#5EE6C0]' : 'text-[#94A3B8]'}`}
            >
              {active && <span className="absolute top-0 h-[3px] w-10 rounded-full bg-[#5EE6C0] shadow-[0_0_12px_#5EE6C0]" />}
              {item.icon}
              <span className="text-[10px] font-medium leading-tight text-center">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export function AdminBottomNav() {
  const pathname = usePathname()

  const items: NavItem[] = [
    { href: '/admin/dashboard', icon: <LayoutGrid className={icon} strokeWidth={1.6} />, label: 'Dashboard' },
    { href: '/admin', icon: <Calendar className={icon} strokeWidth={1.6} />, label: 'Escalas' },
    { href: '/admin/escalas-ministerios', icon: <Layers className={icon} strokeWidth={1.6} />, label: 'Escalas Gerais' },
    { href: '/admin/ministerios', icon: <Users className={icon} strokeWidth={1.6} />, label: 'Ministérios' },
    { href: '/admin/cadastro', icon: <UserPlus className={icon} strokeWidth={1.6} />, label: 'Cadastro' },
    { href: '/admin/relatorios', icon: <ChartColumn className={icon} strokeWidth={1.6} />, label: 'Relatórios' },
    { href: '/admin/config', icon: <Settings className={icon} strokeWidth={1.6} />, label: 'Config.' },
  ]

  const escalasSubPaths = ['/admin/membros', '/admin/musicas', '/admin/minha-escala', '/admin/escala']
  const ministeriosSubPaths = ['/admin/formulario']

  return (
    <NavBar
      items={items}
      isActive={(item) => {
        if (item.href === '/admin') return pathname === '/admin' || escalasSubPaths.some(p => pathname.startsWith(p))
        if (item.href === '/admin/ministerios') return pathname.startsWith('/admin/ministerios') || ministeriosSubPaths.some(p => pathname.startsWith(p))
        if (item.href === '/admin/escalas-ministerios') return pathname === '/admin/escalas-ministerios'
        return pathname === item.href || pathname.startsWith(item.href + '/')
      }}
    />
  )
}

export function MemberBottomNav({ showMusicas = false, showAllSchedules = false, isStaff = false, isWorshipMember = false }: { showMusicas?: boolean; showAllSchedules?: boolean; isStaff?: boolean; isWorshipMember?: boolean }) {
  const pathname = usePathname()

  const items: NavItem[] = [
    ...(isStaff ? [{ href: '/membro/dashboard', icon: <LayoutGrid className={icon} strokeWidth={1.6} />, label: 'Dashboard' }] : []),
    ...(!isStaff || isWorshipMember ? [{ href: '/membro', icon: <Calendar className={icon} strokeWidth={1.6} />, label: 'Escala' }] : []),
    ...(!isStaff || isWorshipMember ? [{ href: '/membro/meus-dias', icon: <User className={icon} strokeWidth={1.6} />, label: 'Meus Dias' }] : []),
    ...(showAllSchedules || isStaff ? [{ href: '/membro/escalas-ministerios', icon: <Users className={icon} strokeWidth={1.6} />, label: 'Ministérios' }] : []),
    ...(isStaff ? [
      { href: '/membro/escalas-gerais', icon: <Layers className={icon} strokeWidth={1.6} />, label: 'Escalas Gerais' },
      { href: '/membro/cadastro', icon: <UserPlus className={icon} strokeWidth={1.6} />, label: 'Cadastro' },
      { href: '/membro/relatorios', icon: <ChartColumn className={icon} strokeWidth={1.6} />, label: 'Relatórios' },
      { href: '/membro/config', icon: <Settings className={icon} strokeWidth={1.6} />, label: 'Config.' },
    ] : []),
    ...(showMusicas ? [{ href: '/membro/musicas', icon: <Music className={icon} strokeWidth={1.6} />, label: 'Músicas' }] : []),
  ]

  return <NavBar items={items} isActive={(item) => pathname === item.href || pathname.startsWith(item.href + '/')} />
}
