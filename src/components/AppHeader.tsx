import { LogoutButton } from '@/components/LogoutButton'

export function Logo() {
  return (
    <svg width="40" height="26" viewBox="0 0 44 28" fill="none" aria-hidden>
      <path d="M3 25a19 19 0 0 1 38 0" stroke="#5EE6C0" strokeWidth="4" strokeLinecap="round" />
      <path d="M11 25a11 11 0 0 1 22 0" stroke="#5EE6C0" strokeWidth="4" strokeLinecap="round" opacity=".8" />
      <path d="M18 25a4 4 0 0 1 8 0" stroke="#5EE6C0" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

// Sticky top bar shared by the admin, member and leader areas
export function AppHeader({ title = 'Worship Planner', left }: { title?: string; left?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[#0B1220]/85 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto flex items-center gap-4 px-5 py-3.5">
        {left ?? <Logo />}
        <span className="h-7 w-px bg-[var(--border)]" />
        <span className="flex-1 text-lg font-bold tracking-tight">{title}</span>
        <LogoutButton />
      </div>
    </header>
  )
}
