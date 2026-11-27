# AprovAI Intelligence

CRM comercial interno, mobile first, em português. React, TypeScript, Vite, Tailwind CSS e componentes locais no padrão shadcn/ui (Radix, CVA, Lucide). Sem servidor próprio, sem banco adicional. A automação ChatGPT existente alimenta a planilha privada; o frontend consulta e grava dados pela API do Google Sheets, com OAuth do próprio usuário.

## Funcionalidades

- Painel de indicadores, metas do dia no fuso America/Sao_Paulo, distribuição, prioridades.
- Prospecção com cards no celular e tabela no desktop; busca por empresa/decisor; filtros por segmento, estado e qualificação; ordenação por scores.
- Detalhes em painel lateral: informações comerciais, decisores, abordagem copiável, fontes e histórico.
- Marcar contato realizado (com confirmação), editar etapa, responsável, observações, próximo passo e data; histórico de interação.
- Kanban de etapas; edição da etapa no painel de detalhes (sem drag-and-drop).
- Lista de contatados/etapas avançadas e histórico de execuções; tema claro/escuro.
- Atualização a cada 60 segundos enquanto conectado e ao voltar à aba; botão de atualização manual.
- Demo com dados fictícios em memória, sem tocar na planilha.

## 1. Rodar localmente

Requisitos: Node.js 22.12+, npm, conta Google com acesso à planilha.

```bash
npm install
npm run dev
```

Abra http://localhost:5173. Clique em **Experimentar demonstração** para navegar sem autenticação. A demo não é a base real, e suas alterações não são persistidas após recarregar a página.

## 2. Configurar Google OAuth (uma vez)

1. Abra https://console.cloud.google.com/ e crie ou selecione um projeto Google Cloud.
2. Em APIs e serviços, habilite **Google Sheets API**.
3. Em Google Auth Platform, configure Branding, Audience e Data Access (ou a tela equivalente de consentimento OAuth). Se escolher External em modo Testing, adicione os dois e-mails Google à lista de test users. Para conta Workspace, use Internal se disponível e adequado. Siga as exigências do Google para publicação; o escopo do Sheets pode exigir revisão ao sair de Testing.
4. Crie um OAuth Client ID do tipo **Web application**. Em **Authorized JavaScript origins**, adicione `http://localhost:5173` e a origem HTTPS exata da implantação (por exemplo `https://seu-crm.example.com`). Não inclua caminho, barra final ou wildcard. O fluxo de token no navegador não precisa de redirect URI.
5. Copie `.env.example` para `.env.local` e substitua `VITE_GOOGLE_CLIENT_ID` pelo ID do cliente público (termina em `.apps.googleusercontent.com`). O ID da planilha já aponta para a base existente. Não inclua client secret, chave de service account ou token em nenhuma variável VITE.
6. Reinicie `npm run dev`. Clique em Conectar conta Google e autorize a leitura/escrita do Sheets. Compartilhe a planilha diretamente com seu sócio como editor, se ainda não tiver acesso. Mantenha o compartilhamento geral restrito. Não publique a planilha na web.

Escopos: `https://www.googleapis.com/auth/spreadsheets` (leitura/escrita nas planilhas acessíveis à conta, não apenas neste arquivo) e `openid email` (identificar o responsável quando disponível). O aplicativo solicita acesso pelo Google Identity Services. O token fica somente em memória; reconecte após expirar ou recarregar a página. O client ID não é um segredo. O Google controla quem pode ler/escrever a planilha; não há sistema próprio de contas ou permissões por lead. Se você exigir escopo limitado ao arquivo, papéis personalizados ou sessões de longa duração, será necessário rever a arquitetura.

## 3. Publicar via GitHub

Crie um repositório (preferencialmente privado) e envie o conteúdo desta pasta, sem `node_modules` nem `.env.local`.

```bash
git init
git add .
git commit -m "Initial AprovAI Intelligence CRM"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/aprovai-intelligence.git
git push -u origin main
```

### Vercel

Importe o repositório, use preset Vite, build `npm run build`, output `dist`. Adicione `VITE_GOOGLE_CLIENT_ID` e `VITE_SPREADSHEET_ID` em Environment Variables antes do build. O arquivo `vercel.json` já inclui as configurações básicas. Registre a origem HTTPS real no OAuth e redeploy após alterações nas variáveis. Verifique se seu plano permite uso comercial; não assuma que o plano Hobby cobre um CRM empresarial.

### Cloudflare Pages (alternativa)

Importe o repositório, build `npm run build`, saída `dist`, variáveis iguais e versão Node compatível. Registre a origem HTTPS. Confirme as condições e limites do plano gratuito para seu uso. O projeto é estático, sem funções serverless. Não requer API paga de IA.

## 4. Integração com a automação real

Planilha padrão: https://docs.google.com/spreadsheets/d/1nNwmqYvSro31EIWFin6c76HET7ogitH-vwdGnITxP7Q/edit

A automação existente é independente do frontend e continua funcionando com a página fechada. Programação configurada: segunda a sexta-feira, 01h, 02h, 03h, 04h, 05h (lotes de 5 restaurantes + 5 construtoras), 06h (complementação), 07h (auditoria e relatório), no fuso de Brasília. A meta é 25+25 qualificados por dia, não garantia. Primeira madrugada prevista: 30/11/2026. O frontend não dispara nem administra a automação; apresenta o que ela gravou. O painel de execuções depende de registros reais na aba Execuções.

O frontend lê as nove abas atuais e relaciona dados por `ID empresa`. Não renomeie as abas ou os cabeçalhos.

| Aba | Uso |
|---|---|
| Empresas | Fila, análise, scores e contatos |
| Decisores | Pessoas e autoridade potencial |
| Fontes | Referências verificáveis |
| Pipeline | Fonte de verdade da etapa, responsável, notas e próxima ação |
| Interações | Histórico de contatos |
| Execuções | Relatórios de pesquisa |
| Configurações | Critérios exibidos |
| Dashboard | Leitura de indicadores originais; métricas da interface derivadas da base |
| Descartados | Leitura de registros de exclusão; automação utiliza na deduplicação |

Ao marcar contatado, o aplicativo atualiza a etapa em Pipeline e registra uma linha em Interações na mesma requisição batchUpdate. Não remove nenhuma empresa, não dispara mensagens e não altera o cadastro pesquisado. As alterações são relidas após salvar. O segundo usuário verá o novo estado após sincronização; o token OAuth precisa continuar válido. A leitura anterior à escrita detecta alterações conflitantes nos campos do lead, mas Sheets não oferece uma transação condicional completa: evite edições simultâneas da mesma oportunidade ou reorganizar linhas enquanto outra pessoa salva. Uma falha de rede após envio pode deixar gravação efetivada; atualize antes de repetir.

## 5. Testes e validação

```bash
npm test
npm run build
```

Antes de produção, valide usando a demo; depois, com as duas contas reais, abra a mesma empresa, registre uma interação teste autorizada e confirme no Google Sheets e na segunda sessão. Teste reconexão após expiração, conflito de atualização e responsividade. Não use leads reais para teste de envio de mensagens. A interface não envia mensagens automaticamente.

Os dados de pesquisa são estimativas, não comprovação de intenção de compra ou poder legal de assinatura. O selo de qualificação é derivado de fit >= 60, ausência de status pendente, decisor e canal de contato preenchidos; não substitui verificação humana. Dados pessoais profissionais e anotações de prospecção devem ser mantidos restritos e usados com respeito à LGPD, oposição e exclusão. Não há armazenamento de dados comerciais no localStorage (somente preferência de tema).

## Referências oficiais

- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/sheets/api/reference/rest/v4/spreadsheets/batchUpdate
- https://ui.shadcn.com/docs/installation/vite
- https://vite.dev/guide/static-deploy.html
