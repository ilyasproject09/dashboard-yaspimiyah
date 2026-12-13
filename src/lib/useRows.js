import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabase.js'
import { startLoading, stopLoading } from './loading.js'

// Membaca satu tabel Supabase. Saat Supabase belum diatur, data contoh tetap dipakai.
export function useRows(table, fallback, mapRow, order = { column: 'id', ascending: true }) {
  const [items, setItems] = useState(fallback)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')
  const mapRef = useRef(mapRow)
  mapRef.current = mapRow

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      return
    }
    // Tampilkan overlay global saat data dimuat dari Supabase.
    startLoading('Memuat data...')
    try {
      setLoading(true)
      const query = supabase.from(table).select('*').order(order.column, {
        ascending: order.ascending,
      })
      const { data, error: queryError } = await query
      if (queryError) {
        setError(queryError.message)
      } else {
        setError('')
        setItems((data || []).map((row) => mapRef.current(row)))
      }
    } finally {
      stopLoading()
      setLoading(false)
    }
  }, [table, order.column, order.ascending])

  useEffect(() => {
    load()
  }, [load])

  return { items, setItems, loading, error, reload: load }
}
