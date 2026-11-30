'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, UserCircle, Guitar, Ban, Crown, Loader2, X, Trash2, Star } from 'lucide-react'
import Link from 'next/link'

interface Member {
  id: string
  name: string
  gender: 'male' | 'female'
  is_leader: boolean
  is_general_leader: boolean
  is_back: boolean
  is_blocked: boolean
  is_musician: boolean
  instrument: string | null
  email: string | null
  phone: string | null
}

export default function MembrosPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'male' | 'female' | 'musician'>('all')
  const [showForm, setShowForm] = useState(false)
  const [editingMember, setEditingMember] = useState<Member | null>(null)

  useEffect(() => {
    loadMembers()
  }, [])

  async function loadMembers() {
    const res = await fetch('/api/members')
    const data = await res.json()
    setMembers(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  async function toggleMemberBlock(id: string, currentBlocked: boolean) {
    await fetch('/api/members', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, is_blocked: !currentBlocked }),
    })
    setMembers(prev => prev.map(m => m.id === id ? { ...m, is_blocked: !currentBlocked } : m))
  }

  async function handleDeleteMember(id: string) {
    if (!confirm('Tem certeza que deseja excluir este membro?')) return
    await fetch(`/api/members?id=${id}`, { method: 'DELETE' })
    setMembers(prev => prev.filter(m => m.id !== id))
  }

  const filteredMembers = members.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' ||
      (filter === 'male' && m.gender === 'male') ||
      (filter === 'female' && m.gender === 'female') ||
      (filter === 'musician' && m.is_musician)
    return matchSearch && matchFilter
  })

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Sub-tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Link href="/admin" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Escalas
        </Link>
        <Link href="/admin/membros" className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#5EE6C0] text-[#0B1220] shadow-[0_2px_8px_rgba(94,230,192,0.3)]">
          Membros
        </Link>
        <Link href="/admin/musicas" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Músicas
        </Link>
        <Link href="/admin/minha-escala" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Minha Escala
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Membros</h2>
        <button
          onClick={() => { setEditingMember(null); setShowForm(true) }}
          className="flex items-center gap-2 bg-[#5EE6C0] text-[#0B1220] font-semibold px-5 py-2.5 rounded-lg text-sm hover:bg-[#4CD4AE]"
        >
          <Plus className="w-4 h-4" />
          Novo
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)]" />
        <input
          type="text"
          placeholder="Buscar membro..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-with-icon"
        />
      </div>

      {/* Filters */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { key: 'all', label: 'Todos' },
          { key: 'male', label: 'Homens' },
          { key: 'female', label: 'Mulheres' },
          { key: 'musician', label: 'Músicos' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key as typeof filter)}
            className={`py-4 rounded-2xl text-sm whitespace-nowrap font-semibold transition-all ${
              filter === f.key
                ? 'bg-[#5EE6C0] text-[#0B1220] shadow-lg shadow-[#5EE6C0]/20'
                : 'bg-[#1A2540] border border-[#25324A] text-[#94A3B8]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Members list */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : filteredMembers.length === 0 ? (
        <p className="text-center text-sm text-[var(--muted-foreground)] py-12">
          Nenhum membro encontrado.
        </p>
      ) : (
        <div className="space-y-2">
          {filteredMembers.map((member) => (
            <div
              key={member.id}
              className={`card flex items-center gap-4 ${member.is_blocked ? 'opacity-50' : ''}`}
            >
              <button
                onClick={() => { setEditingMember(member); setShowForm(true) }}
                className="flex items-center gap-4 flex-1 min-w-0 text-left"
              >
                <UserCircle className={`w-9 h-9 shrink-0 ${member.gender === 'male' ? 'text-blue-400' : 'text-pink-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-medium truncate">{member.name}</span>
                    {member.is_general_leader && <Star className="w-4 h-4 text-purple-400 shrink-0" />}
                    {member.is_leader && <Crown className="w-4 h-4 text-yellow-400 shrink-0" />}
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${member.is_blocked ? 'bg-red-500/10 text-red-400' : 'bg-green-500/10 text-green-400'}`}>
                      {member.is_blocked ? 'Inativo' : 'Ativo'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
                    {member.is_musician && (
                      <span className="flex items-center gap-1">
                        <Guitar className="w-3.5 h-3.5" />
                        {member.instrument}
                      </span>
                    )}
                    {member.is_back && <span className="bg-[var(--accent)] px-2 py-0.5 rounded text-xs">Back</span>}
                    {member.email && <span className="truncate">{member.email}</span>}
                  </div>
                </div>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleMemberBlock(member.id, member.is_blocked)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${member.is_blocked ? 'text-green-400 hover:bg-green-500/10' : 'text-orange-400 hover:bg-orange-500/10'}`}
                >
                  {member.is_blocked ? 'Ativar' : 'Inativar'}
                </button>
                <button
                  onClick={() => handleDeleteMember(member.id)}
                  className="p-2 text-[#F87171] hover:bg-[#F87171]/10 rounded-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Member Form Modal */}
      {showForm && (
        <MemberForm
          member={editingMember}
          onClose={() => setShowForm(false)}
          onSave={() => { setShowForm(false); loadMembers() }}
        />
      )}
    </div>
  )
}

function MemberForm({
  member,
  onClose,
  onSave,
}: {
  member: Member | null
  onClose: () => void
  onSave: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [instruments, setInstruments] = useState<{ id: string; name: string }[]>([])
  const [blockedDays, setBlockedDays] = useState<number[]>([])
  const [form, setForm] = useState({
    name: member?.name || '',
    gender: member?.gender || 'male',
    is_leader: member?.is_leader || false,
    is_general_leader: member?.is_general_leader || false,
    is_back: member?.is_back || false,
    is_blocked: member?.is_blocked || false,
    is_musician: member?.is_musician || false,
    instrument: member?.instrument || '',
    email: member?.email || '',
    phone: member?.phone || '',
  })

  useEffect(() => {
    fetch('/api/instruments')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setInstruments(data)
      })

    // Load existing day blocks for this member
    if (member) {
      fetch(`/api/member-day-blocks?member_id=${member.id}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setBlockedDays(data.map((d: any) => d.day_of_week))
          }
        })
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const payload = {
      ...form,
      instrument: form.is_musician ? form.instrument : null,
    }

    let res: Response
    let savedMemberId: string | null = null

    if (member) {
      res = await fetch('/api/members', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: member.id, ...payload }),
      })
      savedMemberId = member.id
    } else {
      res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    }

    if (!res.ok) {
      const data = await res.json()
      setError(data.error || 'Erro ao salvar')
      setLoading(false)
      return
    }

    // Get the new member ID if creating
    if (!member) {
      const created = await res.json()
      savedMemberId = created?.id || null
    }

    // Save day blocks
    if (savedMemberId) {
      await fetch('/api/member-day-blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ member_id: savedMemberId, days: blockedDays }),
      })
    }

    setLoading(false)
    onSave()
  }

  async function handleDelete() {
    if (!member) return
    if (!confirm('Tem certeza que deseja excluir este membro?')) return

    const res = await fetch(`/api/members?id=${member.id}`, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || 'Erro ao excluir')
      return
    }
    onSave()
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <div className="bg-[var(--card)] w-full max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto border border-[var(--border)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border)]">
          <h3 className="font-bold text-lg">
            {member ? 'Editar Membro' : 'Novo Membro'}
          </h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-[var(--accent)] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-7">
          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 px-4 py-3 rounded-lg">{error}</p>
          )}

          {/* Nome */}
          <div>
            <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-2">Nome</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="Nome completo"
            />
          </div>

          {/* Email */}
          <div>
            <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-2">E-mail (login)</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="opcional"
            />
          </div>

          {/* Telefone */}
          <div>
            <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-2">Telefone</label>
            <input
              type="tel"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="(18) 99999-9999"
            />
          </div>

          {/* Gênero */}
          <div>
            <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-3">Gênero</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, gender: 'male' })}
                className={`py-3 rounded-lg text-sm font-medium transition-all ${
                  form.gender === 'male'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                    : 'bg-[var(--accent)] text-[var(--muted-foreground)] hover:bg-[var(--border)]'
                }`}
              >
                Masculino
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, gender: 'female' })}
                className={`py-3 rounded-lg text-sm font-medium transition-all ${
                  form.gender === 'female'
                    ? 'bg-pink-500 text-white shadow-lg shadow-pink-500/20'
                    : 'bg-[var(--accent)] text-[var(--muted-foreground)] hover:bg-[var(--border)]'
                }`}
              >
                Feminino
              </button>
            </div>
          </div>

          {/* Opções */}
          <div>
            <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-3">Funções</label>
            <div className="bg-[var(--accent)] rounded-lg divide-y divide-[var(--border)]">
              <label className="flex items-center gap-4 cursor-pointer px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={form.is_general_leader}
                  onChange={(e) => setForm({ ...form, is_general_leader: e.target.checked })}
                />
                <span className="text-sm">Líder Adoração</span>
              </label>

              <label className="flex items-center gap-4 cursor-pointer px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={form.is_leader}
                  onChange={(e) => setForm({ ...form, is_leader: e.target.checked })}
                />
                <span className="text-sm">Líder de equipe</span>
              </label>

              <label className="flex items-center gap-4 cursor-pointer px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={form.is_back}
                  onChange={(e) => setForm({ ...form, is_back: e.target.checked })}
                />
                <span className="text-sm">Back vocal</span>
              </label>

              <label className="flex items-center gap-4 cursor-pointer px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={form.is_blocked}
                  onChange={(e) => setForm({ ...form, is_blocked: e.target.checked })}
                />
                <span className="text-sm text-red-400">Bloqueado (não escalar)</span>
              </label>

              <label className="flex items-center gap-4 cursor-pointer px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={form.is_musician}
                  onChange={(e) => setForm({ ...form, is_musician: e.target.checked })}
                />
                <span className="text-sm">Músico</span>
              </label>
            </div>
          </div>

          {/* Instrumento */}
          {form.is_musician && (
            <div>
              <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-2">Instrumento</label>
              <select
                value={form.instrument}
                onChange={(e) => setForm({ ...form, instrument: e.target.value })}
              >
                <option value="">Selecione</option>
                {instruments.map((instr) => (
                  <option key={instr.id} value={instr.name.toLowerCase()}>{instr.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Bloqueio por dia da semana */}
          <div>
            <label className="text-sm font-medium text-[var(--muted-foreground)] block mb-3">Bloqueio por dia da semana</label>
            <p className="text-xs text-[var(--muted-foreground)] mb-3">Dias em que este membro NÃO pode ser escalado:</p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {[
                { day: 0, label: 'Dom' },
                { day: 1, label: 'Seg' },
                { day: 2, label: 'Ter' },
                { day: 3, label: 'Qua' },
                { day: 4, label: 'Qui' },
                { day: 5, label: 'Sex' },
                { day: 6, label: 'Sáb' },
              ].map(({ day, label }) => {
                const isBlocked = blockedDays.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      setBlockedDays(prev =>
                        isBlocked ? prev.filter(d => d !== day) : [...prev, day]
                      )
                    }}
                    className={`py-2.5 rounded-lg text-xs font-medium transition-all ${
                      isBlocked
                        ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                        : 'bg-[var(--accent)] text-[var(--muted-foreground)] hover:bg-[var(--border)]'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-[var(--border)]">
            {member && (
              <button
                type="button"
                onClick={handleDelete}
                className="px-5 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 font-medium text-sm hover:bg-red-500/20 transition-colors"
              >
                Excluir
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-[#5EE6C0] text-[#0B1220] font-semibold py-3 rounded-lg disabled:opacity-50 flex items-center justify-center text-sm hover:bg-[#4CD4AE] transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
