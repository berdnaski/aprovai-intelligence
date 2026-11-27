export const TABS = ['Empresas','Decisores','Pipeline','Interações','Fontes','Descartados','Execuções','Configurações','Dashboard'] as const
export type Tab = typeof TABS[number]
export type SheetRow = Record<string,string> & { _row: string }
export type Database = Record<Tab,SheetRow[]>
export const STAGES=['Novo lead','Em pesquisa complementar','Pronto para abordagem','Contato realizado','Respondeu','Reunião agendada','Demonstração realizada','Proposta comercial','Piloto em implantação','Piloto ativo','Cliente pagante','Perdido','Sem interesse','Retomar futuramente'] as const
export const OPEN_STAGES:readonly string[] = STAGES.slice(0,3)
export const EMPTY=():Database=>Object.fromEntries(TABS.map(t=>[t,[]])) as unknown as Database
export const text=(v:unknown)=>v==null?'':String(v)
export function parseRows(values:unknown[][]=[]):SheetRow[]{const [header,...data]=values; if(!header)return [];return data.map((row,i)=>({...Object.fromEntries(header.map((h,j)=>[text(h),text(row[j])])),_row:String(i+2)})).filter(r=>Object.entries(r).some(([k,v])=>k!=='_row'&&v.trim()))}
export function joined(db:Database){const byId=new Map(db.Pipeline.map(r=>[r['ID empresa'],r]));return db.Empresas.filter(r=>r['ID empresa']).map(company=>({company,pipeline:byId.get(company['ID empresa']),people:db.Decisores.filter(r=>r['ID empresa']===company['ID empresa']),sources:db.Fontes.filter(r=>r['ID empresa']===company['ID empresa']),interactions:db['Interações'].filter(r=>r['ID empresa']===company['ID empresa'])}))}
export type Lead=ReturnType<typeof joined>[number]
export const idOf=(l:Lead)=>l.company['ID empresa']
export const nameOf=(l:Lead)=>l.company['Nome fantasia']||l.company['Razão social']||idOf(l)
export const stageOf=(l:Lead)=>l.pipeline?.['Etapa']||'Novo lead'
export const excluded=(l:Lead)=>/^(sim|true|1|yes|x)$/i.test((l.company['Não contatar']||'').trim())
export const qualified=(l:Lead)=>Number(l.company['Fit Score'])>=60&&!/pendente/i.test(l.company['Status pesquisa']||'')&&l.people.some(p=>p['Nome completo'])&&Boolean(l.company['Telefone comercial']||l.company['WhatsApp comercial']||l.company['E-mail corporativo']||l.company['LinkedIn institucional']||l.people.some(p=>p['LinkedIn profissional']||p['E-mail corporativo público']||p['Telefone comercial']||p['WhatsApp comercial']))
export const priority=(l:Lead)=>Number(l.company['Prioridade comercial'])||Math.round(.7*(Number(l.company['Fit Score'])||0)+.3*(Number(l.company['Access Score'])||0))
export const isNew=(l:Lead)=>!excluded(l)&&OPEN_STAGES.includes(stageOf(l))
export function localDate(d=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
export const dateKey=(s:string)=>/^\d{2}\/\d{2}\/\d{4}/.test(s)?s.slice(0,10).split('/').reverse().join('-'):s.slice(0,10)
export const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function safeUrl(s:string){try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
export function whatsapp(s:string){const n=s.replace(/\D/g,'');const full=n.length===10||n.length===11?'55'+n:n;return /^55\d{10,11}$/.test(full)?'https://wa.me/'+full:''}
export type Update={stage:string;owner:string;nextAction:string;nextDate:string;notes:string;channel:string;summary:string;result:string}
export const updateDefaults=(l:Lead):Update=>({stage:stageOf(l),owner:l.pipeline?.['Responsável']||'',nextAction:l.pipeline?.['Próxima ação']||'',nextDate:dateKey(l.pipeline?.['Data próxima ação']||''),notes:l.pipeline?.['Observações manuais']||'',channel:'WhatsApp',summary:'',result:''})
export function stats(db:Database){const leads=joined(db),today=localDate(),newToday=leads.filter(l=>dateKey(l.company['Data descoberta']||'')===today&&qualified(l));return {total:leads.length,restaurants:leads.filter(l=>l.company.Segmento==='Restaurante').length,builders:leads.filter(l=>l.company.Segmento==='Construtora').length,people:db.Decisores.length,queue:leads.filter(isNew).length,contacted:leads.filter(l=>!OPEN_STAGES.includes(stageOf(l))).length,qualified:leads.filter(qualified).length,meetings:leads.filter(l=>stageOf(l)==='Reunião agendada').length,pilots:leads.filter(l=>stageOf(l)==='Piloto ativo').length,clients:leads.filter(l=>stageOf(l)==='Cliente pagante').length,todayR:newToday.filter(l=>l.company.Segmento==='Restaurante').length,todayC:newToday.filter(l=>l.company.Segmento==='Construtora').length,states:new Set(leads.map(l=>l.company.UF).filter(Boolean)).size}}
