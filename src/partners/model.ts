import { dateKey, localDate, norm, parseRows, safeUrl, whatsapp, type SheetRow } from '../lib/model.ts'

export const headers = [
  'ID parceiro', 'Escritório contábil', 'CNPJ raiz', 'Cidade', 'UF', 'Website',
  'Especialidades', 'Perfil dos clientes', 'Evidência de clientes de médio porte',
  'Fonte do perfil de clientes', 'Decisor', 'Cargo', 'LinkedIn profissional',
  'E-mail profissional público', 'Telefone / WhatsApp profissional público',
  'Fonte cargo', 'Fonte contato', 'Fit Score', 'Access Score', 'Prioridade',
  'Justificativa', 'Abordagem sugerida', 'Data descoberta', 'Última verificação',
  'ID execução', 'Status parceria', 'Responsável', 'Próxima ação', 'Observações manuais', 'Não contatar'
] as const
export const stages = ['Novo parceiro', 'Em pesquisa complementar', 'Contato realizado', 'Respondeu',
  'Reunião agendada', 'Em negociação', 'Parceria fechada', 'Sem interesse', 'Retomar futuramente']
export const stage = (r: SheetRow) => r['Status parceria'] || stages[0]
export const blocked = (r: SheetRow) => !['', 'nao', 'false', '0', 'no'].includes(norm(r['Não contatar'].trim()))
export function parsePartners(values: unknown[][]) {
  const cols = (values[0] || []).map(String)
  if (headers.some(h => cols.filter(c => c === h).length !== 1)) throw Error('Confira os cabeçalhos da aba Contadores.')
  const rows = parseRows(values)
  const ids = new Set<string>()
  for (const r of rows) {
    const id = r['ID parceiro'].trim()
    if (!id || ids.has(id)) throw Error('Há um ID parceiro ausente ou repetido. Confira a aba Contadores.')
    ids.add(id)
  }
  return rows
}
export function links(value: string) {
  return [...new Set((value.match(/https?:\/\/[^\s<>|;]+/gi) || [])
    .map(s => safeUrl(s.replace(/[.,)]+$/, ''))).filter(Boolean))]
}
export function contacts(r: SheetRow) {
  const url = safeUrl(r['LinkedIn profissional'])
  const linkedin = /^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/[^/?#]+/i.test(url) ? url : ''
  const raw = r['Telefone / WhatsApp profissional público'].trim()
  const phone = /^\+?[\d\s().-]+$/.test(raw) ? whatsapp(raw) : ''
  const email = r['E-mail profissional público'].trim()
  return {linkedin, phone, email: /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) ? email : ''}
}
const identified = (value: string) => !!value.trim() && !/^(?:n\/a|[-—]|pendente|a confirmar|nao (?:identific|inform|localiz|confirm|verific)|sem (?:evidencia|confirmacao))/i.test(norm(value.trim()))
export function direct(r: SheetRow) {
  const {linkedin, phone, email} = contacts(r)
  return identified(r.Decisor) && !!(linkedin || (links(r['Fonte contato']).length &&
    (email && !/^(?:contato|comercial|atendimento|info|financeiro|recepcao|vendas)@/i.test(email) || phone && !/institucional|geral/i.test(r['Fonte contato']))))
}
export function qualifiedPartner(r: SheetRow) {
  const evidence = norm(r['Evidência de clientes de médio porte'])
  return !blocked(r) && Number(r['Fit Score']) >= 60 && identified(r.Cargo) && direct(r) &&
    identified(r['Perfil dos clientes']) && identified(evidence) &&
    !/sem evidencia|porte nao comprovado|nao (?:foi |ha )?(?:confirmad|comprovad|evidencia)/.test(evidence) &&
    links(r['Fonte do perfil de clientes']).length > 0 && links(r['Fonte cargo']).length > 0
}
export const specialties = (r: SheetRow) => r.Especialidades.split(/[;,|\n]/).map(s => s.trim()).filter(Boolean)
export const defaults = {query:'', uf:'', status:'', specialty:'', qualification:'', contact:'', sort:'Prioridade'}
export function filterPartners(rows: SheetRow[], f: typeof defaults) {
  return rows.filter(r => norm(r['Escritório contábil']+' '+r.Decisor).includes(norm(f.query.trim())) &&
    (!f.uf || r.UF === f.uf) && (!f.status || stage(r) === f.status) &&
    (!f.specialty || specialties(r).includes(f.specialty)) &&
    (!f.qualification || qualifiedPartner(r) === (f.qualification === 'Qualificado')) &&
    (!f.contact || direct(r) === (f.contact === 'Disponível')))
    .sort((a,b) => (f.sort === 'Data descoberta' ? dateKey(b[f.sort]).localeCompare(dateKey(a[f.sort])) :
      Number(b[f.sort] || 0) - Number(a[f.sort] || 0)) || a['Escritório contábil'].localeCompare(b['Escritório contábil'],'pt-BR'))
}
export function partnerStats(rows: SheetRow[], today = localDate()) {
  const qualified = rows.filter(qualifiedPartner)
  return {registered: rows.length, qualified: qualified.length, today: qualified.filter(r => dateKey(r['Data descoberta']) === today).length,
    contacted: rows.filter(r => stages.slice(2,7).includes(stage(r))).length,
    negotiating: rows.filter(r => stage(r) === 'Em negociação').length, closed: rows.filter(r => stage(r) === 'Parceria fechada').length}
}
