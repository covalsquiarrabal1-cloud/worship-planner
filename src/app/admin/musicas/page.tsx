'use client'

import { useState, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Music, ExternalLink, Loader2, Plus, Trash2, X, MessageSquare, Link2, ChevronUp, ChevronDown, Edit2 } from 'lucide-react'
import Link from 'next/link'

interface SongEvent {
  id: string
  event_date: string
  day_of_week: string
  scale_type: { name: string } | null
  songs: {
    id: string
    order_num: number
    title: string
    version: string | null
    minister: string | null
    youtube_url: string | null
  }[]
}

interface Suggestion {
  id: string
  member_name: string
  member_email: string | null
  link: string | null
  message: string | null
  is_read: boolean
  created_at: string
}

export default function AdminMusicasPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<SongEvent[]>([])
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState<string | null>(null) // event_id
  const [editingLink, setEditingLink] = useState<string | null>(null) // song_id
  const [linkValue, setLinkValue] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [newMinister, setNewMinister] = useState('')
  const [newVersion, setNewVersion] = useState('')
  const [editingSong, setEditingSong] = useState<string | null>(null)
  const [editSongData, setEditSongData] = useState({ title: '', version: '', minister: '' })
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<'musicas' | 'sugestoes'>('musicas')
  const [generating, setGenerating] = useState(false)
  const [generatingEvent, setGeneratingEvent] = useState<string | null>(null)

  useEffect(() => {
    loadData(true)
  }, [currentDate])

  async function loadData(showSpinner = false) {
    if (showSpinner) setLoading(true)
    const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
    const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')

    const [songsRes, suggestionsRes] = await Promise.all([
      fetch(`/api/songs?start=${start}&end=${end}`),
      fetch('/api/suggestions'),
    ])

    if (songsRes.ok) {
      const data = await songsRes.json()
      setEvents(Array.isArray(data) ? data : [])
    }
    if (suggestionsRes.ok) {
      const data = await suggestionsRes.json()
      setSuggestions(Array.isArray(data) ? data : [])
    }
    setLoading(false)
  }

  async function generateSongs() {
    if (!confirm('Gerar louvores automaticamente para todos os dias do mês? Isso substituirá os louvores existentes.')) return
    setGenerating(true)
    const month = currentDate.getMonth() + 1
    const year = currentDate.getFullYear()
    const res = await fetch('/api/gerar-louvores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month, year }),
    })
    const data = await res.json()
    if (!res.ok) {
      alert('Erro: ' + (data.error || 'Erro desconhecido'))
    } else {
      alert(`${data.songsCreated} louvores gerados com sucesso!`)
      loadData()
    }
    setGenerating(false)
  }

  async function generateSongsForEvent(eventId: string, scaleName: string) {
    const hasSongs = events.find(e => e.id === eventId)?.songs?.length || 0
    if (hasSongs > 0) {
      if (!confirm(`Substituir os ${hasSongs} louvores existentes de ${scaleName}?`)) return
    }
    setGeneratingEvent(eventId)
    const res = await fetch('/api/gerar-louvores/individual', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId }),
    })
    const data = await res.json()
    if (!res.ok) {
      alert('Erro: ' + (data.error || 'Erro desconhecido'))
    } else {
      loadData()
    }
    setGeneratingEvent(null)
  }

  async function addSong(eventId: string) {
    if (!newTitle.trim()) return
    setSaving(true)

    const existingSongs = events.find(e => e.id === eventId)?.songs || []
    const nextOrder = existingSongs.length + 1

    await fetch('/api/songs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_id: eventId,
        title: newTitle.trim(),
        version: newVersion.trim() || null,
        minister: newMinister.trim() || null,
        youtube_url: newUrl.trim() || null,
        order_num: nextOrder,
      }),
    })

    setNewTitle('')
    setNewUrl('')
    setNewVersion('')
    setNewMinister('')
    setShowAddForm(null)
    setSaving(false)
    loadData()
  }

  async function deleteSong(id: string) {
    if (!confirm('Remover este louvor?')) return
    await fetch(`/api/songs?id=${id}`, { method: 'DELETE' })
    loadData()
  }

  async function deleteSuggestion(id: string) {
    await fetch(`/api/suggestions?id=${id}`, { method: 'DELETE' })
    setSuggestions(prev => prev.filter(s => s.id !== id))
  }

  async function saveLink(songId: string) {
    await fetch('/api/songs/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: songId, youtube_url: linkValue.trim() || null }),
    })
    setEditingLink(null)
    setLinkValue('')
    loadData()
  }

  async function moveSong(songId: string, eventId: string, direction: 'up' | 'down') {
    const event = events.find(e => e.id === eventId)
    if (!event) return
    const sorted = [...event.songs].sort((a, b) => a.order_num - b.order_num)
    const idx = sorted.findIndex(s => s.id === songId)
    if (idx === -1) return
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === sorted.length - 1) return

    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    const currentOrder = sorted[idx].order_num
    const swapOrder = sorted[swapIdx].order_num

    await Promise.all([
      fetch('/api/songs/update', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: sorted[idx].id, order_num: swapOrder }) }),
      fetch('/api/songs/update', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: sorted[swapIdx].id, order_num: currentOrder }) }),
    ])
    loadData()
  }

  async function saveEditSong(songId: string) {
    await fetch('/api/songs/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: songId, title: editSongData.title, version: editSongData.version || null, minister: editSongData.minister || null }),
    })
    setEditingSong(null)
    loadData()
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Sub-tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <Link href="/admin" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Escalas
        </Link>
        <Link href="/admin/membros" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Membros
        </Link>
        <Link href="/admin/musicas" className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#5EE6C0] text-[#0B1220] shadow-[0_2px_8px_rgba(94,230,192,0.3)]">
          Músicas
        </Link>
        <Link href="/admin/minha-escala" className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--card)] border border-[var(--border)]">
          Minha Escala
        </Link>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setTab('musicas')}
          className={`py-5 rounded-2xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${tab === 'musicas' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-lg shadow-[#5EE6C0]/20' : 'bg-[#1A2540] border border-[#25324A] text-[#94A3B8]'}`}
        >
          <Music className="w-5 h-5" />
          Músicas
        </button>
        <button
          onClick={() => setTab('sugestoes')}
          className={`py-5 rounded-2xl text-sm font-semibold transition-all flex items-center justify-center gap-2 relative ${tab === 'sugestoes' ? 'bg-[#5EE6C0] text-[#0B1220] shadow-lg shadow-[#5EE6C0]/20' : 'bg-[#1A2540] border border-[#25324A] text-[#94A3B8]'}`}
        >
          <MessageSquare className="w-5 h-5" />
          Sugestões
          {suggestions.length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#F87171] text-white text-[10px] rounded-full flex items-center justify-center font-bold">
              {suggestions.length}
            </span>
          )}
        </button>
      </div>

      {tab === 'sugestoes' ? (
        /* === SUGESTÕES === */
        <div className="space-y-3">
          <h3 className="font-semibold">Sugestões dos Membros</h3>
          {suggestions.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">Nenhuma sugestão recebida.</p>
          ) : (
            suggestions.map((s) => (
              <div key={s.id} className="card space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{s.member_name}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {format(new Date(s.created_at), "dd/MM 'às' HH:mm")}
                    </p>
                  </div>
                  <button onClick={() => deleteSuggestion(s.id)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {s.message && <p className="text-sm">{s.message}</p>}
                {s.link && (
                  <a href={s.link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-400 hover:underline flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5" />
                    {s.link.length > 50 ? s.link.slice(0, 50) + '...' : s.link}
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        /* === MÚSICAS === */
        <>
          {/* Month Navigation + Generate button */}
          <div className="flex items-center justify-between">
            <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-2 rounded-lg bg-[var(--accent)]">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-semibold capitalize">
              {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
            </h2>
            <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-2 rounded-lg bg-[var(--accent)]">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={generateSongs}
              disabled={generating}
              className="flex flex-col items-center justify-center gap-2 bg-[#1A2540] border border-[#25324A] py-6 rounded-2xl hover:border-[#5EE6C0] transition-colors disabled:opacity-50"
            >
              {generating ? <Loader2 className="w-6 h-6 animate-spin text-[#5EE6C0]" /> : <span className="text-2xl">🎵</span>}
              <span className="text-xs font-semibold">GERAR LOUVORES</span>
            </button>
            <button
              onClick={async () => {
                if (!confirm('ATENÇÃO: Isso vai excluir TODOS os louvores do mês. Tem certeza?')) return
                const start = format(startOfMonth(currentDate), 'yyyy-MM-dd')
                const end = format(endOfMonth(currentDate), 'yyyy-MM-dd')
                const res = await fetch(`/api/songs/delete-all`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ start, end }),
                })
                const data = await res.json()
                if (res.ok) { alert('Todos os louvores excluídos.'); loadData() }
                else alert('Erro: ' + data.error)
              }}
              className="flex flex-col items-center justify-center gap-2 bg-[#1A2540] border border-[#25324A] py-6 rounded-2xl hover:border-[#F87171] transition-colors"
            >
              <span className="text-2xl">🗑</span>
              <span className="text-xs font-semibold">EXCLUIR LOUVORES</span>
            </button>
          </div>

          {events.length === 0 ? (
            <div className="text-center py-8 text-[var(--muted-foreground)]">
              <p>Nenhum evento neste mês. Gere a escala primeiro.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <div key={event.id} className="card space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-[var(--muted-foreground)] capitalize">
                        {event.day_of_week}, {format(new Date(event.event_date + 'T12:00:00'), 'dd/MM')}
                      </span>
                      <h4 className="font-semibold text-green-400">{event.scale_type?.name || '-'}</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => generateSongsForEvent(event.id, event.scale_type?.name || 'este dia')}
                        disabled={generatingEvent === event.id}
                        className="p-2 rounded-lg text-[#5EE6C0] hover:bg-[#5EE6C0]/10 disabled:opacity-50"
                        title="Gerar louvores para este dia"
                      >
                        {generatingEvent === event.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                      </button>
                      {event.songs.length > 0 && (
                        <button
                          onClick={async () => {
                            if (!confirm(`Excluir todos os louvores de ${event.scale_type?.name || 'este dia'}?`)) return
                            for (const song of event.songs) {
                              await fetch(`/api/songs?id=${song.id}`, { method: 'DELETE' })
                            }
                            loadData()
                          }}
                          className="p-2 rounded-lg text-red-400 hover:bg-red-500/10"
                          title="Excluir louvores deste dia"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => setShowAddForm(showAddForm === event.id ? null : event.id)}
                        className="p-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--border)]"
                        title="Adicionar louvor"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Songs list */}
                  {event.songs.length > 0 && (
                    <div className="space-y-1">
                      {event.songs.sort((a, b) => a.order_num - b.order_num).map((song) => (
                        <div key={song.id} className="space-y-1">
                          {editingSong === song.id ? (
                            <div className="bg-[var(--accent)] rounded-lg px-3 py-2 space-y-2">
                              <input className="!py-1 text-xs w-full" placeholder="Título" value={editSongData.title} onChange={(e) => setEditSongData(p => ({ ...p, title: e.target.value }))} />
                              <input className="!py-1 text-xs w-full" placeholder="Versão" value={editSongData.version} onChange={(e) => setEditSongData(p => ({ ...p, version: e.target.value }))} />
                              <input className="!py-1 text-xs w-full" placeholder="Ministro (ex: COVALSQUI / ÉRICA)" value={editSongData.minister} onChange={(e) => setEditSongData(p => ({ ...p, minister: e.target.value }))} />
                              <div className="flex gap-2">
                                <button onClick={() => saveEditSong(song.id)} className="px-3 py-1 bg-[#5EE6C0] text-[#0B1220] rounded text-xs font-medium">Salvar</button>
                                <button onClick={() => setEditingSong(null)} className="px-3 py-1 text-[var(--muted-foreground)] text-xs">Cancelar</button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 bg-[var(--accent)] rounded-lg px-3 py-2">
                              <div className="flex flex-col shrink-0">
                                <button onClick={() => moveSong(song.id, event.id, 'up')} className="p-0.5 text-[var(--muted-foreground)] hover:text-white"><ChevronUp className="w-3 h-3" /></button>
                                <button onClick={() => moveSong(song.id, event.id, 'down')} className="p-0.5 text-[var(--muted-foreground)] hover:text-white"><ChevronDown className="w-3 h-3" /></button>
                              </div>
                              <span className="text-xs text-[var(--muted-foreground)] w-5">{song.order_num}.</span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{song.title}</p>
                                {song.minister && <p className="text-xs text-[var(--muted-foreground)]">{song.minister}</p>}
                              </div>
                              <button
                                onClick={() => { setEditingSong(song.id); setEditSongData({ title: song.title, version: song.version || '', minister: song.minister || '' }) }}
                                className="p-1.5 text-[var(--muted-foreground)] hover:text-white shrink-0"
                                title="Editar"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {song.youtube_url ? (
                                <a href={song.youtube_url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-red-400 shrink-0">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              ) : null}
                              <button
                                onClick={() => { setEditingLink(song.id); setLinkValue(song.youtube_url || '') }}
                                className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded shrink-0"
                                title="Link"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => deleteSong(song.id)} className="p-1 text-red-400 hover:bg-red-500/10 rounded shrink-0">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                          {editingLink === song.id && editingSong !== song.id && (
                            <div className="flex gap-2 px-3">
                              <input type="url" placeholder="Cole o link" value={linkValue} onChange={(e) => setLinkValue(e.target.value)} autoFocus className="flex-1 !py-1.5 text-xs" />
                              <button onClick={() => saveLink(song.id)} className="px-3 py-1.5 bg-[#5EE6C0] text-[#0B1220] rounded text-xs font-medium shrink-0">Salvar</button>
                              <button onClick={() => setEditingLink(null)} className="p-1.5 text-[var(--muted-foreground)]"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add form */}
                  {showAddForm === event.id && (
                    <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                      <input type="text" placeholder="Nome do louvor" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus />
                      <input type="text" placeholder="Versão (ex: GABI SAMPAIO)" value={newVersion} onChange={(e) => setNewVersion(e.target.value)} />
                      <input type="text" placeholder="Ministro (ex: COVALSQUI / ÉRICA)" value={newMinister} onChange={(e) => setNewMinister(e.target.value)} />
                      <input type="url" placeholder="Link (YouTube, Spotify, etc.)" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
                      <div className="flex gap-2">
                        <button
                          onClick={() => addSong(event.id)}
                          disabled={saving || !newTitle.trim()}
                          className="flex-1 bg-[#5EE6C0] text-[#0B1220] font-medium py-2 rounded-lg text-sm disabled:opacity-40"
                        >
                          {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Adicionar'}
                        </button>
                        <button
                          onClick={() => { setShowAddForm(null); setNewTitle(''); setNewUrl(''); setNewVersion(''); setNewMinister('') }}
                          className="p-2 text-[var(--muted-foreground)]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
