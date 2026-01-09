import { storageKeys, getApiBaseUrl } from '@/lib/utils'
import type { AuthResponse, Note } from '@/types'

const API_BASE = getApiBaseUrl()

type RequestInitWithBody = Omit<RequestInit, 'body'> & {
  body?: Record<string, unknown>
}

async function apiFetch<T>(path: string, init: RequestInitWithBody = {}) {
  const token = localStorage.getItem(storageKeys.token)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || response.statusText)
  }

  if (response.status === 204) return null as T
  return (await response.json()) as T
}

export async function login(email: string, password: string) {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export async function register(email: string, password: string, name?: string) {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, name },
  })
}

export async function listNotes() {
  return apiFetch<Note[]>('/notes')
}

export async function searchNotes(tags: string[]) {
  const qs = encodeURIComponent(tags.join(','))
  return apiFetch<Note[]>(`/notes/search?tags=${qs}`)
}

export type NoteInput = {
  title: string
  content: string
  tags?: string[]
}

export async function createNote(payload: NoteInput) {
  return apiFetch<Note>('/notes', {
    method: 'POST',
    body: payload,
  })
}

export async function updateNote(id: number, payload: NoteInput) {
  return apiFetch<Note>(`/notes/${id}`, {
    method: 'PUT',
    body: payload,
  })
}

export async function deleteNote(id: number) {
  return apiFetch<{ deleted: boolean }>(`/notes/${id}`, {
    method: 'DELETE',
  })
}
