'use client'

import { useState, useEffect } from 'react'
import { Loader2, Plus, Trash2, ClipboardList, Users, ChevronDown, Clock, Pencil } from 'lucide-react'
import Link from 'next/link'

interface Ministry {
  id: string
  name: string
  slug: string
}

interface MinistryMember {
  name: string
  email: string
  role: string
  status: string
}

interface MinistryStat {
  id: string
  name: string
  slug: string
  total: number
  members: MinistryMember[]
}

interface RecentSignup {
  id: string
  name: string
  email: string
  created_at: string
  ministry_count: number
}

interface OtherMinistrySignup {
  id: string
  name: string
  email: string
  other_ministry: string
  other_role: string | null
  created_at: string
}

interface Stats {
  totalSignups: number
  lastSignupDate: string | null
  ministryStats: MinistryStat[]
  recentSignups: RecentSignup[]
  otherMinistrySignups: OtherMinistrySignup[]
}

export default function AdminFormularioPage() {
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'visao' | 'gerenciar'>('visao')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [newGroup, setNewGroup] = useState('Outros')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [expandedMinistry, setExpandedMinistry] = useState<string | null>(null)
  const [editingMinistry, setEditingMinistry] = useState<string | null>(null)
  const [editMinistryName, setEditMinistryName] = useState('')
  const [editMinistrySlug, setEditMinistrySlug] = useState('')
  const [editMinistryGroup, setEditMinistryGroup] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const [ministriesRes, statsRes] = await Promise.all([
      fetch('/api/ministries'),
      fetch('/api/signup/stats'),
    ])

    if (ministriesRes.ok) {
      const data = await ministriesRes.json()
      setMinistries(Array.isArray(data) ? data : [])
    }
    if (statsRes.ok) {
      setStats(await statsRes.json())
    }
    setLoading(false)
  }

  function generateSlug(name: string) {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  function handleNameChange(value: string) {
    setNewName(value)
    setNewSlug(generateSlug(value))
  }

  async function addMinistry() {
    if (!newName.trim() || !newSlug.trim()) return
    setSaving(true)
    const res = await fetch('/api/ministries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), slug: newSlug.trim(), group_name: newGroup }),
    })
    if (res.ok) {
      setNewName('')
      setNewSlug('')
      setNewGroup('Outros')
      setShowAdd(false)
      loadData()
    } else {
      const data = await res.json()
      alert(data.error || 'Erro ao adicionar ministério.')
    }
    setSaving(false)
  }

  async function deleteMinistry(id: string, name: string) {
    if (!confirm(`Excluir "${name}"?\n\nIsso removerá o ministério da lista do formulário.`)) return
    setDeleting(id)
    const res = await fetch(`/api/ministries?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      loadData()
    } else {
      const data = await res.json()
      alert(data.error || 'Erro ao excluir.')
    }
    setDeleting(null)
  }

  function startEditMinistry(m: Ministry) {
    setEditingMinistry(m.id)
    setEditMinistryName(m.name)
    setEditMinistrySlug(m.slug)
    setEditMinistryGroup((m as any).group_name || 'Outros')
  }

  async function saveEditMinistry() {
    if (!editingMinistry || !editMinistryName.trim()) return
    setSaving(true)
    const res = await fetch('/api/ministries', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: editingMinistry, name: editMinistryName.trim(), slug: editMinistrySlug.trim(), group_name: editMinistryGroup }),
    })
    if (res.ok) {
      setEditingMinistry(null)
      loadData()
    } else {
      const data = await res.json()
      alert(data.error || 'Erro ao salvar.')
    }
    setSaving(false)
  }

  function formatDate(dateStr: string) {
    const date = new Date(dateStr)
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin" /></div>
  }

  const maxCount = stats?.ministryStats?.[0]?.total || 1

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Sub-tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Link href="/admin/ministerios" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Ministérios
        </Link>
        <Link href="/admin/formulario" className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#5EE6C0] text-[#0B1220] shadow-[0_2px_8px_rgba(94,230,192,0.3)]">
          Formulário
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Formulário</h2>
          <p className="text-sm text-[var(--muted-foreground)]">Inscrições e ministérios do formulário público.</p>
        </div>
      </div>

      {/* Link do formulário */}
      <div className="card p-4 flex items-center gap-3">
        <ClipboardList className="w-5 h-5 text-[#5EE6C0] flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">Link público:</p>
          <p className="text-xs text-[var(--muted-foreground)] truncate">
            {typeof window !== 'undefined' ? `${window.location.origin}/formulario` : '/formulario'}
          </p>
        </div>
        <button
          onClick={() => {
            const url = `${window.location.origin}/formulario`
            navigator.clipboard.writeText(url)
            alert('Link copiado!')
          }}
          className="px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--border)] text-xs font-semibold hover:border-[#5EE6C0] transition-colors flex-shrink-0"
        >
          Copiar
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-3">
        <button
          onClick={() => setTab('visao')}
          className={`flex-1 py-6 rounded-xl text-sm font-semibold transition-colors text-center ${
            tab === 'visao' ? 'bg-[#5EE6C0] text-[#0B1220]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'
          }`}
        >
          Visão Geral
        </button>
        <button
          onClick={() => setTab('gerenciar')}
          className={`flex-1 py-6 rounded-xl text-sm font-semibold transition-colors text-center ${
            tab === 'gerenciar' ? 'bg-[#5EE6C0] text-[#0B1220]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'
          }`}
        >
          Gerenciar
        </button>
      </div>

      {tab === 'visao' && stats && (
        <>
          {/* Resumo */}
          <div className="grid grid-cols-2 gap-3">
            <div className="card text-center py-5">
              <p className="text-3xl font-bold text-[#5EE6C0]">{stats.totalSignups}</p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">Inscrições</p>
            </div>
            <div className="card text-center py-5">
              <p className="text-3xl font-bold text-green-400">{stats.ministryStats.length}</p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">Ministérios com inscritos</p>
            </div>
          </div>

          {stats.lastSignupDate && (
            <div className="card p-3 flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
              <Clock className="w-4 h-4" />
              <span>Última inscrição: {formatDate(stats.lastSignupDate)}</span>
            </div>
          )}

          {/* Por ministério */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Users className="w-4 h-4" />
                Inscritos por Ministério
              </h3>
              <button
                onClick={async () => {
                  if (!confirm('Inserir TODOS os pendentes em seus ministérios?\n\nIsso vai criar acesso e cadastrar cada pessoa.')) return
                  const res = await fetch('/api/signup/promote-all', { method: 'POST' })
                  if (res.ok) {
                    const data = await res.json()
                    alert(`Pronto! ${data.inserted} inseridos de ${data.total} pendentes.${data.errors > 0 ? ` (${data.errors} erros)` : ''}`)
                    loadData()
                  } else {
                    alert('Erro ao processar.')
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-xs font-semibold hover:bg-green-500/30 transition-colors"
              >
                Inserir Todos
              </button>
            </div>

            {stats.ministryStats.length === 0 && (
              <p className="text-sm text-[var(--muted-foreground)] italic">Nenhuma inscrição ainda.</p>
            )}

            {stats.ministryStats.map(m => (
              <div key={m.id} className="card">
                <button
                  onClick={() => setExpandedMinistry(prev => prev === m.id ? null : m.id)}
                  className="w-full"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{m.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#5EE6C0]">{m.total}</span>
                      <ChevronDown className={`w-4 h-4 text-[var(--muted-foreground)] transition-transform ${expandedMinistry === m.id ? 'rotate-180' : ''}`} />
                    </div>
                  </div>
                  {/* Barra de proporção */}
                  <div className="w-full h-2 rounded-full bg-[var(--border)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5EE6C0] transition-all"
                      style={{ width: `${(m.total / maxCount) * 100}%` }}
                    />
                  </div>
                </button>

                {expandedMinistry === m.id && (
                  <div className="mt-3 pt-3 border-t border-[var(--border)] space-y-1.5">
                    {m.members.map((member, i) => (
                      <div key={i} className="flex items-center justify-between text-xs gap-2">
                        <span className={`flex-1 ${member.status === 'inserido' ? 'text-green-400' : 'text-[var(--muted-foreground)]'}`}>
                          {member.status === 'inserido' && '✓ '}{member.name}
                        </span>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={async () => {
                              const newRole = member.role === 'lider' ? 'membro' : 'lider'
                              const res = await fetch('/api/signup/update-role', {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  signup_email: member.email,
                                  ministry_id: m.id,
                                  old_role: member.role,
                                  new_role: newRole,
                                }),
                              })
                              if (res.ok) {
                                setStats(prev => {
                                  if (!prev) return prev
                                  return {
                                    ...prev,
                                    ministryStats: prev.ministryStats.map(ms =>
                                      ms.id === m.id
                                        ? { ...ms, members: ms.members.map((mb, idx) => idx === i ? { ...mb, role: newRole } : mb) }
                                        : ms
                                    ),
                                  }
                                })
                              }
                            }}
                            className={`px-2 py-0.5 rounded-full font-semibold cursor-pointer hover:opacity-80 transition-opacity ${
                              member.role === 'lider' ? 'bg-amber-500/20 text-amber-400' : 'bg-[#5EE6C0]/20 text-[#5EE6C0]'
                            }`}
                          >
                            {member.role === 'lider' ? 'Líder' : 'Membro'}
                          </button>
                          {member.status !== 'inserido' ? (
                            <button
                              onClick={async () => {
                                const res = await fetch('/api/signup/promote', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    signup_email: member.email,
                                    signup_name: member.name,
                                    ministry_id: m.id,
                                    role: member.role,
                                  }),
                                })
                                if (res.ok) {
                                  setStats(prev => {
                                    if (!prev) return prev
                                    return {
                                      ...prev,
                                      ministryStats: prev.ministryStats.map(ms =>
                                        ms.id === m.id
                                          ? { ...ms, members: ms.members.map((mb, idx) => idx === i ? { ...mb, status: 'inserido' } : mb) }
                                          : ms
                                      ),
                                    }
                                  })
                                } else {
                                  alert('Erro ao inserir membro.')
                                }
                              }}
                              className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 font-semibold hover:bg-green-500/30 transition-colors"
                            >
                              Inserir
                            </button>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-500 font-semibold">
                              Inserido
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* Inscrições recentes */}
          {stats.recentSignups.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Inscrições Recentes
              </h3>

              {stats.recentSignups.map(s => (
                <div key={s.id} className="card p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{formatDate(s.created_at)}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-lg bg-[#5EE6C0]/10 text-[#5EE6C0] font-semibold">
                    {s.ministry_count} {s.ministry_count === 1 ? 'ministério' : 'ministérios'}
                  </span>
                </div>
              ))}
            </section>
          )}

          {/* Não encontraram o ministério */}
          {stats.otherMinistrySignups && stats.otherMinistrySignups.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <span className="text-base">❓</span>
                Não encontraram o ministério ({stats.otherMinistrySignups.length})
              </h3>

              {stats.otherMinistrySignups.map(s => (
                <div key={s.id} className="card p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-[10px] text-[var(--muted-foreground)]">{formatDate(s.created_at)}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="text-xs px-2 py-1 rounded-lg bg-purple-500/10 text-purple-400 font-semibold">
                      {s.other_ministry}
                    </span>
                    {s.other_role && (
                      <span className="text-xs px-2 py-1 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]">
                        {s.other_role}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">{s.email}</p>
                </div>
              ))}
            </section>
          )}
        </>
      )}

      {tab === 'gerenciar' && (
        <>
          <div className="flex justify-end">
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5EE6C0] text-[#0B1220] text-sm font-semibold hover:bg-[#4CD4AE] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Novo
            </button>
          </div>

          {showAdd && (
            <div className="card p-4 space-y-3">
              <h3 className="font-semibold text-sm">Novo Ministério</h3>
              <input
                type="text"
                placeholder="Nome do ministério"
                value={newName}
                onChange={e => handleNameChange(e.target.value)}
                className="w-full"
              />
              <input
                type="text"
                placeholder="Slug (gerado automaticamente)"
                value={newSlug}
                onChange={e => setNewSlug(e.target.value)}
                className="w-full text-sm"
              />
              <select
                value={newGroup}
                onChange={e => setNewGroup(e.target.value)}
                className="w-full"
              >
                <option value="Integração">Integração</option>
                <option value="Culto">Culto</option>
                <option value="Esporte">Esporte</option>
                <option value="Comunidade">Comunidade</option>
                <option value="Espiritual">Espiritual</option>
                <option value="Operacional">Operacional</option>
                <option value="Alive">Alive</option>
                <option value="Comunicação">Comunicação</option>
                <option value="Administrativo">Administrativo</option>
                <option value="Outros">Outros</option>
              </select>
              <div className="flex gap-2">
                <button
                  onClick={addMinistry}
                  disabled={saving || !newName.trim()}
                  className="px-4 py-2 rounded-xl bg-[#5EE6C0] text-[#0B1220] text-sm font-semibold hover:bg-[#4CD4AE] disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Adicionar'}
                </button>
                <button
                  onClick={() => { setShowAdd(false); setNewName(''); setNewSlug('') }}
                  className="px-4 py-2 rounded-xl bg-[var(--card)] border border-[var(--border)] text-sm hover:border-[#5EE6C0] transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <p className="text-sm text-[var(--muted-foreground)]">{ministries.length} ministérios cadastrados</p>
            {['Integração', 'Culto', 'Esporte', 'Comunidade', 'Espiritual', 'Operacional', 'Alive', 'Comunicação', 'Administrativo', 'Outros'].map(group => {
              const groupMinistries = ministries.filter(m => (m as any).group_name === group || (!((m as any).group_name) && group === 'Outros'))
              if (groupMinistries.length === 0) return null
              return (
                <div key={group} className="space-y-2">
                  <h4 className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">{group} ({groupMinistries.length})</h4>
                  {groupMinistries.map(m => (
                    <div key={m.id} className="card p-3">
                      {editingMinistry === m.id ? (
                        <div className="space-y-3">
                          <input value={editMinistryName} onChange={e => setEditMinistryName(e.target.value)} placeholder="Nome" />
                          <input value={editMinistrySlug} onChange={e => setEditMinistrySlug(e.target.value)} placeholder="Slug" className="text-sm" />
                          <select value={editMinistryGroup} onChange={e => setEditMinistryGroup(e.target.value)} className="w-full">
                            <option value="Integração">Integração</option>
                            <option value="Culto">Culto</option>
                            <option value="Esporte">Esporte</option>
                            <option value="Comunidade">Comunidade</option>
                            <option value="Espiritual">Espiritual</option>
                            <option value="Operacional">Operacional</option>
                            <option value="Alive">Alive</option>
                            <option value="Comunicação">Comunicação</option>
                            <option value="Administrativo">Administrativo</option>
                            <option value="Outros">Outros</option>
                          </select>
                          <div className="flex gap-2">
                            <button onClick={saveEditMinistry} disabled={saving} className="flex-1 bg-[#5EE6C0] text-[#0B1220] py-2 rounded-xl text-sm font-medium">
                              {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Salvar'}
                            </button>
                            <button onClick={() => setEditingMinistry(null)} className="px-4 py-2 text-[#94A3B8] text-sm">Cancelar</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium text-sm">{m.name}</span>
                            <span className="text-xs text-[var(--muted-foreground)] ml-2">/{m.slug}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button onClick={() => startEditMinistry(m)} className="p-2 rounded-lg text-[#5EE6C0] hover:bg-[#5EE6C0]/10 transition-colors">
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteMinistry(m.id, m.name)}
                              disabled={deleting === m.id}
                              className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                            >
                              {deleting === m.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
