# ADR-R02 — Base canônica da PAP Saúde Beta 1

**Data:** 26/12/2026. **Status:** decisão de produto do CTO incorporada à proposta técnica; aprovação do código e da release ainda pendentes. **Escopo:** R02 e pendências H47. Não é autorização de atendimento, deploy ou manifestação Anvisa.

## 1. Fronteiras de produto (obrigatórias)
| Superfície | Público/finalidade | Autoridade de dados |
|---|---|---|
| PAP Admin | Administração institucional, municípios, UBS, profissionais, convites, papéis, LMS e Comercial | Gestão administrativa conforme RBAC; não concede acesso automático a prontuário |
| PAP Clínica | Profissionais habilitados, atendimento, registro, pacientes/prontuário, agenda, protocolos, ferramentas, cursos e MEOWS | Leitura/escrita clínica autorizada, rastreada e isolada por instituição/unidade/paciente |
| Vitrine, acessada pelo workspace Comercial do PAP Admin | Apresentar a PAP Clínica oficial em reuniões comerciais, sem acessar UBS real | Mesma interface, código, contratos, serviços, algoritmos e fluxos da Clínica; exclusivamente banco/armazenamento sintético independente; login/MFA reais, escopo comercial isolado e reset controlado |
| PAP Gest | Plataforma futura para a gestante consultar os próprios dados, calendário, consultas, exames, documentos e carteirinha, exportar PDF | Somente leitura assistencial e exportação autorizada; nenhum cadastro/alteração clínica, confirmação de consulta/exame ou autoatesto. Profissional registra presença/realização após verificar. **Fora do escopo da Beta 1 e de R02.** |

PAP-ID/credencial/carteirinha (historicamente chamada PAP-Gest em documentos) é um serviço/artefato de identificação integrado à Clínica e à Vitrine, não a futura plataforma PAP Gest. Preservar emissão, validade, revogação, QR opaco, PNG/PDF e histórico; nomenclatura de código legado não implica produto separado. O acesso da futura PAP Gest será projetado em fase posterior, não criar rotas, APIs, app ou schema fictício agora.

## 2. Invariantes de arquitetura
- Uma aplicação Next.js / árvore versionada / release canônica, módulos por domínio e workspaces por perfil. Um componente e serviço autoritativo para cada fluxo de negócio disseminado na Clínica/Vitrine; wrappers, guards, configuração e adaptadores de infraestrutura são permitidos, não cópias da regra/UI.
- Vitrine **é produto oficial com dados sintéticos**, não mock, protótipo, modo simplificado ou algoritmo demonstrativo. Fixtures, seeds, armazenamento e destino das integrações são sintéticos; não substituir comportamento de negócio por simulações, cálculos rivais ou falta de persistência. A distinção do contexto de dados deve ser clara e nunca confundir pacientes fictícios com reais.
- Contratos de domínio e persistência canônicos; schema/migrations compatíveis com invariantes do domínio. Reconciliar Prisma operacional e schema sintético H47 de forma aditiva e segura ou justificar adaptadores equivalentes; não fundir bancos, credenciais, redes, escopos ou copiar dados reais. Separar IAM e identidades de paciente. Reset só no sintético, por escopo e geração, nunca no clínico. Integrações externas e envio de notificações no sintético devem ser isolados/inertes quanto a terceiros, preservando comportamento funcional verificável.
- A Clínica e a Vitrine compartilham política MEOWS versionada, validade, inputs/unidades, cálculo server-side, resultados, trilha, fontes e critérios de bloqueio. Não implementar um algoritmo de demonstração. Na ausência de decisão clínica/referência qualificada, ambos falham de modo seguro e equivalente; testes sintéticos podem exercitar a mesma política candidata em ambiente de QA isolado, nunca apresentar cálculo provisório como regra oficial validada na Vitrine comercial. Não simular aprovação clínica.
- Finalidade Beta 1: escore numérico transparente 5C quando permitido, sem classificação automatizada, alertas, recomendação ou priorização MEOWS; registros brutos e históricos preservados. Avaliar com clínicos se essa delimitação é aplicável/segura. Chat IA fica fora da Beta 1.
- Não liberar rotas clínicas reais para COMMERCIAL nem prontuário pela leitura de QR/CPF. Perfil, MFA, autorização institucional, paciente/UBS, escopo por sessão, CSRF/idempotência e auditoria permanecem aplicados no servidor. As diferenças de acesso/identidade e de dados não justificam divergência no produto mostrado.

## 3. Baseline comprovada (não confundir release com HEAD)
| Referência | SHA/estado |
|---|---|
| VPS Admin Beta + Vitrine | H46 27795b3e88d51b2858f5f9d91b2fe646489c3bcd; confirmado em inspeção somente leitura pelo operador, imagem `ghcr.io/joaocarlosgm/pap-saude-admin-beta@sha256:e98d07f2439023f343b420043d10c62ba93f9db8a8eaaa0842ff51d2facb1e6f`, label OCI revision H46; container healthy |
| VPS legado | imagem `ghcr.io/joaocarlosgm/pap-saude:40896212cb01e35fb6b204f6226b8d28ba1f6d1b`; preservar serviços vizinhos |
| H47 Git | 8e2ca3ff26297c07580d57432ed10d8a51e7d2d9, 34 commits à frente de H46 na auditoria; candidato não promovido |
| CI H46 | [47901199753](https://github.com/joaoCarlosGM/pap-saude/actions/runs/47901199753) publicou imagens |
| CI H47 | [48115035546](https://github.com/joaoCarlosGM/pap-saude/actions/runs/48115035546) passou build, auditoria, smoke/browser/scan; publicação, atestação e retenção SKIPPED |
| H47 histórico | [GO-NO-GO](../release/h47/GO-NO-GO.md), [parity baseline](../release/h47/parity-baseline.json): 8/12 pares visuais em diagnóstico histórico, 4 divergências; não imputar esse resultado a testes atuais sem repetir. Implementação posterior avança persistência; não comprova paridade integral WSL/VPS |

Refs `PROD` (default), `prod`, `develop`, H45/H46/H47 e PRs #6–#8 permanecem intactas; R02 parte da branch documental sobre H47, em filha isolada. Revalidar HEAD/diff antes da execução. Não fundir, mover default, deletar, arquivar ou alterar branch protection/workflows de produção sem revisão e autorização específica. Não mudar H46 VPS durante o desenvolvimento.

## 4. Critério de paridade e promoção
- Preservar aceites H01–H46, comparar rotas, componentes, fluxo, persistência e reload/reinício, histórico, anexos, emissão/cartões, agenda, LMS e permissões; fontes/documentos com direitos de uso. Incluir fluxo Admin/Comercial e Clínica/Vitrine; nenhum fallback de memória na release oficial.
- Para fixture idêntica, perfil equivalente, relógio, tema, moeda/localidade, navegador, viewport e ações iguais, comparar DOM/texto, pixels, contratos/respostas, efeitos persistidos, erros, versões/hash da política MEOWS e acessibilidade. Comparar WSL, staging e Vitrine publicada por alvo, e Clínica/Vitrine usando identidades/escopos de teste equivalentes; mascarar só valores dinâmicos justificados, reportar diferença sem aceitar silenciosamente. RBAC distinto não é defeito; qualquer diferença de funcionalidade clínica não autorizada bloqueia GO.
- Mesma árvore, artefatos OCI web/migrator/tools por digest, build único; CI candidato inicialmente valida sem publish. Gerar/validar manifesto com commit/tree, plataforma, digests, hashes migrations/fixtures/assets/config não secreta, logs, SBOM, proveniência e atestação. Publicação de candidato no registry somente autorização específica; não promover produção. Homologar o MESMO digest em WSL e staging descartável sem recompilar, aprovador humano vinculado ao manifesto. Não declarar igualdade WSL/VPS sem evidência real do host.
- Preparar plano de promoção somente leitura do alvo H46, flags, Compose, Nginx/rotas, backup restaurável, compatibilidade de schema, lock, host key pinada, rollback/smoke e vizinhos. Não conectar VPS, executar SSH, publicar imagens, reiniciar containers ou alterar banco/flags neste trabalho. A implantação/conferência do digest real será etapa futura explicitamente autorizada; autorização assistencial e enquadramento são independentes da promoção Comercial.
- Ver a [missão R02](../codex/MISSAO-R02-MEOWS-TRANSPARENCIA.md). Nenhum documento ou petição será enviado à Anvisa.
