import test from 'node:test'
import assert from 'node:assert/strict'
import {headers,parsePartners,defaults,qualifiedPartner,filterPartners,partnerStats,contacts,direct,blocked} from '../src/partners/model.ts'
import {saveStatus} from '../src/partners/sheets.ts'

const item = {'ID parceiro':'test','Escritório contábil':'Escritório fictício','Decisor':'Pessoa teste','Cargo':'Sócia',
  'Fit Score':'80', 'Access Score':'75', UF:'MG', Prioridade:'70','Especialidades':'Fiscal; Obras',
  'Perfil dos clientes':'Empresas de serviços','Evidência de clientes de médio porte':'Atende médias empresas',
  'Fonte do perfil de clientes':'https://example.org/perfil','Fonte cargo':'https://example.org/equipe',
  'LinkedIn profissional':'https://www.linkedin.com/in/teste','Data descoberta':'11/12/2026','Status parceria':'Novo parceiro',
  'Observações manuais':'Anotação preservada'}
function values(fields:Record<string,string>={}) {
  const data:Record<string,string>={...item,...fields}
  return headers.map(h=>data[h]||'')
}
const row=(fields:Record<string,string>={})=>parsePartners([headers,values(fields)])[0]
test('accepts reordered columns and legacy status, rejects duplicate IDs and damaged headers',()=>{
  assert.equal(parsePartners([[...headers].reverse(),values({'Status parceria':'Legado'}).reverse()])[0]['Status parceria'],'Legado')
  assert.throws(()=>parsePartners([headers,values(),values()]),/ID parceiro/)
  assert.throws(()=>parsePartners([headers.slice(1)]),/cabeçalhos/)
})
test('qualification needs evidence, decision maker and direct channel; opt-outs are excluded',()=>{
  assert.ok(qualifiedPartner(row()))
  for(const fields of [{'Fonte cargo':''},{Decisor:''},{'Não contatar':' Sim '},{'Evidência de clientes de médio porte':'Sem evidência disponível'},
    {'LinkedIn profissional':'','Telefone / WhatsApp profissional público':'(11) 3000-0000'}]) assert.equal(qualifiedPartner(row(fields)),false)
  assert.ok(blocked(row({'Não contatar':'X'})))
  assert.equal(direct(row({'LinkedIn profissional':'https://linkedin.com.evil.example/in/teste'})),false)
  assert.equal(contacts(row({'E-mail profissional público':'a@example.org?bcc=x'})).email,'')
})
test('combines filters, normalizes accents and sorts by numeric score and discovery date',()=>{
  const a=row(), b=row({'ID parceiro':'b','Status parceria':'Parceria fechada','Data descoberta':'12/12/2026',Prioridade:'100'})
  assert.equal(filterPartners([a,b],{...defaults,query:'escritorio',uf:'MG',status:'Novo parceiro',qualification:'Qualificado',contact:'Disponível',specialty:'Obras'}).length,1)
  for(const sort of ['Prioridade','Data descoberta']) assert.equal(filterPartners([a,b],{...defaults,sort})[0]['ID parceiro'],'b')
  assert.deepEqual(partnerStats([a,b],'2026-12-11'),{registered:2,qualified:2,today:1,contacted:1,negotiating:0,closed:1})
})
const session={token:'test-only',email:'',expiresAt:Infinity}
test('writes only the status cell and verifies by ID after rereading',async t=>{
  let status='Novo parceiro',writes=0,reads=0
  t.mock.method(globalThis,'fetch',async(url:string,init:RequestInit)=>{
    if(url.includes('/values/')) {reads++;return Response.json({values:[headers,[],values({'Status parceria':status})]})}
    if(!init.method)return Response.json({sheets:[{properties:{title:'Contadores',sheetId:12}}]})
    const {requests}=JSON.parse(String(init.body));assert.equal(requests.length,1)
    const edit=requests[0].findReplace;assert.deepEqual(edit.range,{sheetId:12,startRowIndex:2,endRowIndex:3,startColumnIndex:25,endColumnIndex:26})
    assert.equal(edit.find,status);status=edit.replacement;writes++
    return Response.json({replies:[{findReplace:{occurrencesChanged:1}}]})
  })
  const result=await saveStatus(session,row(),'Em negociação')
  assert.equal(result[0]['Observações manuais'],item['Observações manuais'])
  assert.equal(reads,2);assert.equal(writes,1);assert.equal(result[0]['Status parceria'],'Em negociação')
  await assert.rejects(saveStatus(session,row(),'Respondeu'),/mudou/);assert.equal(writes,1)
})
test('blocks opt-outs and reports unconfirmed writes',async t=>{
  let excluded='Sim',writes=0
  t.mock.method(globalThis,'fetch',async(url:string,init:RequestInit)=>{
    if(url.includes('/values/'))return Response.json({values:[headers,values({'Não contatar':excluded})]})
    if(!init.method)return Response.json({sheets:[{properties:{title:'Contadores',sheetId:12}}]})
    writes++;return Response.json({replies:[{findReplace:{occurrencesChanged:1}}]})
  })
  await assert.rejects(saveStatus(session,row(),'Respondeu'),/bloqueado/);assert.equal(writes,0)
  excluded='Não';await assert.rejects(saveStatus(session,row(),'Respondeu'),/releitura/);assert.equal(writes,1)
})
