// Typed client for the FastAPI backend. The frontend talks only to this API.

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init)
  if (!res.ok) {
    throw new ApiError(res.status, `GET ${path} failed with ${res.status}`)
  }
  return (await res.json()) as T
}

export interface Health {
  status: string
  version: string
  llm_model: string
  llm_configured: boolean
}

export const getHealth = (): Promise<Health> => apiGet<Health>('/health')
