import { request, type Session } from '../lib/google.ts'
import type { SheetRow } from '../lib/model'
import { blocked, parsePartners, stages } from './model.ts'

const range = encodeURIComponent("'Contadores'!A:ZZ")
async function snapshot(session: Session) {
  const result = await request<{values?: string[][]}>(session, '/values/' + range)
  const values = result.values || []
  return {rows: parsePartners(values), headers: values[0]}
}
export async function readPartners(session: Session) {
  return (await snapshot(session)).rows
}
export async function saveStatus(session: Session, original: SheetRow, target: string) {
  if (!stages.includes(target)) throw Error('Status de parceria inválido.')
  const current = await snapshot(session)
  const byId = (r: SheetRow) => r['ID parceiro'] === original['ID parceiro']
  const row = current.rows.find(byId)
  if (!row || blocked(row) || row['Status parceria'] !== original['Status parceria']) {
    throw Error('O registro mudou ou está bloqueado. Atualize e reabra os detalhes.')
  }
  const meta = await request<{sheets:{properties:{title:string;sheetId:number}}[]}>(session,'?fields=sheets(properties(title,sheetId))')
  const sheetId = meta.sheets.find(s => s.properties.title === 'Contadores')?.properties.sheetId
  if (sheetId == null) throw Error('Aba Contadores indisponível.')
  const column = current.headers.indexOf('Status parceria'), index = Number(row._row)-1
  const range = {sheetId, startRowIndex:index, endRowIndex:index+1, startColumnIndex:column, endColumnIndex:column+1}
  const before = row['Status parceria']
  const change = before ? {findReplace:{range,find:before,replacement:target,matchCase:true,matchEntireCell:true}} :
    {updateCells:{range,rows:[{values:[{userEnteredValue:{stringValue:target}}]}],fields:'userEnteredValue'}}
  const result = await request<{replies:{findReplace?:{occurrencesChanged?:number}}[]}>(session, ':batchUpdate',
    {method:'POST', body:JSON.stringify({requests:[change]})})
  const rows = await readPartners(session)
  if ((before && result.replies[0]?.findReplace?.occurrencesChanged !== 1) || rows.find(byId)?.['Status parceria'] !== target) {
    throw Error('A releitura não confirmou a alteração. Atualize antes de tentar novamente.')
  }
  return rows
}
