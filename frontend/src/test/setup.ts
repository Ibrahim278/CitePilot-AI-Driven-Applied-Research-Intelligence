import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { resetHistoryCache } from '../api/history'
import { resetLibraryCache } from '../api/library'

afterEach(() => {
  localStorage.clear()
  resetHistoryCache()
  resetLibraryCache()
})
