# MISSÃO R02 — MEOWS: transparência, rastreabilidade e verificação

**Projeto:** PAP Saúde Beta 1  
**Revisão da missão:** 01 — 26/12/2026  
**Natureza:** desenvolvimento/engenharia, testes isolados e documentação; não é validação clínica nem autorização sanitária.  
**Dependências:** R01 (PR #6), R01.1 (PR #7), memorial PAP-ENQ-001 Rev. 02 (privado).  
**Estado inicial:** PROPOSTA / NO-GO assistencial.  
**Especificação de referência:** [R02-MEOWS-TRANSPARENCIA.md](../regulatory/beta1/R02-MEOWS-TRANSPARENCIA.md).

## 1. Objetivo

Evoluir o MEOWS para que o profissional consiga reconstruir e verificar o cálculo com base na metodologia original, implementando requisitos derivados dos cinco elementos da questão 5.1 do P&R SaMD v02 da Anvisa. A hipótese de calculadora transparente deve ser comprovada tecnicamente e avaliada segundo finalidade médica efetiva; não é dispensa automática de regularização e não autoriza assistência.

A calculadora pública https://www.calculadorasdeenfermagem.com.br/meows.html é referência funcional de experiência — faixas/pontos apresentados na entrada, resultado, memória e referência acessível. Projetar interface própria da PAP, sem reproduzir código, marca, textos, aparência ou matriz clínica da ferramenta. **Ela não comprova enquadramento, autorização sanitária nem validade das regras da PAP.** Não utilizar código/serviço externo em execução nem transmitir dados de pacientes à calculadora.

## 2. Baseline e governança

- Trabalhar na branch da missão derivada de R01.1 (`f70c3a86da0910f4cf0fe59de87308ca6fb97346` no preparo), cuja base técnica H47 é `8e2ca3ff26297c07580d57432ed10d8a51e7d2d9`. Confirmar Git HEAD, status, árvore técnica e divergência em relação à oferta pretendida. R01/R01.1 continuam PRs documentais não aprovados. H47 permanece NO-GO. Não confundir com H46, `PROD`, `prod`, `develop` ou ambiente implantado.
- Ler `AGENTS.md`, `docs/engineering/ENGINEERING-STANDARD.md`, `docs/codex/MISSAO-H47-UNIFIED-RELEASE.md`, `docs/release/h47/GO-NO-GO.md`, `docs/release/2026-10-26/p0-remediation/09-meows-operational-state.md` e as tarefas R01/R01.1. Consultar documentação Next instalada antes de editar.
- Preservar arquitetura existente, escopo municipal/UBS, identidade global, MFA, RBAC server-side, ACL, isolamento, logs append-only, idempotência, transações, histórico, política de revisão clínica e contratos IAM. Não introduzir bypass, segredos ou tráfego externo. Não reescrever migrations históricas; alterações aditivas justificadas, se indispensáveis, somente após plano de impacto e testes descartáveis.
- Fazer alterações somente em branch de desenvolvimento isolada; nunca push/merge nas bases, deploy, publicação de imagem, promoção, alteração de VPS, staging não autorizado ou banco real. CI e testes somente ambientes descartáveis com dados sintéticos. Não disparar workflows de release. Não instalar dependências desnecessárias.
- Não acessar/anexar dados reais de pacientes. Não expor o pacote privado de insumos, memorial institucional ou evidências sensíveis no GitHub público. Somente software, requisitos e evidência saneada podem compor a revisão.
- **É PROIBIDO enviar qualquer arquivo, preencher formulário eletrônico, iniciar protocolo, peticionar, comunicar-se ou efetuar pagamento à Anvisa.** Nenhum envio/registro/reunião. Fontes públicas podem ser consultadas somente em leitura, quando necessário.

## 3. Sequência de execução e gates

### R02-A — Auditoria e desenho (antes de codificar)

1. Identificar arquivos/símbolos efetivos da entrada, motor, política, DTO/serialização, persistência, resultado, histórico, Vitrine, validações e controles de ativação. Ler os arquivos citados na especificação; não se limitar a paths históricos. Mapear todos os consumidores API/do banco, incluindo dashboard, exportação, listas e fluxos de revisão.
2. Distinguir MEOWS assistencial (rascunho não validado: pontos parciais, total e alerta nulos, estados INCOMPLETE/POLICY_UNRESOLVED) e Vitrine sintética (matriz distinta, soma e alertas simulados). Comparar diferenças de critérios, origem e precisão; preservar a distinção.
3. Ler o P&R v02, seção 1, questão 5.1 (PDF pp. 54–55, páginas impressas 47–48), e a questão 3.9 sobre módulo ligado ao prontuário. Verificar RDC 657/2022 (escopo/finalidade e art. 19) e RDC 751/2022, Regra 11. Referências oficiais abaixo e no pacote R01.1. Registrar fonte, edição e página; não inferir não SaMD.
4. Inventariar fontes científicas candidatas, revisões, população/ambiente, licenças de uso, cada regra e limites. Verificar original, publicação e reconhecimento/reprodutibilidade; não tratar página de calculadora, apresentação isolada, material comercial, IA ou outro código como autoridade clínica.
5. Elaborar plano de delta (arquivos, API, modelo, migração se necessária, efeitos sobre paridade) e riscos. Identificar o que pode ser implementado sem decisão clínica. Registrar a decisão de escopo numérico exclusivo da seção 7 e auditar sua adequação clínica.

**Gate A:** a implementação genérica de transparência pode avançar em laboratório mesmo sem referência clínica definitiva, mas não se pode finalizar política clínica, habilitar score total, alerta/classificação ou liberar uso assistencial.

### R02-B — Engenharia da transparência

Implementar todos os requisitos RT-01 a RT-05 e transversais da especificação. Reutilizar componentes/estilo PAP. Não imitar layout externo. A interface deve ser responsiva, acessível e compreensível, com valores, unidades, regras, pontuação/situação, operações matemáticas, versão e referência pertinentes à avaliação.

- Criar/estender contrato de explicação calculado do lado servidor com trilha por parâmetro: entrada efetivamente usada, unidade/precisão, status, intervalo/operador aplicados, identificador da regra, contribuição quando autorizada, referência identificável e versão imutável. Separar valores observados, transformação e total. Uma única fonte de verdade por versão/ambiente: não duplicar lógica em UI/servidor nem confiar no score enviado por cliente.
- No fluxo clínico bloqueado, preservar registro de sinais, estado rascunho, total/alerta nulos e seguranças atuais. Mostrar apenas limitações e informação verificável não acionável autorizada; nenhuma apresentação de score parcial provisório como orientação assistencial. Memória completa e pontuações de rascunho só em laboratório/fixture sintética inequivocamente rotulada enquanto política não aprovada.
- No fluxo de laboratório, implementar visualização de etapas, faixas e pontos intermediários, composição matemática, estados ausente/inválido/regra pendente, referência e acesso ao original. Ao final de uma avaliação sintética, mostrar total somente conforme política de demonstração já permitida e explicitamente etiquetada, separado de qualquer dado clínico; não criar nova regra clínica para produzir total. Não tratar política de demonstração como validada.
- Na consulta/histórico, mostrar a versão efetivamente utilizada, preservar registros antigos e vedar recálculo silencioso. Se houver ausência de dados históricos ou explicação não preservada, sinalizar indisponibilidade; não reconstruir com a política atual fingindo ser evidência histórica. Evitar exposição de segredos e de outros tenants.
- Metadados de fonte devem identificar documento, autores/instituição, edição/data, página/tabela, DOI ou URL oficial/original e vincular cada regra às evidências; exibir em contexto. Links seguros, sem transmitir nenhum dado do atendimento; sem copiar integralmente conteúdo protegido. Se não localizada fonte verificável, mostrar fonte não confirmada e bloquear caminho assistencial. Não linkar página comercial como prova clínica.
- Não implementar prescrição, diagnóstico, recomendação de exames/conduta, fila automática, notificações de urgência, monitoramento contínuo ou integração automática a dispositivos. Não remover sinais de risco ou esconder função existente para aparentar isenção. Classificação/alerta ficam expressamente excluídos da oferta alvo Beta 1; aplicar seção 7 para retirar as saídas dos caminhos ativos, sem alterar histórico.

### R02-C — Política clínica: trabalho condicionado

O documento histórico registra `DRAFT_UNVALIDATED`, `clinicallyValidated:false`, e decisões P1_ALERT_THRESHOLD, P2_FINAL_NUMERIC_MATRIX, P3_OXYGEN_RULE, P4_CONSCIOUSNESS_RULE, P5_SPO2_ROLE. Não editar suas regras ou promover a política atual por conta própria.

Preparar um dossiê de decisão **privado** por regra com referência original e localização, diferenças entre fontes, critérios de inclusão/exclusão, parâmetros/unidades, limites inclusivos/precisão, resultado/intervalos, tratamento de ausência e casos esperados; campos de aprovação por responsáveis clínicos. A médica e enfermeiros devem revisar/reconciliar a referência e a matriz; responsável qualificado deve aprovar e validar adequação de uso. A aquisição de referência e revisão documental não equivalem à validação clínica de desempenho nem a autorização sanitária.

Se não existir uma política aprovada e fornecida pelo operador, concluir R02-B em laboratório e declarar R02-C BLOQUEADO. Não inferir solução para P1–P5, preencher com números do site, substituir política sem revisão, copiar faixas entre demo/operação, definir diagnóstico/alerta próprio ou converter ausente em normal. Documentar explicitamente as discrepâncias. Se houver política formal aprovada, preparar implementação versionada separadamente, com casos esperados independentes e revisão humana; não habilitar runtime clínico nesta missão.

### R02-D — Verificação e homologação local

- Executar testes históricos do motor, política e estado operacional; conservar asserts de fail closed.
- Testes de unidade: correspondência de trilha e resultado, regras e versões, fronteiras da política existente/aprovada sem arredondamento oculto, unidades, precisão, zeros válidos, ausentes/invalidos, estados não resolvidos, entradas extremas e inconsistentes, fonte ausente/inválida, bloqueio de autorização. Não transformar fixture em regra clínica.
- API/integrados: origem servidor, nenhuma adulteração de pontuação pelo cliente, histórico imutável e reavaliação explícita; repetição idempotente, concorrência, tenant A/B/UBS, RBAC/MFA, falta de credencial, acesso direto a endpoint, URL/query/cookie/flag/variável e outras formas de contornar o bloqueio. Sem dados reais; provar que operação clínica continua sem total/alerta e que Vitrine não acessa dados reais.
- E2E em Chromium/Playwright ou suíte existente: jornada registro, preenchimento, etapas, memória, fonte acessível, histórico, inválido/incompleto/pendente, navegação/teclado, contraste e telas 1440/375; capturas saneadas, com identificação de commit/versão/perfil/dados fictícios. Verificar paridade Vitrine Local/Comercial nas mesmas fixtures sem publicar imagem. Não confundir mock de UI com teste real.
- Rodar typecheck/lint/build e regressões necessárias da árvore; verificar migrations/schema se houver. Registrar comando, versão do ambiente, SHA, resultado e logs. Cada PASS precisa de execução observada; NOT RUN/BLOCKED/FAIL para o restante. Não relaxar testes existentes para obter PASS. Sem autorização de deploy ou atendimento.
- Incluir instruções WSL para iniciar laboratório e executar bateria com comandos existentes do repositório (verificar efetivamente quais existem). Se ambiente não suportar banco/Playwright, completar trabalho possível e registrar bloqueio objetivo, sem declarar homologação.

### R02-E — Documentação e revisão

Atualizar documentos de arquitetura/contratos que representem comportamento realmente implementado, sem reescrever evidências históricas: motor, API, modelo/proveniência, interface, permissões, fronteira sintética, finalidade e documentação de release. Registrar nova revisão e referenciar evidências na especificação R02. Preparar:
- `docs/regulatory/beta1/R02-MEOWS-TRANSPARENCIA.md` (atualizar status após execução, sem confundir técnico com clínico);
- `docs/regulatory/beta1/R02-MEOWS-EVIDENCIAS.md` (matriz RT-01–RT-05 × código/teste/tela/commit, sem dados sensíveis);
- `docs/regulatory/beta1/R02-MEOWS-GO-NO-GO.md` (gates de engenharia, clínica, enquadramento e implantação independentes);
- registro de riscos, contrato de explicação, changelog e instruções de reprodução; usar estrutura existente quando adequado e referenciar os arquivos;
- atualização proposta do conteúdo público, coerente com as capacidades e sem prometer intervenção/precisão/diagnóstico não validado. Não inventar alegação de isenção. Não publicar ou implantar alterações comerciais; obter revisão da equipe.
- **Privado, fora do repo público:** gerar proposta PAP-ENQ-001 Rev. 03 em TeX/PDF aproveitando Rev. 02 original sem sobrescrever, com nova arquitetura, screenshots sintéticas, matriz de cinco critérios, critérios ainda pendentes, escopo da oferta provisório/evidenciado, delimitação de módulos e pergunta de enquadramento específica. Atualizar ficha oficial e texto de consulta em minuta se os insumos R01.1 estiverem disponíveis. Se não estiverem, entregar delta de revisão e pedir arquivos faltantes. Sem envio. Não incluir resultados privados no GitHub.

## 4. Critérios de aceite e aprovação

- [ ] Baseline e diff identificados; documentos de governança preservados.
- [ ] Interface original PAP e contrato de explicação implementados e testados, com trilha verificável ligada à versão utilizada.
- [ ] Matriz RT-01–RT-05 preenchida distinguindo implementado, demonstrado em laboratório, pendente clínico e bloqueado.
- [ ] Fonte original e matriz científica comprovadas, ou RT-03/04/05 explicitamente BLOQUEADOS.
- [ ] Estados incompletos/inválidos/pendentes não geram total, alerta ou falsa normalidade no contexto clínico; draft e demo inequivocamente segregados.
- [ ] ACL/MFA, tenant, API direta, histórico, persistência, idempotência e paridade sem regressões demonstradas.
- [ ] Testes registrados e documentação atualizada; nenhuma evidência fabricada.
- [ ] Memorial Rev.03 privado ou delta explícito; não declarar isenção, regularização ou aprovação clínica.
- [ ] Resultado entregue para revisão do CTO e responsáveis clínico/regulatório; implantação permanece NO-GO.

## 5. Entrega no Git e relatório final

O PR que contém esta missão é documental, aguardando revisão. Após autorização do operador para executar R02, trabalhar em branch filha isolada, sem alterar PR de R01/R01.1; após execução, apresentar diff e relatório e preparar PR de implementação para revisão humana somente se expressamente autorizado a fazer push. Não mergear, publicar imagem, alterar ambiente ou ativar funções clínicas. Se a sessão Codex oferecer botão de criação de PR, o operador controla a publicação do diff. Separar o que foi implementado do que depende de fontes/testes/aprovação.

Relatar SHA baseline e candidato, arquivos/riscos, matriz de requisitos, testes, imagens/evidências sintéticas, comandos para reprodução WSL, pendências clínicas/empresariais, efeitos sobre o memorial e GO/NO-GO por gate. Mesmo com GO técnico em laboratório, manter NO-GO assistencial e regulatório até decisão humana separada.

## 6. Referências oficiais a conferir

- [Anvisa — anúncio P&R SaMD v02, 24/12/2026](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-publica-nova-versao-de-perguntas-e-respostas-sobre-software-como-dispositivo-medico).
- [P&R SaMD v02](https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/produtos-para-a-saude/manuais/p-r-software.pdf), questão 5.1 (imp. 47–48 / PDF 54–55), questão 3.9 (módulo de recomendação), orientação não vinculante.
- RDC 657/2022 e RDC 751/2022, Regra 11, versões oficiais AnvisaLegis; fontes completas no pacote privado R01.1.
- Manual GQUIP 2025 v1.3 (fornecido no pacote privado).
- [Calculadora MEOWS de Enfermagem](https://www.calculadorasdeenfermagem.com.br/meows.html) — benchmarking de experiência, não fonte normativa, clínica ou autorização sanitária.

## 7. Ordem executiva R02 — revisão 01 (5C, escopo fechado)

Esta seção prevalece em caso de divergência com o planejamento anterior. Decisão do CTO em 26/12/2026: desenvolver uma calculadora transparente MEOWS, com resultado **numérico exclusivamente**, memória de cálculo e metodologia verificável. Demonstrar a aderência aos cinco critérios (5C, correspondentes a RT-01–RT-05) para fundamentar parecer de não enquadramento, sem presumir o resultado da auditoria. A hipótese não é autorização da Anvisa. Não sacrificar segurança clínica, omitir evidência, nem alterar finalidade apenas no texto.

### 7.1 — Primeiro localizar e registrar a tela real
- Revalidar `src/components/registro/steps/VitalSignsStep.tsx` (entrada de sinais) e `ResultStep.tsx` (resultado pós-save, atualmente status e protocolo sem memória), seus componentes pais, rota, API, DTO e histórico. `src/server/meows/meows-engine.ts` retorna total/alerta nulos em política draft; `src/features/vitrine-premium/lib/demo/meows.ts` calcula soma e classificação com matriz demonstrativa divergente. Registrar nomes, paths, linhas, SHA, fluxo de navegação e screenshots reais BEFORE (desktop 1440 e mobile 375) no laboratório. Não criar tela de demonstração desconectada como substituta do fluxo existente.
- Refazer as etapas reais em identidade visual PAP: sinais e unidades, botão calcular/ver memória (server-side, sem exigir salvar atendimento somente para conferir), resultado numérico neutro, tabela responsiva de cada parâmetro, valor, unidade, intervalo/critério, contribuição, operação e referência. Exibir soma explícita quando a metodologia selecionada efetivamente usar soma; nunca converter um protocolo de gatilhos em soma arbitrária. Referência com título, edição, autoria, página/tabela, DOI/link original, escopo e versão. Condição de cálculo bloqueado e motivo legível quando necessário. Separar registro de observações que não integram o cálculo. Desenhar BEFORE/AFTER e evidenciar integração com o fluxo original.
- A oferta alvo da Beta 1 não produz diagnóstico, risco categórico, recomendações, alertas de deterioração, priorização/triagem automática, tendências interpretadas ou notificações clínicas do MEOWS. Remover geração dessas saídas dos caminhos ativos da oferta (incluindo demo comercial, DTO/API, exports, dashboard, listas e publicidade); não apenas ocultar badges. Preservar registros legados imutáveis e acesso autorizado, identificando versão e contexto histórico; não apagar eventos nem ocultar informação clínica histórica. Manter observações brutas, validações de integridade e mecanismos clínicos externos da unidade; nenhuma etapa deve induzir falsa normalidade. Funcionalidades excluídas só poderão voltar em missão separada com análise regulatória/segurança. Testes verificam ausência real, inclusive APIs e flags.

### 7.2 — Pesquisa e seleção de metodologia referenciável
Investigar fontes originais e institucionais abaixo como **candidatas distintas**, sem misturar versões:
- Singh et al. (2012), validação CEMACH MEOWS, DOI 10.1111/j.1365-2044.2011.06896.x, https://pubmed.ncbi.nlm.nih.gov/22066604/ (ver texto integral e tabela original; sistema de gatilhos pode diferir de escore agregado).
- Carle et al. (2013), desenho/validação interna de escore obstétrico agregado, DOI 10.1111/anae.12180, https://pubmed.ncbi.nlm.nih.gov/23488833/ (população de cuidados críticos na derivação; verificar aplicabilidade a UBS e gestantes).
- HU-UFGD/EBSERH, PRT.UMUL.014 v01, 04/02/2026, https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-centro-oeste/hu-ufgd/acesso-a-informacao/pops-protocolos-e-processos/gad/Portaria_24_PRT.UMUL.014._Escore_de_deterioracao_clinica_em_obstetricia___MEOWS.pdf (protocolo institucional, conferir adaptação e referência original).
- HULW-UFPB/EBSERH, PRT.HULW-UFPB-UMUL.001, https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-nordeste/hulw-ufpb/acesso-a-informacao/gestao-documental/nova-gestao-documental-2024/gas-gerencia-de-atencao-a-saude/dcdt-divisao-de-gestao-do-cuidado-e-apoio-diagnostico-e-terapeutico/umul-unidade-saude-da-mulher/prt-protocolo/obst-obstetricia/prt-hulw-ufpb-umul-001-aplicacao-do-escore-de-alerta-obstetrico-precoce-modificado-meows.pdf/view.
Comparar população (gestantes, fase gestacional, puerpério se aplicável), UBS/ambulatório versus hospital, objetivo, variáveis, forma de escore, validação científica, reconhecimento/ensino, limitações, disponibilidade integral, direitos de uso e evidência regra a regra. Não assumir que um estudo de validação interna, uma tabela institucional ou uma calculadora pública valida a PAP ou seu cenário municipal. Selecionar e justificar candidata de escore numérico coerente com a finalidade real, preparar proposta de matriz versionada com referências e casos calculados independentemente; implementar e exercitar candidata exclusivamente sintética quando fontes completas e regras inequívocas permitirem. Se acesso à tabela/ambiguidade clínica impedir, marcar BLOCKED em vez de inventar ou usar matriz demo como verdadeira. A equipe clínica (médica e dois enfermeiros) deve revisar, inclusive se remover gatilhos/alertas torna a finalidade pretendida insegura. P1 fica fora do escopo de automatização e requer avaliação clínica da exclusão; P2–P5 ainda exigem resolução documental. Nenhuma aprovação clínica simulada. Não desbloquear clínica real.

### 7.3 — Relatório comprobatório de testes 5C (entregável obrigatório)
Gerar `docs/regulatory/beta1/R02-MEOWS-RELATORIO-5C.md` (fonte editável) e relatório TeX/PDF compilável com numeração, índice, tabelas e capturas sintéticas; preferir artefatos saneados fora do Git público se volumosos/privados. Relatório deve conter:
1. Identificação da versão, SHA baseline/candidato, data/ambiente, finalidade, inventário das telas e rastreabilidade de requisitos; seção BEFORE/AFTER com imagens reais obtidas durante execução, 1440/375, não mockups.
2. Método científico selecionado/candidatos descartados, justificativas de população/cenário, fonte original e tabela, mapa regra→documento/página/linha→implementação, evidência de 5C-05 distinta de aprovação clínica.
3. Matriz de execução 5C-01…05 → requisito → teste ID → entrada sintética → cálculo esperado independente, passo a passo, resultado observado → PASS/FAIL/BLOCKED/NOT RUN → arquivo/log/captura/commit. Para 5C-03, conferir referência por regra; 5C-04, testar acesso a documento original sem dados pessoais no link; 5C-05, incluir dossiê bibliográfico e campo PENDENTE DE REVISÃO CLÍNICA quando aplicável. Não marcar 5C-05 PASS apenas por testes.
4. Casos para cada faixa/regra, limites inclusivos/exclusivos e valores imediatamente abaixo/acima na precisão da fonte, caso zero válido, multiparâmetro, entradas ausentes, inválidas, decimais, estados inconsistentes, referência não acessível, manipulação de score, versão histórica, isolamento, regressão. Esperados derivados manualmente da fonte (não do próprio motor nem do concorrente); se fonte incompleta, bloquear testes dependentes. Registrar totais executados/pass/fail/blocked/not run, cobertura por regra e lacunas; não escolher apenas casos favoráveis. 
5. Evidências de que resultado não classifica, recomenda, alerta ou prioriza na oferta alvo (UI, servidor/API, exportações, Vitrine, flags e textos); testar preservação da integridade/histórico e requisitos de segurança.
6. Instruções exatas WSL para instalação e homologação local repetível, banco descartável, versões, comandos, logs e dados fictícios; relatório de falhas/limitações, parecer técnico preliminar fundamentado (inclusive se evidência indicar SaMD), gates independentes engenharia/clínica/regulatório/implantação e campos de revisão humana, não preenchidos automaticamente. Atualizar PAP-ENQ-001 Rev03 em minuta privada. Não chamar relatório de certificado Anvisa.
7. Entregar código e testes em PR filho draft/revisão se publicação explicitamente autorizada no Codex; nunca merge/publicar/deploy. Não enviar nada à Anvisa. Sem autorização de uso real.

**Definição de pronto:** tela real renovada e integrada no laboratório, fonte identificada com referência por regra ou bloqueio explícito, score numérico verificável quando permitido, nenhuma saída interpretativa automática, bateria executada e relatório 5C verificável com evidências, docs atualizados e PR pronto para revisão. Se fonte/ambiente/revisão impedir algo, entregar tudo executável e listar bloqueios, não inventar conclusão.
