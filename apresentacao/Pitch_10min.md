# NetRunner OT — apresentação de 10 minutos

Projeto individual de Elson José de Oliveira Junior (Kakashi0101), com assistência de IA na implementação e preparação dos materiais.

- [Apresentação editável de 8 slides](https://chatgpt.com/space/page_ca7540cdbdd48191b9b8e55c5e23ab21)
- [Plataforma online](https://netrunner-ot-mvp-elson.smart-vole-8567.chatgpt.site/)
- Data: 10 de dezembro de 2026.

## Roteiro

| Slide | Tema | Tempo |
|---|---|---|
| 1 | NetRunner OT e autoria individual | 0:00–0:30 |
| 2 | Problema e público: PMEs industriais, integradores e equipes TI/OT | 0:30–1:35 |
| 3 | Solução: enviar, analisar, validar e acompanhar | 1:35–2:45 |
| 4 | Receita recorrente, avulso e consultoria | 2:45–3:50 |
| 5 | Valuation e proposta de investimento | 3:50–5:20 |
| 6 | Viabilidade, custos e tributação | 5:20–6:10 |
| 7 | Demonstração dos dois diagnósticos e relatórios | 6:10–9:20 |
| 8 | Pilotos pagos e próximos passos | 9:20–10:00 |

## Proposta e solução

Configurações inseguras e mudanças sem rastreabilidade dificultam a revisão de redes industriais. O produto atende responsáveis por infraestrutura, automação e TI/OT em empresas com equipes reduzidas, além de integradores. O MVP recebe configurações Cisco autorizadas, aplica 24 regras, apresenta evidências para revisão humana e organiza relatórios e planos de ação. Complementa monitoramento e consultoria. Não altera dispositivos automaticamente.

## Receita e premissas financeiras

Valores propostos no plano de negócio: Básico R$ 990/mês (10 equipamentos, 2 horas de revisão), Profissional R$ 1.990/mês (25 equipamentos, 4 horas), avulso R$ 1.490 (10 equipamentos, 3 horas), consultoria R$ 250/hora com mínimo de 4 horas. Um ambiente por pacote e uma configuração por equipamento/ciclo. Implementação de remediações recebe orçamento separado.

Cenário Lean estabilizado e hipotético de 15 clientes Básico e 5 Profissional: receita mensal R$ 24.800; DAS R$ 4.089; pagamento R$ 744; custos variáveis R$ 5.750; fixos R$ 8.000; caixa operacional simplificado R$ 6.217. Simples Nacional, Anexo V e alíquota efetiva de 16,49% são premissas acadêmicas do plano com referência de 2026, sujeitas à validação contábil antes da operação. Não representam receita realizada, lucro líquido ou enquadramento confirmado.

Proposta acadêmica de negociação: investimento R$ 45.000 por 20%, valuation pré-investimento de R$ 180.000 e pós-investimento R$ 225.000. Justificativa indicativa: R$ 6.217 × 12 × 2,4 = R$ 179.049,60, arredondado para R$ 180 mil. O múltiplo é proposto para o exercício; não é referência de mercado ou avaliação independente. Destinação: R$ 21 mil de preparação e R$ 24 mil de capital de giro. A proposta depende de validação comercial; não existe promessa de retorno.

## Demonstração preparada

Abra a plataforma com a conta proprietária antes da apresentação; o acesso permanece privado. No próximo carregamento autenticado, dois casos são adicionados uma única vez ao espaço de trabalho, preservando registros existentes.

1. **Horizonte Alimentos (fictícia)** — SW-HORIZONTE-01, linha de envase. Telnet, HTTP, SSH v1, ausência de proteção de senhas de configuração, PortFast em uplink entre switches e BPDU Guard desabilitado na borda.
2. **Aurora Metalúrgica (fictícia)** — SW-AURORA-02, célula de usinagem. Mesmos problemas e comunidade SNMP com escrita RW, com evidência de segredo mascarada.

Os dois diagnósticos incluem revisão simulada e status Liberado para demonstração dos relatórios. O relatório identifica expressamente empresa fictícia, configuração sintética e revisão simulada. Não é laudo de ambiente real. As evidências são de configuração: não demonstram que houve loop, recepção de BPDU ou incidente.

### Sequência sugerida

- Em Diagnósticos, abra Horizonte e expanda a seta do achado Telnet.
- Mostre evidência, impacto, recomendação e revisão humana. A justificativa técnica é opcional.
- Expanda STP e BPDU: explique PortFast em uplink e ausência de BPDU Guard na borda.
- Abra Aurora e mostre SNMP RW com segredo mascarado.
- Em Relatórios, abra os dois casos liberados e demonstre exportação.
- Mostre o plano de ação e encerre com os indicadores a medir em pilotos: tempo de revisão, falsos positivos, retrabalho, disposição a pagar, renovação e custo por contrato.
- Evite salvar alterações durante a demonstração de um relatório liberado, pois a revisão pode exigir nova liberação.
- A exclusão dos exemplos não os recria automaticamente.

Configurações: [Horizonte](../web/examples/presentation/SW-HORIZONTE-01.cfg) e [Aurora](../web/examples/presentation/SW-AURORA-02.cfg). Geração dos casos: [presentation-demo.mjs](../web/lib/presentation-demo.mjs).

## Validação

46 testes automatizados passaram, incluindo cobertura dos dois casos e da inserção idempotente. TypeScript e build de produção concluídos. A publicação foi confirmada pelo serviço de hospedagem. Os casos são inseridos no próximo acesso autenticado; não houve validação manual dentro da sessão privada do proprietário.
