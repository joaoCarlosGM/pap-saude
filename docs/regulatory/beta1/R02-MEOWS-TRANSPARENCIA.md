# R02 — Especificação técnica e matriz de conformidade proposta do MEOWS transparente

**Rev. 01 — 26/12/2026 | Status:** planejado, não executado.  
**Base de evidência:** R01/R01.1, referência H47 `8e2ca3ff26297c07580d57432ed10d8a51e7d2d9`. Não representa versão ofertada aprovada.  
**Missão:** [MISSAO-R02-MEOWS-TRANSPARENCIA.md](../../codex/MISSAO-R02-MEOWS-TRANSPARENCIA.md).  
**Decisão atual:** NO-GO assistencial. A presente especificação não muda política, release ou classificação regulatória.

## 1. Motivação e hipótese regulatória

A Anvisa divulgou em 24/12/2026 a segunda versão do P&R sobre SaMD. Questão 5.1, páginas impressas 47–48 / PDF 54–55, descreve condições cumulativas para a calculadora transparente que reproduz metodologia científica verificável ao profissional. Essa orientação tem natureza interpretativa, não substitui RDC 657/2022, RDC 751/2022, indicação de uso, finalidade real e avaliação do impacto clínico da função. A questão 5.1 fundamenta a conclusão técnica de não SaMD para calculadora que cumpra cumulativamente os cinco critérios e não tenha outras funções enquadráveis; a aderência real, finalidade e escopo da PAP devem ser comprovados. Não é certificado oficial. Recomendação clínica integrada ao prontuário pode continuar sendo SaMD (questão 3.9). Não ocultar comportamento para obter dispensa.

A calculadora externa observada em 26/12/2026 (https://www.calculadorasdeenfermagem.com.br/meows.html) mostra faixas/pontos na entrada, classificação, memória e referência; é benchmark funcional, não validação ou prova de regularização. A matriz e os parâmetros não coincidem necessariamente com os da PAP. Não copiar aparência, código, conteúdo ou escore dessa ferramenta.

## 2. Estado observado e limites

| Função H47 | Estado técnico observado | Implicação |
|---|---|---|
| Motor assistencial | Política `PAP_MEOWS_V1_REAVALIACAO`, `1.0-draft`, `DRAFT_UNVALIDATED`; pontos parciais; total/alerta nulos em INCOMPLETE/POLICY_UNRESOLVED | Não usar como resultado de risco nem habilitar em R02 |
| Resultado atual | Avisos de pendência, sem composição verificável, faixas e fonte original no contexto | Lacuna de transparência |
| Vitrine | Cálculo/classificação sintéticos, matriz divergente | Laboratório isolado, não evidência de desempenho assistencial |
| Fonte clínica | Versão original e P1–P5 pendentes de confirmação | RT-03/04/05 não comprovados |
| Publicidade | Alegações de classificação/intervenção não coerentes com a função clínica auditada | Revisar finalidade e oferta real; não mascarar comportamento |

Referências de código a revalidar: `src/server/meows/{meows-engine,meows-policy.v1-draft,meows-scoring,meows-engine.types,meows.service}.ts`; `src/components/registro/steps/{VitalSignsStep,ResultStep}.tsx`; `src/components/clinical/ClinicalEncounterList.tsx`; `src/server/clinical-registration/`; `src/server/http/clinical-api.ts`; `src/lib/clinical-api/`; `src/features/vitrine-premium/lib/demo/meows.ts`; `prisma/schema.prisma`; `src/app/(public)/page.tsx`. Paths são candidatos a auditoria; conferir baseline e consumidores.

## 3. Requisitos de transparência e critérios de comprovação

| ID | Requisito de produto (paráfrase do P&R) | Evidência de aceite | Estado inicial |
|---|---|---|---|
| RT-01 | Expor sequência do cálculo: entrada, unidade, critério/faixa, transformação, composição e resultado quando válido/autorizado | Rastrear cada etapa a política versionada; E2E mostra a metodologia antes da decisão | NÃO DEMONSTRADO |
| RT-02 | Discriminar valores intermediários/contribuições de cada parâmetro, inclusive pendências | Memória por parâmetro consistente com cálculo servidor e testes de borda; total verificável em laboratório | NÃO DEMONSTRADO |
| RT-03 | Identificar norma/protocolo/literatura realmente adotado, edição, autoria e localização das regras | Fonte original conferida, cada regra associada ao documento/página/tabela; exibição em contexto | PENDENTE DE FONTE |
| RT-04 | Permitir consulta direta da referência original pelo profissional | Link/DOI/arquivo licenciado, íntegro, verificável e utilizável; nenhum dado clínico em URL/serviço externo; teste da UX e registro de indisponibilidade | NÃO DEMONSTRADO |
| RT-05 | Basear a metodologia em protocolo científico reconhecido, validado e consolidado, adequadamente aplicável à população e ambiente | Dossiê bibliográfico, comparação regra a regra, decisão e aprovação clínica rastreáveis; verificação técnica independente | PENDENTE CLÍNICO |

Todos os critérios são cumulativos na hipótese descrita pelo guia. Não marcar RT-03/04 como PASS com link genérico nem RT-05 como PASS por testes de software, mera citação ou uso disseminado de um site.

## 4. Experiência de uso proposta (original PAP)

| Área | Requisito visual e de comportamento |
|---|---|
| Entrada | Valores aferidos, unidades e precisão; indicar critério/faixas de uma versão identificada quando autorizado, sem sugerir aferição artificial. Ausente/ inválido/ não aplicável/ pendente são distintos. |
| Memória de avaliação | Linhas por parâmetro com valor efetivo, unidade, regra/faixa aplicada, contribuição quando autorizada, situação, referência. Apresentar cálculo composto de maneira verificável antes da decisão. |
| Resultado | Identidade da avaliação, versão, integridade dos dados, total exclusivamente numérico apenas se válido e autorizado; em draft assistencial, manter não calculado, sem alerta/classificação. No laboratório, resultados sintéticos sempre marcados como demonstração, inclusive histórico/exportação. |
| Metodologia | Documento, edição, instituição/autoria, páginas/tabelas, acesso ao original e observações de escopo/limites. Não substituir fonte clínica por nome comercial ou dev docs internos. |
| Histórico | Metodologia da versão efetivamente usada, sem recálculo automático nem alteração de avaliação anterior. Ausência de trilha legada explicitada. |
| Acessibilidade | Estilo PAP, responsividade desktop/mobile, teclado, rótulos, contraste, estados não transmitidos por cor somente. |

### Fluxo lógico proposto

```mermaid
flowchart TD
    A[Entrada de medidas pelo profissional] --> B[Validação server-side e autorização]
    B --> C[Política identificada e versionada]
    C --> D[Trilha das regras por parâmetro]
    D --> E{Dados válidos + política aprovada + autorização clínica?}
    E -- Não --> F[Estado explícito; sem total ou alerta acionável]
    E -- Sim --> G[Resultado verificável conforme política e escopo autorizados]
    D --> H[Metodologia e fontes originais]
    F --> I[Histórico auditável com versão]
    G --> I
    H --> J[Profissional confere a metodologia]
```

O ramo G é arquitetura futura condicionada; R02 **não autoriza ativá-lo no ambiente assistencial**. Laboratório sintético executa em ambiente separado e não habilita esse ramo em atendimentos reais.

## 5. Contrato lógico da explicação (proposta, não schema implementado)

Objeto gerado/verificado no servidor e vinculado a avaliação imutável: identificação e versão de protocolo, estado da aprovação, origem do contexto (sintético/operacional), status de avaliação, conjunto de entradas com unidade/precisão, itens de trilha com ID de regra, limites inclusivos/exclusivos, operação aplicada, contribuição anulável, estado e identificador de fonte, composição e resultado anulável, ausências/erros/pendências, referências originais versionadas. Backend é autoridade; cliente não escreve pontuação/validação clínica. Não enviar dados a sites externos ou permitir cruzamento de contextos.

Referenciar de modo estável a política de cada avaliação, preservar historicamente a interpretação existente, reavaliar por operação explícita auditada, sem recalcular históricos silenciosamente. Implementar alteração aditiva apenas se o contrato existente não bastar. Validar acesso, idempotência, transação, auditoria, retenção e escopo por município/unidade/paciente.

## 6. Matriz de riscos e decisões clínicas

| Risco | Mitigação/decisão exigida | Gate |
|---|---|---|
| Aplicar matriz de outro site/versão ou população inadequada | Rastreabilidade regra a regra e aprovação de fonte/equipe clínica | BLOQUEADO |
| Confundir rascunho com classificação clínica | Fail closed server-side, rótulos sintéticos persistentes, sem total/alerta operacional | Obrigatório |
| Zero por ausência, arredondamento oculto, limites inconsistentes | Estados explícitos, testes de fronteira, precisão e ausência, revisão clínica de limites | Obrigatório |
| Resultado sem referência acessível | Fonte versionada por regra, link original sem dados e verificação da disponibilidade | Obrigatório |
| Demo acessa dados reais ou API contorna bloqueio | Isolamento, ACL/MFA, testes negativos de endpoints e contextos | Obrigatório |
| Alterar avaliação histórica retrospectivamente | Proveniência de versão, imutabilidade e reavaliação explícita | Obrigatório |
| Alegar regularização/dispensa antes de manifestação | Revisar finalidade, evidências e escopo; consulta se pertinente, decisão regulatória humana | BLOQUEADO |

P1_ALERT_THRESHOLD, P2_FINAL_NUMERIC_MATRIX, P3_OXYGEN_RULE, P4_CONSCIOUSNESS_RULE, P5_SPO2_ROLE permanecem pendentes conforme [estado operacional histórico](../../release/2026-10-26/p0-remediation/09-meows-operational-state.md). Cada item requer decisão qualificada documentada e casos esperados independentes. Não promover decisão por inferência ou aprovação do código. A base científica deve ser compatível com gestantes/puérperas e o ambiente ofertado conforme aprovação; não assumir população/indicação.

## 7. Plano de verificação e gates

| Gate | Evidência mínima | Status inicial |
|---|---|---|
| G-R02-T (engenharia) | Unitários, contratos, E2E sintéticos, UX, build, lint/typecheck, rastreabilidade dos RTs e ausência de regressão | NOT RUN |
| G-R02-C (clínica) | Fonte qualificada, matriz independente, resolução P1–P5, avaliação de segurança/desempenho e aprovação por profissional competente | BLOCKED |
| G-R02-R (enquadramento) | Finalidade/escopo reais, avaliação de RDCs/guia, documentação de oferta, eventual manifestação da Anvisa e obrigações aplicáveis | PENDENTE |
| G-R02-I (implantação) | Gates anteriores aplicáveis, release e segurança homologados, autorização institucional e regulatória aplicável | NO-GO |

Nenhum PASS de software autoriza implantação, eficácia clínica ou enquadramento. Após execução, substituir somente status que tiver evidência, registrando data, commit, comportamento, comandos/logs saneados, limitações e responsável. Solicitar revisão técnica do CTO, descrição/validação da política pela equipe clínica e análise institucional/regulatória. Não habilitar funções clínicas ou publicar release por esta tarefa.

## 8. Evolução documental

Preservar histórico das R01/R01.1 e do P0/H47. Atualizar arquitetura, persistência, API, interface e release de acordo com a implementação observada; produzir matriz de evidências, relatório GO/NO-GO e changelog R02. Elaborar proposta privada de revisão do memorial PAP-ENQ-001 (Rev.03), da ficha oficial e do texto de consulta após testes, com capturas fictícias claramente identificadas; sem dados institucionais/pacientes ou evidências não saneadas no GitHub. Nenhum envio à Anvisa.

Fontes oficiais: [notícia da Anvisa de 24/12/2026](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-publica-nova-versao-de-perguntas-e-respostas-sobre-software-como-dispositivo-medico), [P&R SaMD v02](https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/produtos-para-a-saude/manuais/p-r-software.pdf), RDC 657/2022 e RDC 751/2022 (Regra 11). Arquivos originais estão nos insumos privados R01.1. Esta especificação é requisito proposto e não confirmação de atendimento dos critérios.

## 9. Revisão 01 — Escopo e evidências 5C

Rastreabilidade 5C-01 = RT-01 (etapas); 5C-02 = RT-02 (contribuições); 5C-03 = RT-03 (fonte identificada); 5C-04 = RT-04 (acesso original); 5C-05 = RT-05 (metodologia validada/reconhecida/consolidada). Todos cumulativos. A decisão de escopo é calculadora numérica transparente, sem interpretação, classificação, alertas, prioridade ou conduta automatizados na oferta Beta 1, inclusive vitrine e API; não apenas esconder saídas. Preservar dados/histórico e validar segurança de retirar gatilhos com equipe responsável. Não autoriza assistência.

Ver seção 7 da missão para fontes candidatas, redesign da tela real, testes independentes, análise científica de aplicabilidade à UBS e relatório obrigatório `R02-MEOWS-RELATORIO-5C.md` + TeX/PDF. Antes/depois, desktop/mobile, matriz de testes por cada 5C, logs e SHA. Estados PASS/FAIL/BLOCKED/NOT RUN baseados em execução real; fonte e validação clínica pendentes não podem ser aprovadas pelo Codex. Nenhuma conclusão pré-determinada.
