# MISSÃO R02 — MEOWS: transparência, rastreabilidade e verificação

**Projeto:** PAP Saúde Beta 1  
**Revisão da missão:** 00 — 26/12/2026  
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
5. Elaborar plano de delta (arquivos, API, modelo, migração se necessária, efeitos sobre paridade) e riscos. Identificar o que pode ser implementado sem decisão clínica. Registrar decisão do CTO sobre escopo ofertado se conhecida, ou marcar PENDENTE.

**Gate A:** a implementação genérica de transparência pode avançar em laboratório mesmo sem referência clínica definitiva, mas não se pode finalizar política clínica, habilitar score total, alerta/classificação ou liberar uso assistencial.

### R02-B — Engenharia da transparência

Implementar todos os requisitos RT-01 a RT-05 e transversais da especificação. Reutilizar componentes/estilo PAP. Não imitar layout externo. A interface deve ser responsiva, acessível e compreensível, com valores, unidades, regras, pontuação/situação, operações matemáticas, versão e referência pertinentes à avaliação.

- Criar/estender contrato de explicação calculado do lado servidor com trilha por parâmetro: entrada efetivamente usada, unidade/precisão, status, intervalo/operador aplicados, identificador da regra, contribuição quando autorizada, referência identificável e versão imutável. Separar valores observados, transformação e total. Uma única fonte de verdade por versão/ambiente: não duplicar lógica em UI/servidor nem confiar no score enviado por cliente.
- No fluxo clínico bloqueado, preservar registro de sinais, estado rascunho, total/alerta nulos e seguranças atuais. Mostrar apenas limitações e informação verificável não acionável autorizada; nenhuma apresentação de score parcial provisório como orientação assistencial. Memória completa e pontuações de rascunho só em laboratório/fixture sintética inequivocamente rotulada enquanto política não aprovada.
- No fluxo de laboratório, implementar visualização de etapas, faixas e pontos intermediários, composição matemática, estados ausente/inválido/regra pendente, referência e acesso ao original. Ao final de uma avaliação sintética, mostrar total somente conforme política de demonstração já permitida e explicitamente etiquetada, separado de qualquer dado clínico; não criar nova regra clínica para produzir total. Não tratar política de demonstração como validada.
- Na consulta/histórico, mostrar a versão efetivamente utilizada, preservar registros antigos e vedar recálculo silencioso. Se houver ausência de dados históricos ou explicação não preservada, sinalizar indisponibilidade; não reconstruir com a política atual fingindo ser evidência histórica. Evitar exposição de segredos e de outros tenants.
- Metadados de fonte devem identificar documento, autores/instituição, edição/data, página/tabela, DOI ou URL oficial/original e vincular cada regra às evidências; exibir em contexto. Links seguros, sem transmitir nenhum dado do atendimento; sem copiar integralmente conteúdo protegido. Se não localizada fonte verificável, mostrar fonte não confirmada e bloquear caminho assistencial. Não linkar página comercial como prova clínica.
- Não implementar prescrição, diagnóstico, recomendação de exames/conduta, fila automática, notificações de urgência, monitoramento contínuo ou integração automática a dispositivos. Não remover sinais de risco ou esconder função existente para aparentar isenção. Se a finalidade incluir futura classificação/alerta, tratá-la como escopo separado a validar e enquadrar.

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
