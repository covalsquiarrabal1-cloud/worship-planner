'use client'

import { useState, useEffect } from 'react'
import { Loader2, Search, ChevronRight } from 'lucide-react'
import Link from 'next/link'

interface Ministry {
  id: string
  name: string
  slug: string
  leader_name: string | null
  group_name: string | null
}

function getMinistryEmoji(slug: string): string {
  const emojiMap: Record<string, string> = {
    'som': '🔊',
    'iluminacao': '💡',
    'projecao': '🖥️',
    'backstage': '🚪',
    'conexao': '🤝',
    'conexao-alive': '🤝',
    'excelencia': '⭐',
    'intercessao': '🙏',
    'intercessao-alive': '🙏',
    'centurioes': '🛡️',
    'servos': '🙌',
    'fotografia-creative': '📸',
    'stories': '📱',
    'profetico': '🔥',
    'kids': '🧒',
    'ac-soccer': '⚽',
    'ac-volei': '🏐',
    'decoracao': '🎨',
    'ativadas': '👩',
    'forja': '🔨',
    'empoderadas': '👑',
    'strong-brothers': '💪',
    'alive': '⚡',
    'sala-de-cura': '❤️‍🩹',
    'acao-social': '❤️',
    'financas': '💰',
    'bookstore': '📚',
    'exito': '🎯',
    'evangelismo': '📢',
    'membresia': '📋',
    'louvor': '🎶',
    'ac-casais': '💒',
  }
  return emojiMap[slug] || '⛪'
}

function getMinistryIcon3D(slug: string): string {
  const emoji = getMinistryEmoji(slug)
  return `https://cdn.jsdelivr.net/gh/shuding/fluentui-emoji-unicode/assets/${encodeURIComponent(emoji)}_3d.png`
}

// Ordem preferida dos grupos
const GROUP_ORDER = ['Integração', 'Culto', 'Esporte', 'Comunidade', 'Espiritual', 'Operacional', 'Alive', 'Comunicação', 'Administrativo', 'Outros']

export default function MinisteriosPage() {
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => { loadMinistries() }, [])

  async function loadMinistries() {
    const res = await fetch('/api/ministries')
    if (res.ok) {
      const data = await res.json()
      setMinistries(Array.isArray(data) ? data : [])
    }
    setLoading(false)
  }

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin" /></div>

  // Agrupar por group_name do banco
  const groupMap: Record<string, Ministry[]> = {}
  
  // Adicionar Louvor no grupo Culto
  const louvorItem = { id: 'louvor', name: 'Louvor', slug: 'louvor', leader_name: null, group_name: 'Culto' } as Ministry
  groupMap['Culto'] = [louvorItem]

  for (const m of ministries) {
    const group = m.group_name || 'Outros'
    if (!groupMap[group]) groupMap[group] = []
    groupMap[group].push(m)
  }

  // Ordenar grupos
  const groups = GROUP_ORDER
    .filter(g => groupMap[g] && groupMap[g].length > 0)
    .map(g => groupMap[g])

  // Grupos que não estão na ordem predefinida
  const extraGroups = Object.keys(groupMap)
    .filter(g => !GROUP_ORDER.includes(g))
    .map(g => groupMap[g])
    .filter(g => g.length > 0)

  const q = query.trim().toLowerCase()
  const allGroups = [...groups, ...extraGroups]
    .map(items => items.filter(m => m.name.toLowerCase().includes(q)))
    .filter(items => items.length > 0)

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-5 pb-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-[2.4rem] font-extrabold leading-tight tracking-tight">Ministérios</h2>
        <p className="text-[15px] text-[var(--muted-foreground)]">Diretório de todos os ministérios da igreja.</p>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-1">
        <Link href="/admin/ministerios" className="flex min-h-[48px] items-center justify-center rounded-xl font-semibold bg-[var(--primary)] text-[var(--primary-foreground)]">
          Ministérios
        </Link>
        <Link href="/admin/formulario" className="flex min-h-[48px] items-center justify-center rounded-xl font-semibold text-[var(--foreground)] hover:bg-[var(--accent)]">
          Formulário
        </Link>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted-foreground)]" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar ministério..." style={{ paddingLeft: 48 }} />
      </div>

      {allGroups.map((items, idx) => (
        <section key={idx} className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--muted-foreground)]">{items[0].group_name || 'Outros'}</h3>
          {items.map(m => (
            <Link
              key={m.id}
              href={m.slug === 'louvor' ? '/admin' : `/admin/ministerios/${m.slug}`}
              className="card p-4! flex items-center gap-4 active:scale-[0.98] transition"
            >
              <div className="w-14 h-14 shrink-0 rounded-xl bg-[#5EE6C0]/10 flex items-center justify-center">
                <img src={getMinistryIcon3D(m.slug)} alt="" className="w-9 h-9 object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-tight">{m.name}</p>
                {m.leader_name && <p className="text-sm text-[var(--muted-foreground)] truncate">Líder: {m.leader_name}</p>}
              </div>
              <ChevronRight className="w-6 h-6 shrink-0 text-[var(--muted-foreground)]" />
            </Link>
          ))}
        </section>
      ))}
      {allGroups.length === 0 && <p className="text-center text-sm text-[var(--muted-foreground)] py-6">Nenhum ministério encontrado.</p>}
    </div>
  )
}
