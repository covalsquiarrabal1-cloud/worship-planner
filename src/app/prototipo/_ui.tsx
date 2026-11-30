'use client'

// Shared pieces of the layout prototype (sample data only, no database)

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { LayoutGrid, Calendar, Layers, Users, UserPlus, ChartColumn, Settings, Search, ChevronDown, Download, FileText, FileSpreadsheet, X } from 'lucide-react'
import type { ReactNode, CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'

import { C } from './_tokens'

export { C }

export function Logo() {
  return (
    <svg width="44" height="28" viewBox="0 0 44 28" fill="none" aria-hidden>
      <path d="M3 25a19 19 0 0 1 38 0" stroke={C.mint} strokeWidth="4" strokeLinecap="round" />
      <path d="M11 25a11 11 0 0 1 22 0" stroke={C.mint} strokeWidth="4" strokeLinecap="round" opacity=".8" />
      <path d="M18 25a4 4 0 0 1 8 0" stroke={C.mint} strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b backdrop-blur-xl" style={{ borderColor: C.border, background: 'rgba(11,18,32,.85)' }}>
      <div className="mx-auto flex max-w-xl items-center gap-4 px-5 py-4">
        <Logo />
        <span className="h-7 w-px" style={{ background: C.border }} />
        <span className="text-lg font-bold tracking-tight" style={{ color: C.text }}>Worship Planner</span>
      </div>
    </header>
  )
}

const NAV = [
  { href: '/prototipo', label: 'Dashboard', icon: LayoutGrid },
  { href: '/prototipo/escalas', label: 'Escalas', icon: Calendar },
  { href: '/prototipo/escalas-gerais', label: 'Escalas Gerais', icon: Layers },
  { href: '/prototipo/ministerios', label: 'Ministérios', icon: Users },
  { href: '/prototipo/cadastro', label: 'Cadastro', icon: UserPlus },
  { href: '/prototipo/relatorios', label: 'Relatórios', icon: ChartColumn },
  { href: '/prototipo/config', label: 'Config.', icon: Settings },
]

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl" style={{ borderColor: C.border, background: 'rgba(11,18,32,.92)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="mx-auto grid max-w-xl grid-cols-7">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href} className="relative flex min-h-[64px] flex-col items-center justify-center gap-1 px-0.5 pb-2 pt-3 transition active:scale-95" style={{ color: active ? C.mint : C.muted }}>
              {active && <span className="absolute top-0 h-[3px] w-10 rounded-full" style={{ background: C.mint, boxShadow: `0 0 12px ${C.mint}` }} />}
              <Icon className="h-6 w-6" strokeWidth={1.6} />
              <span className="text-center text-[10px] font-medium leading-tight">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export function PageTitle({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: C.muted }}>{eyebrow}</p>}
      <h1 className="text-[2.6rem] font-extrabold leading-[1.05] tracking-tight" style={{ color: C.text }}>{title}</h1>
      {subtitle && <p className="text-[15px] leading-snug" style={{ color: C.muted }}>{subtitle}</p>}
    </div>
  )
}

export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`rounded-2xl border ${className}`} style={{ borderColor: C.border, background: `linear-gradient(180deg, ${C.cardHi}, ${C.card})`, ...style }}>
      {children}
    </div>
  )
}

export function PrimaryButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl text-lg font-bold transition hover:brightness-95 active:scale-[0.98]" style={{ background: C.mint, color: C.bg, boxShadow: '0 8px 24px rgba(94,230,192,.18)' }}>
      {children}
    </button>
  )
}

// Global input styles in globals.css are unlayered, so overrides go inline
const fieldStyle: CSSProperties = { paddingLeft: 52, paddingRight: 44, minHeight: 54, background: 'rgba(255,255,255,.03)', borderColor: C.border, borderRadius: 14, fontSize: 15 }

export function IconInput({ icon, placeholder, type = 'text', value, onChange }: { icon: ReactNode; placeholder: string; type?: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" style={{ color: C.muted }}>{icon}</span>
      <input type={type} placeholder={placeholder} value={value} onChange={e => onChange?.(e.target.value)} style={fieldStyle} />
    </div>
  )
}

export function IconSelect({ icon, placeholder, options, value, onChange }: { icon: ReactNode; placeholder: string; options: string[]; value?: string; onChange?: (v: string) => void }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2" style={{ color: C.muted }}>{icon}</span>
      <select {...(value !== undefined ? { value, onChange: e => onChange?.(e.target.value) } : { defaultValue: '' })} style={{ ...fieldStyle, backgroundImage: 'none', color: C.text }}>
        <option value="" disabled>{placeholder}</option>
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: C.muted }} />
    </div>
  )
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <IconInput icon={<Search className="h-5 w-5" />} placeholder={placeholder} type="search" value={value} onChange={onChange} />
}

export function IconBadge({ children, size = 'md' }: { children: ReactNode; size?: 'md' | 'lg' }) {
  const s = size === 'lg' ? 'h-14 w-14' : 'h-12 w-12'
  return <div className={`flex ${s} shrink-0 items-center justify-center rounded-xl`} style={{ background: 'rgba(94,230,192,.08)', color: C.mint }}>{children}</div>
}

// Segmented control (e.g. Semanal | Mensal | Por pessoa)
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1 rounded-2xl border p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)`, borderColor: C.border, background: C.card }}>
      {options.map(o => (
        <button key={o.value} onClick={() => onChange(o.value)} className="min-h-[44px] rounded-xl text-sm font-semibold transition" style={value === o.value ? { background: C.mint, color: C.bg } : { color: C.text }}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export type ExportOption = { label: string; hint?: string; icon?: LucideIcon }

export const PDF_EXCEL: ExportOption[] = [
  { label: 'PDF', hint: 'Para imprimir ou enviar', icon: FileText },
  { label: 'Excel', hint: 'Planilha .xlsx', icon: FileSpreadsheet },
]

// Small outline button that opens a bottom sheet with export options
export function ExportButton({ options = PDF_EXCEL, label = 'Exportar', primary = false }: { options?: ExportOption[]; label?: string; primary?: boolean }) {
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState('')
  const show = () => { setDone(''); setOpen(true) }
  return (
    <>
      {primary
        ? <PrimaryButton onClick={show}><Download className="h-5 w-5" /> {label}</PrimaryButton>
        : <button onClick={show} className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition active:scale-95" style={{ borderColor: C.border, background: C.card, color: C.text }}>
            <Download className="h-4 w-4" style={{ color: C.mint }} /> {label}
          </button>}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-xl rounded-t-3xl border-t p-5" style={{ borderColor: C.border, background: C.card, paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-4">
              <p className="text-lg font-bold">{label}</p>
              <button onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-xl" aria-label="Fechar"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex flex-col gap-2">
              {options.map(({ label: l, hint, icon: Icon = Download }) => (
                <button key={l} onClick={() => setDone(l)} className="flex min-h-[60px] items-center gap-4 rounded-2xl border px-4 text-left transition active:scale-[0.98]" style={{ borderColor: done === l ? C.mint : C.border, background: 'rgba(255,255,255,.03)' }}>
                  <IconBadge><Icon className="h-5 w-5" /></IconBadge>
                  <span className="flex-1"><span className="block font-semibold">{l}</span>{hint && <span className="block text-xs" style={{ color: C.muted }}>{hint}</span>}</span>
                </button>
              ))}
            </div>
            {done && <p className="pt-3 text-center text-sm" style={{ color: C.mint }}>Protótipo: aqui geraria “{done}”.</p>}
          </div>
        </div>
      )}
    </>
  )
}
