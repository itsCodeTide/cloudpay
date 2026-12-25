import axios, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'
import type { ApiError, User } from '@/frontend/types'

const API_BASE = '/api'
const USER_KEY = 'cloudpay.user'
let accessTokenProvider: (() => Promise<string | null>) | null = null
let currentAccessToken: string | null = null

export class ApiClientError extends Error {
  constructor(public status: number, message: string, public body?: ApiError) {
    super(message)
    this.name = 'ApiClientError'
  }
}

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

export function setAccessTokenProvider(provider: () => Promise<string | null>) {
  accessTokenProvider = provider
}

export const sessionStorage = {
  getAccessToken: () => currentAccessToken,
  getRefreshToken: () => null,
  getUser: (): User | null => {
    if (typeof window === 'undefined') return null
    const value = window.localStorage.getItem(USER_KEY)
    if (!value) return null
    try { return JSON.parse(value) as User } catch { return null }
  },
  saveUser: (user: User) => {
    if (typeof window !== 'undefined') window.localStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  save: (session: { user: User }) => sessionStorage.saveUser(session.user),
  saveTokens: (accessToken: string, _refreshToken?: string | null) => { currentAccessToken = accessToken },
  clear: () => {
    currentAccessToken = null
    if (typeof window === 'undefined') return
    window.localStorage.removeItem(USER_KEY)
  },
}

function toApiError(error: unknown): ApiClientError {
  const axiosError = error as AxiosError<ApiError>
  const body = axiosError.response?.data
  const message =
    (body as { message?: string })?.message ??
    axiosError.message ??
    'Request failed'
  return new ApiClientError(axiosError.response?.status ?? 0, message, body)
}

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = accessTokenProvider ? await accessTokenProvider() : currentAccessToken
  currentAccessToken = token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(response => response, error => Promise.reject(toApiError(error)))

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await api.request<T>(config)
    return response.data
  } catch (error) {
    if (error instanceof ApiClientError) throw error
    throw toApiError(error)
  }
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong') {
  return error instanceof ApiClientError ? error.message : error instanceof Error ? error.message : fallback
}
