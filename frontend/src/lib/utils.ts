import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const storageKeys = {
  token: 'quicknotes_token',
  userEmail: 'quicknotes_email',
}

export function getApiBaseUrl() {
  return import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
}
