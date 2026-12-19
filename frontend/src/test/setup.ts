import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { resetHistoryCache } from '../api/history'

afterEach(() => {
  localStorage.clear()
  resetHistoryCache()
})
