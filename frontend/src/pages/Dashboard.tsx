import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'

import {
  createNote,
  deleteNote,
  listNotes,
  searchNotes,
  updateNote,
} from '@/lib/api'
import type { NoteInput } from '@/lib/api'
import type { Note } from '@/types'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { NoteForm } from '@/components/NoteForm'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/context/AuthContext'

export function DashboardPage() {
  const { logout, userEmail } = useAuth()
  const navigate = useNavigate()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('work, personal')
  const [searching, setSearching] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Note | null>(null)
  const [saving, setSaving] = useState(false)

  const tagFilters = useMemo<string[]>(
    () =>
      filter
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    [filter],
  )

  const load = async () => {
    setLoading(true)
    try {
      const data = await listNotes()
      setNotes(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load notes'
      toast.error(message)
      if (message.toLowerCase().includes('unauthorized')) {
        logout()
        navigate('/')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSearch = async () => {
    if (!tagFilters.length) {
      load()
      return
    }
    setSearching(true)
    try {
      const data = await searchNotes(tagFilters)
      setNotes(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Search failed'
      toast.error(message)
    } finally {
      setSearching(false)
    }
  }

  const handleSave = async (payload: NoteInput) => {
    setSaving(true)
    try {
      if (editing) {
        await updateNote(editing.id, payload)
        toast.success('Note updated')
      } else {
        await createNote(payload)
        toast.success('Note created')
      }
      await load()
      setDialogOpen(false)
      setEditing(null)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Save failed'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this note?')) return
    try {
      await deleteNote(id)
      toast.success('Note deleted')
      setNotes((prev) => prev.filter((note) => note.id !== id))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Delete failed'
      toast.error(message)
    }
  }

  const header = (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm text-muted-foreground">Welcome{userEmail ? `, ${userEmail}` : ''}</p>
        <h1 className="text-2xl font-semibold">Your Notes</h1>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            logout()
            navigate('/')
          }}
          aria-label="Logout"
        >
          Logout
        </Button>
        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) setEditing(null)
          }}
        >
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New note
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit note' : 'New note'}</DialogTitle>
            </DialogHeader>
            <NoteForm
              initial={editing ?? undefined}
              onSubmit={handleSave}
              submitting={saving}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10">
        {header}

        <div className="flex flex-col gap-3 rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <div className="flex flex-1 items-center gap-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter by tags, e.g., work, personal"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={load} disabled={loading}>
                Refresh
              </Button>
              <Button onClick={handleSearch} disabled={searching}>
                {searching ? 'Searching...' : 'Search'}
              </Button>
            </div>
          </div>
          {tagFilters.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tagFilters.map((tag: string) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner />
          </div>
        ) : notes.length === 0 ? (
          <div className="rounded-lg border bg-white p-8 text-center text-muted-foreground shadow-sm">
            No notes yet. Create your first one.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {notes.map((note) => (
              <Card key={note.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-start justify-between gap-2">
                    <span>{note.title}</span>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditing(note)
                          setDialogOpen(true)
                        }}
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(note.id)}
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {note.content}
                  </p>
                  {note.tags?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {note.tags.map((tag: string) => (
                        <Badge key={tag}>{tag}</Badge>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
                <CardFooter className="justify-between text-xs text-muted-foreground">
                  <span>
                    Updated {new Date(note.updatedAt).toLocaleDateString()}{' '}
                    {new Date(note.updatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
