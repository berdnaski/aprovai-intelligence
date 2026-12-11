import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '../lib/google'
import type { SheetRow } from '../lib/model'
import { readPartners, saveStatus } from './sheets'

export function usePartners(session: Session | null, refresh: Date | null) {
  const [rows, setRows] = useState<SheetRow[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  const [saving, setSaving] = useState(false)
  const generation = useRef(0)
  const writing = useRef(false)
  const active = useRef(session)
  active.current = session
  const retry = useCallback(() => setRevision(n => n+1), [])
  useEffect(() => {setRows([]); setError(''); setSaving(false); writing.current=false}, [session])
  useEffect(() => {
    if (!session || writing.current) return
    const version = ++generation.current
    setLoading(true)
    readPartners(session).then(data => {
      if (generation.current === version) {setRows(data); setError('')}
    }).catch(() => {
      if (generation.current === version) {setRows([]); setError('Não foi possível ler Contadores. Verifique a aba, os cabeçalhos, os IDs e a permissão de acesso.')}
    }).finally(() => {if (generation.current === version) setLoading(false)})
    return () => {generation.current++}
  }, [session, refresh, revision])
  async function save(row: SheetRow, target: string) {
    if (!session || writing.current) throw Error('Aguarde a sincronização.')
    writing.current=true
    generation.current++
    setSaving(true)
    try {
      const updated = await saveStatus(session,row,target)
      if (active.current === session) {setRows(updated); setError('')}
    } finally {
      if (active.current === session) {writing.current=false; setSaving(false); retry()}
    }
  }
  return {rows, error, loading, saving, retry, save}
}
export type PartnerData = ReturnType<typeof usePartners>
