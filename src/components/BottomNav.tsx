'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calendar, Users, Music, Settings, User, ListMusic, Mic, Wrench, BarChart3, Home, DoorOpen, ClipboardList } from 'lucide-react'
import { playClick } from '@/lib/sounds'

interface NavItem {
  href: string
  icon: React.ReactNode
  label: string
}

export function AdminBottomNav() {
  const pathname = usePathname()

  const items: NavItem[] = [
    { href: '/admin/dashboard', icon: <BarChart3 className="w-7 h-7" />, label: 'Dashboard' },
    { href: '/admin', icon: <Calendar className="w-7 h-7" />, label: 'Escalas' },
    { href: '/admin/escalas-ministerios', icon: <Users className="w-7 h-7" />, label: 'Escalas Gerais' },
    { href: '/admin/ministerios', icon: <Home className="w-7 h-7" />, label: 'Ministérios' },
    { href: '/admin/cadastro', icon: <ClipboardList className="w-7 h-7" />, label: 'Cadastro' },
    { href: '/admin/relatorios', icon: <BarChart3 className="w-7 h-7" />, label: 'Relatórios' },
    { href: '/admin/config', icon: <Settings className="w-7 h-7" />, label: 'Config' },
  ]

  return (
    <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, width: '100%', overflow: 'hidden', zIndex: 50 }} className="bg-[#131C2E] border-t border-[#25324A]">
      <div className="max-w-5xl mx-auto flex items-center justify-around py-3">
        {items.map((item) => {
          const escalasSubPaths = ['/admin/membros', '/admin/musicas', '/admin/minha-escala', '/admin/escala']
          const ministeriosSubPaths = ['/admin/formulario']
          
          let isActive = false
          if (item.href === '/admin') {
            isActive = pathname === '/admin' || escalasSubPaths.some(p => pathname.startsWith(p))
          } else if (item.href === '/admin/ministerios') {
            isActive = pathname.startsWith('/admin/ministerios') || ministeriosSubPaths.some(p => pathname.startsWith(p))
          } else if (item.href === '/admin/escalas-ministerios') {
            isActive = pathname === '/admin/escalas-ministerios'
          } else {
            isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => playClick()}
              className={`flex flex-col items-center justify-center gap-1 min-w-[52px] min-h-[52px] px-2 py-1.5 rounded-2xl transition-all active:scale-90 active:bg-[#5EE6C0]/20 ${
                isActive
                  ? 'text-[#5EE6C0] bg-[#5EE6C0]/15 shadow-[0_0_12px_rgba(94,230,192,0.25)]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-medium leading-tight">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export function MemberBottomNav({ showMusicas = false, showAllSchedules = false, isStaff = false, isWorshipMember = false }: { showMusicas?: boolean; showAllSchedules?: boolean; isStaff?: boolean; isWorshipMember?: boolean }) {
  const pathname = usePathname()

  const items: NavItem[] = [
    ...(isStaff ? [{ href: '/membro/dashboard', icon: <BarChart3 className="w-7 h-7" />, label: 'Dashboard' }] : []),
    ...(!isStaff || isWorshipMember ? [{ href: '/membro', icon: <Calendar className="w-7 h-7" />, label: 'Escala' }] : []),
    ...(!isStaff || isWorshipMember ? [{ href: '/membro/meus-dias', icon: <User className="w-7 h-7" />, label: 'Meus Dias' }] : []),
    ...(showAllSchedules || isStaff ? [{ href: '/membro/escalas-ministerios', icon: <Home className="w-7 h-7" />, label: 'Ministérios' }] : []),
    ...(isStaff ? [
      { href: '/membro/escalas-gerais', icon: <Users className="w-7 h-7" />, label: 'Escalas Gerais' },
      { href: '/membro/cadastro', icon: <ClipboardList className="w-7 h-7" />, label: 'Cadastro' },
      { href: '/membro/relatorios', icon: <BarChart3 className="w-7 h-7" />, label: 'Relatórios' },
      { href: '/membro/config', icon: <Settings className="w-7 h-7" />, label: 'Config' },
    ] : []),
    ...(showMusicas ? [{ href: '/membro/musicas', icon: <Music className="w-7 h-7" />, label: 'Músicas' }] : []),
  ]

  return (
    <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, width: '100%', overflow: 'hidden', zIndex: 50 }} className="bg-[#131C2E] border-t border-[#25324A]">
      <div className="max-w-5xl mx-auto flex items-center justify-around py-4">
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => playClick()}
              className={`flex flex-col items-center justify-center gap-1.5 min-w-[60px] min-h-[56px] px-4 py-2 rounded-2xl transition-all active:scale-90 active:bg-[#5EE6C0]/20 ${
                isActive ? 'text-[#5EE6C0] bg-[#5EE6C0]/10' : 'text-[#94A3B8]'
              }`}
            >
              <span className="w-7 h-7 flex items-center justify-center">{item.icon}</span>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
