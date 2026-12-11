import {useState} from 'react'
import {Badge} from '../components/ui/badge'
import {Button} from '../components/ui/button'
import {Card} from '../components/ui/card'
import {Input} from '../components/ui/input'
import {DetailDialog} from '../components/ui/dialog'
import {safeUrl, type SheetRow} from '../lib/model'
import {blocked, contacts, defaults, filterPartners, links, qualifiedPartner, specialties, stage, stages} from './model'
import type {PartnerData} from './usePartners'

const unique = (items:string[]) => [...new Set(items.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
function Field({label,value}:{label:string;value:string}) {
  return <div><dt className="label">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm">{value || 'Não informado'}</dd></div>
}
function Details({row,data,close}:{row:SheetRow;data:PartnerData;close:()=>void}) {
  const [target,setTarget]=useState(stage(row)), [message,setMessage]=useState(''), [problem,setProblem]=useState('')
  const latest=data.rows.find(r=>r['ID parceiro']===row['ID parceiro'])
  const unavailable=!latest || blocked(latest) || !!data.error || blocked(row)
  const disabled=unavailable || data.loading || data.saving
  const {linkedin,email,phone}=contacts(row)
  const actions=[['LinkedIn',linkedin],['E-mail',email && 'mailto:'+email],['Telefone',phone && 'tel:+'+phone.split('/').pop()],['WhatsApp',phone]]
  async function save() {
    setProblem(''); setMessage('')
    try {await data.save(row,target); close()} catch(e) {setProblem((e as Error).message)}
  }
  async function copy() {
    try {await navigator.clipboard.writeText(row['Abordagem sugerida']); setMessage('Abordagem copiada.')}
    catch {setProblem('Selecione a abordagem e copie o texto manualmente.')}
  }
  return <DetailDialog open onOpenChange={open=>{if(!open&&!data.saving)close()}} title={row['Escritório contábil']} description={[row.Cidade,row.UF].filter(Boolean).join(' · ')}>
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2"><Badge>{stage(row)}</Badge><Badge>{qualifiedPartner(row)?'Qualificado':'Em qualificação'}</Badge>{unavailable&&<Badge>Contato bloqueado</Badge>}</div>
      <dl className="grid gap-4 sm:grid-cols-2">{['Especialidades','Perfil dos clientes','Evidência de clientes de médio porte','Justificativa','Fit Score','Access Score','Prioridade','Data descoberta','Decisor','Cargo','E-mail profissional público','Telefone / WhatsApp profissional público','Responsável','Próxima ação','Observações manuais'].map(k=><Field key={k} label={k} value={row[k]}/>)}</dl>
      {safeUrl(row.Website)&&<a className="subtle-link" href={safeUrl(row.Website)} target="_blank" rel="noreferrer">Website do escritório</a>}
      {!unavailable&&<div className="flex flex-wrap gap-2">{actions.filter(([,url])=>url).map(([label,url])=><Button key={label} variant="outline" size="sm" asChild><a href={url} target="_blank" rel="noreferrer">{label}</a></Button>)}</div>}
      <section className="space-y-2"><h3 className="font-semibold">Abordagem personalizada</h3><p className="whitespace-pre-wrap text-sm">{row['Abordagem sugerida']||'Sem abordagem cadastrada.'}</p><Button variant="outline" disabled={disabled||!row['Abordagem sugerida']} onClick={copy}>Copiar abordagem</Button></section>
      <section className="space-y-2"><h3 className="font-semibold">Fontes da pesquisa</h3>{['Fonte do perfil de clientes','Fonte cargo','Fonte contato'].map(k=><div key={k}><p className="label">{k}</p>{links(row[k]).length?links(row[k]).map(url=><a key={url} className="subtle-link block break-all text-sm" href={url} target="_blank" rel="noreferrer">{url}</a>):<p className="text-sm">{row[k]||'Não informada'}</p>}</div>)}</section>
      <label className="grid gap-2 text-sm font-medium">Status da parceria<select disabled={disabled} value={target} onChange={e=>setTarget(e.target.value)}>{[...new Set([stage(row),...stages])].map(s=><option key={s}>{s}</option>)}</select></label>
      <Button disabled={disabled||target===stage(row)} onClick={save}>{data.saving?'Salvando…':'Salvar status'}</Button>
      {message&&<p role="status">{message}</p>}{problem&&<p role="alert">{problem}</p>}
    </div>
  </DetailDialog>
}
export function Partners({data,connected}:{data:PartnerData;connected:boolean}) {
  const [filters,setFilters]=useState(defaults),[selected,select]=useState<SheetRow|null>(null)
  const rows=filterPartners(data.rows,filters)
  const options:[keyof typeof defaults,string,string[]][]=[
    ['uf','Estado',unique(data.rows.map(r=>r.UF))],['status','Status',unique([...stages,...data.rows.map(stage)])],
    ['specialty','Especialidade',unique(data.rows.flatMap(specialties))],['qualification','Qualificação',['Qualificado','Em qualificação']],
    ['contact','Contato direto',['Disponível','Indisponível']],['sort','Ordenar por',['Prioridade','Fit Score','Access Score','Data descoberta']]
  ]
  if(!connected)return <Card className="p-5">Conecte sua conta Google para consultar os parceiros.</Card>
  if(data.error)return <Card className="space-y-3 p-5"><p role="alert">{data.error}</p><Button variant="outline" onClick={data.retry}>Tentar novamente</Button></Card>
  if(data.loading&&!data.rows.length)return <Card className="p-5" role="status">Carregando parceiros…</Card>
  return <div className="space-y-4"><Card className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
    <label className="grid gap-1 text-xs">Busca<Input value={filters.query} onChange={e=>setFilters({...filters,query:e.target.value})} placeholder="Escritório ou decisor"/></label>
    {options.map(([key,label,values])=><label key={key} className="grid min-w-0 gap-1 text-xs">{label}<select className="min-w-0" value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}>{key!=='sort'&&<option value="">Todos</option>}{values.map(v=><option key={v}>{v}</option>)}</select></label>)}
    <Button variant="ghost" className="self-end" onClick={()=>setFilters(defaults)}>Limpar filtros</Button></Card>
    <p className="label">{rows.length} de {data.rows.length} escritórios</p>
    {!rows.length?<Card className="p-6">{data.rows.length?'Nenhum parceiro corresponde aos filtros.':'Nenhum parceiro cadastrado na aba Contadores.'}</Card>:<>
    <div className="grid gap-3 sm:grid-cols-2 lg:hidden">{rows.map(r=><Card key={r['ID parceiro']} className="space-y-2 p-4"><button className="font-semibold text-left subtle-link" onClick={()=>select(r)}>{r['Escritório contábil']}</button><p className="label">{r.Cidade} · {r.UF} · {r.Decisor||'Sem decisor'}</p><p className="text-sm">Fit {r['Fit Score']} · Acesso {r['Access Score']} · Prioridade {r.Prioridade}</p><Badge>{stage(r)}</Badge>{blocked(r)&&<Badge>Não contatar</Badge>}</Card>)}</div>
    <Card className="hidden overflow-x-auto lg:block"><table className="w-full"><thead className="bg-muted"><tr>{['Escritório','Decisor','Fit','Acesso','Prioridade','Status'].map(k=><th key={k} className="table-cell">{k}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r['ID parceiro']} className="border-t"><td className="table-cell"><button className="subtle-link text-left font-semibold" onClick={()=>select(r)}>{r['Escritório contábil']}</button><p className="label">{r.Cidade} · {r.UF}</p></td>{['Decisor','Fit Score','Access Score','Prioridade'].map(k=><td key={k} className="table-cell">{r[k]||'—'}</td>)}<td className="table-cell"><Badge>{stage(r)}</Badge>{blocked(r)&&<Badge>Não contatar</Badge>}</td></tr>)}</tbody></table></Card></>}
    {selected&&<Details row={selected} data={data} close={()=>select(null)}/>}</div>
}
