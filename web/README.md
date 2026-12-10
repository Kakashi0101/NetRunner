# NetRunner OT — MVP web

Plataforma de diagnóstico estático de configurações Cisco IOS/IOS-XE para consultoria em redes industriais. Desenvolvimento individual de **Kakashi0101 — Elson José de Oliveira Junior**, com assistência de IA na implementação. O protótipo Flask do repositório original é preservado; este diretório contém a nova aplicação web hospedável.

## Fluxo operacional

1. Entrar com a conta ChatGPT. O workspace é isolado pelo identificador autenticado.
2. Cadastrar cliente, plano e um ambiente.
3. Enviar arquivo `.cfg` ou `.txt` UTF-8 de até 256 KB, autorizado e previamente conferido, ou usar o exemplo sintético.
4. Conferir inventário e 24 verificações determinísticas. Ausência de evidência é marcada como informação a confirmar.
5. Confirmar ou descartar cada achado com justificativa opcional e criticidade; registrar tempo.
6. Liberar o relatório. Alterações na revisão ou no tempo revogam a liberação.
7. Acompanhar ações e exportar relatório JSON ou imprimir/salvar PDF pelo navegador.

Os achados aparecem recolhidos. Clique no item ou na seta para abrir a validação.

O botão **Explorar demonstração** cria três clientes fictícios e análises identificadas como sintéticas. Remover demonstração preserva os registros do usuário.

## Requisitos implementados

| Requisito do plano | Implementação |
| --- | --- |
| Clientes e ambientes | Cadastro persistido, plano e e-mail de acesso; um ambiente por contrato |
| Importação Cisco | Validação de formato/tamanho, mascaramento de padrões de segredo e descarte do arquivo bruto |
| Inventário | Hostname, versão, interfaces, VLANs, SVIs e rotas estáticas |
| Diagnóstico | 24 regras com evidência, criticidade e recomendação |
| Revisão humana | Confirmar/descartar, justificativa opcional, ajuste de criticidade, responsável e data |
| Liberação controlada | Todos os achados revisados e tempo registrado |
| Portal do cliente | Somente relatórios liberados dos clientes autorizados ao e-mail autenticado; aceite/rejeição com justificativa |
| Histórico | Comparação entre arquivos do mesmo equipamento/ambiente em ciclos diferentes |
| Planos e franquias | Básico R$ 990/10 ativos/120 min; Profissional R$ 1.990/25 ativos/240 min; Avulso R$ 1.490/10 ativos/180 min |
| Tempo e excedentes | Registro por análise, aceite comercial explícito para ultrapassar horas; sem cobrança automática |
| Plano de ação | Aberta, Em andamento e Concluída |
| Auditoria | Últimos 500 eventos exportáveis, inclusive decisões do cliente |
| IA opcional | Endpoint de triagem sobre títulos/recomendações, com consentimento; depende de `OPENAI_API_KEY` |

As assinaturas usam ciclo de mês-calendário UTC e uma configuração por equipamento por ciclo. O avulso usa a franquia acumulada do contrato, sem renovação mensal automática. Nova contratação avulsa exige novo registro de contrato/cliente no piloto. Valores são hipóteses do plano acadêmico; tributação e fluxo financeiro seguem a documentação de negócio original. O MVP não emite notas fiscais, calcula tributos ou processa pagamentos.

## Stack e execução

React 19, TypeScript, Vinext/Vite, Worker Cloudflare e D1 (SQLite). O backend reside em `app/api/`; o analisador puro em `lib/analyzer.mjs`; regras de negócio em `lib/workspace.mjs`. Há dois níveis de acesso: workspace próprio de consultor/administrador e portal de cliente por autorização de e-mail. Não há administração compartilhada entre consultores nesta versão.

```bash
npm ci
npm run db:generate
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_gifted_wiccan.sql
npm run dev
```

Execute a migração somente uma vez por base local. O desenvolvimento usa a simulação de login do starter, restrita a localhost e ao servidor de desenvolvimento. O build publicado usa exclusivamente a identidade do serviço de hospedagem. Nunca publique o servidor `dev` diretamente na internet. A publicação aplica a migração D1 automaticamente.

```bash
node --test tests/*.test.mjs
npx tsc --noEmit
npm run build
```

## Segurança e limites do piloto

- Autenticação é fornecida pelo gateway da hospedagem; não confie em cabeçalhos enviados diretamente a um Worker exposto sem esse gateway.
- Mutação exige origem da própria aplicação e cabeçalho explícito. O servidor sempre verifica relações entre cliente, ambiente, análise e achado.
- Gravação D1 tem controle de versão para impedir sobrescritas silenciosas entre sessões.
- O arquivo bruto não é persistido. São armazenados inventário, evidências já processadas, decisões e hash SHA-256; ainda podem existir identificadores de rede nesses registros.
- Mascaramento é baseado em padrões e não é garantia de remoção de todo segredo. A conferência prévia do arquivo continua obrigatória.
- Até 100 clientes, 200 análises e 1,5 MB por workspace nesta versão. Exportações e limpeza são manuais.
- A análise é parcial, estática e baseada em sintaxe; não executa comandos nem se conecta à rede, e não certifica disponibilidade ou conformidade.
- Publicação inicial privada. O acesso de clientes reais exige compartilhar o site por mecanismo suportado e autorizar o e-mail em cada cadastro. A prévia do portal é somente leitura.
- IA não está habilitada na entrega inicial. Sem chave, as 24 regras e a revisão funcionam normalmente; nenhuma configuração é enviada a uma IA. A integração externa ainda requer validação com credencial de serviço autorizada.
- JSON e impressão são exportações do MVP; não há envio automático por e-mail, cobrança, backup agendado ou PDF gerado no servidor.

## Validação

44 testes automatizados cobrem as 24 regras, entradas inválidas, mascaramento, inventário, franquias, duplicação por ciclo, decisões, bloqueios de liberação, revogação e isolamento por identificadores nas funções de domínio. A autorização real de dois usuários distintos no portal requer ensaio com contas autorizadas após compartilhamento.

## Casos da apresentação de 10 minutos

Ao abrir o workspace, a aplicação prepara uma única vez dois casos inteiramente fictícios: **Horizonte Alimentos / SW-HORIZONTE-01** e **Aurora Metalúrgica / SW-AURORA-02**. Ambos incluem análise e relatório liberado com revisão explicitamente simulada. Há Telnet, HTTP, SSHv1, PortFast em uplink entre switches e BPDU Guard desabilitado em porta de borda. O segundo caso acrescenta comunidade SNMP com escrita. Nenhum loop, incidente real ou interrupção foi medido.

Os casos aparecem em Diagnósticos e Relatórios. O botão Remover demonstração os remove sem recriá-los automaticamente. Registros reais existentes são preservados. Configurações reproduzíveis em `examples/presentation/`.
