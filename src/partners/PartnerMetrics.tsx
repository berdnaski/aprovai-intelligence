import {Card, CardContent, CardHeader, CardTitle} from '../components/ui/card'
import {partnerStats} from './model'
import type {PartnerData} from './usePartners'

export function PartnerMetrics({data,connected}:{data:PartnerData;connected:boolean}) {
  const s=partnerStats(data.rows)
  const available=connected && !data.error && (!data.loading || data.rows.length>0)
  return <Card><CardHeader><CardTitle>Parcerias contábeis</CardTitle></CardHeader><CardContent>
    {available?<dl className="grid grid-cols-2 gap-4 md:grid-cols-5">{Object.entries({
      'Cadastrados':s.registered,'Qualificados':s.qualified,'Em contato ou avançados':s.contacted,
      'Em negociação':s.negotiating,'Parcerias fechadas':s.closed
    }).map(([label,value])=><div key={label}><dt className="label">{label}</dt><dd className="mt-1 text-xl font-semibold">{value}</dd></div>)}</dl>:<p role="status">{!connected?'Conecte o Google Sheets para ver os indicadores.':data.error||'Carregando parceiros…'}</p>}
  </CardContent></Card>
}
