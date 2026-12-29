# R03-06-RELATORIO-TESTES-E-REGRESSAO

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Verificar regressão, cobertura e recuperação. TypeScript e build Next (45 páginas) concluídos, lint com 7 avisos e zero erros. Recortes locais, com sobreposição, não somar. Node 142/142 incluindo 93 da Vitrine, protocolos 17, guardas 14. Admin HTTP 26, F04 auditoria 10, perfis adversariais 10, governança de papéis 6, MFA 8, operações 8, governança B 27, convites C 40, e-mail D 31, comercial E 8 e LMS 13 passaram. Navegador Beta 2 em 10/11, cursos indisponíveis em /vitrine/cursos e /vitrine/aprender/[id]. Manter teste e integrar LMS.

Contrato compartilhado em tests/helpers/workspace-contract.ts com 4 integrações aprovadas. Verificações incluem cartão PNG/PDF, SOAP, revogação, conflitos, anexos, reagendamento, colegas, reset e replay. tests/stability/restart.ts confirmou indisponibilidade ECONNREFUSED e hashes persistentes em duas instâncias após ajuste das portas para 25443/25444. A revisão individual de equivalência de todos os testes antigos segue incompleta.

|Recorte carregado|Linhas %|Branches %|
|---|---:|---:|
|Vitrine|82.37|86.41|
|Workspace|96.12|83.62|
|clinical-assessment|100|95.65|
|clinical-workspace|98|87.23|
|showcase-state|97.50|85.21|
|chart|84.15|69.23|
|MEOWS 16/16|96.70|82.89|

Cobertura global NOT RUN. chart abaixo de 90/85. Reprodução local limitada por checksum Prisma HTTP 403 e disco Docker VFS. PostgreSQL local aplicou 36 migrations SQL. CI confirmou upgrade, replay, restauração e reinício com sete sessões MFA. H47 FAIL conforme relatório 03. Os totais locais são transcrição dos ensaios durante a implementação, sem logs brutos recuperáveis aqui. Reexecutar antes do aceite.

**Aceite R03.6 — FAIL**

## Revisão 02 · 28/12/2026 · Ensaios direcionados · NO-GO

Linux amd64, PostgreSQL 16 descartável em loopback, Node 24. [Resultados filtrados](evidencias/tests/p01-p02-regressao.csv). As linhas são verificações individuais, não casos homologados. Cada arquivo alterado pode ser recuperado com git show --stat no SHA indicado. Saída 0 nos ensaios aprovados abaixo, exceto as primeiras tentativas identificadas em separado.

| Base | Procedimento | Esperado e observado |
|---|---|---|
|813ef48|tsx --test tests/stability/registration-access.test.ts e, em pap_beta1_test separado, tsx --test tests/commercial-beta/access.test.ts|1 + 4 PASS. Segunda conexão encontrou 55P03 enquanto o vínculo estava protegido. Após suspensão, recusa 403. Origem de teste configurada em 127.0.0.1 porta 3110 após erro inicial de ativação MFA.|
|cf0943a|tsx --test tests/p0-remediation/clinical-registration-client.test.ts e clinical-registration.integration.test.ts no mesmo diretório|49 + 21 PASS. Recusa de campo ausente, transações, autorização e reversão. Banco pap_p0_registration_test.|
|cf0943a|tsx --test tests/stability/clinical.test.ts e tsx tests/stability/restart.ts com before, offline, after|Quatro testes passaram antes de colisão com CPF sintético de outra UBS. Após isolar o CPF, o quinto passou com nova asserção 409 entre UBS. Dois bancos parados e religados, recusa offline e hashes preservados.|
|cf0943a|node --test tests/vitrine-premium/{meows,meows-integration,isolation}.test.mjs e node --import ./tests/protocols/load.mjs --test tests/protocols/catalog.test.mjs|A dependência pura de rótulos inicialmente falhou no controle de isolamento. Após fixar o hash e autorizar o módulo específico, 9 testes de isolamento passaram. Contratos do catálogo 14 PASS. Motor científico inalterado.|
|6fd3ff9|tsx --test --test-name-pattern="migration manifest" tests/admin-beta-deployment/deployment.test.ts|1 PASS. Manifesto e alterações exatas do Compose.|
|d8e9c2b|tsx scripts/local/seed-unified.ts e tsx tests/stability/lab-courses.ts em pap_r03_close com marcador descartável|Duas contas retomaram a aula após logout e MFA. Certificado restrito ao titular aprovado. Após reinício, SQL associou 2 matrículas, 4 aulas concluídas, 2 aprovações e 2 eventos de acesso pelo titular. Nova execução do seed preservou a revogação.|
|d8e9c2b|Seed histórico 99fc078 seguido por duas execuções do seed atual em outro banco descartável|13 usuários, uma concessão auditada e um vínculo vigente nas duas leituras. Após corrigir o nome do campo temporal para occurredAt, repetido em base limpa. TypeScript sem erros e lint dos arquivos alterados aprovado.|

Portas 25443 e 25444 para os contratos sintéticos, 25445 para acesso comercial e 16436 para LMS. Clusters parados ao terminar. Sem build Docker, sem CI novo. O CI 52284399047 informado pelo CTO cobre cd1f861. Não comprova estes commits. Permanecem pendentes cobertura, execução integral da matriz e revalidação visual.

### R32 · 28/12/2026 · PASS local

[Resultados](evidencias/tests/r32-561b911.txt) e [tela de escolha](evidencias/screenshots/r32-561b911.png). Linux, PostgreSQL sintético, duas UBS em municípios distintos e uma conta profissional com ambos os vínculos. Nenhum ambiente anterior foi reiniciado.

- d5b491e. `tsx --test --test-concurrency=1 tests/stability/clinical.test.ts tests/stability/registration-access.test.ts` aprovou 7 casos, incluindo recusa de unidade sem vínculo, bloqueio comercial, suspensão e contagem dos três eventos de seleção. Isolamento 9 PASS e catálogo 14 PASS. TypeScript e lint com saída 0.
- 561b911. `tsx tests/stability/unit-browser.ts` contra Next dev Webpack local em 127.0.0.1 porta 3118. O formulário original falhou ao submeter com origem nula. A seleção passou a usar ação autenticada após hidratação, mantendo as verificações de origem e MFA. Chromium 375 × 820, teclado e ponteiro. URL da carteirinha 200 → 404 vazio → 200, bytes idênticos. Comando obsoleto 409 e destino inalterado. Zero pageerrors, saída 0. Sessão verificada de fixture, sem comprovar login de navegador para R11. Aviso Webpack sobre createRequire em synthetic-pdf.ts permanece para avaliação. A revisão 561b911 altera somente o teste em relação a d5b491e.
- Este resultado não substitui a validação da futura imagem ou o aceite do CTO. Histórico preservado no Git em 508d8da.

## P01 · revisão incremental de 28/12/2026 · NO-GO

Referência c99a1c5 sobre f724539. Linux, PostgreSQL descartável em loopback 25443 e 25444, dados sintéticos. [Resultados sanitizados e comandos](evidencias/tests/p01-relacional.json). Os ensaios foram feitos durante a implementação. Não constituem uma execução integral da candidata.

| Requisito | Resultado observado frente ao esperado | Estado |
|---|---|---|
| P01 upgrade | 17 linhas anteriores preservaram IDs, vínculo, movimento, sangramento, edema e updatedAt. Versão 1 sem detalhamento inferido. DDL sintético reaplicado em ambos os bancos | PASS no recorte |
| P01 contrato | 52 casos de cliente e observações, 21 de integração institucional e 6 de laboratório aprovados. Incluem conflitos, concorrência, rollback e autorização | PASS no recorte |
| P01 SQL | Reexecução ampliada de um dos seis casos. Leitura independente nos dois bancos confirmou vínculo, campos originais, ausência de duplicação da consulta e recusa em outro escopo. Falha do verificador pré-commit reverteu a operação | PASS |
| R28 | Parada dos dois PostgreSQL, recusa offline e igualdade dos estados após reinício. Falta reinício da pilha completa com imagem candidata | NOT RUN integral |
| P01 integridade | 9 testes de isolamento, 14 de catálogo e 1 do manifesto. As 36 migrations anteriores continuam comparadas com Git. A 37ª tem hash próprio. Arquivos alterados têm verificações exatas de bytes | PASS |
| P08 | tsc --noEmit --incremental false, ESLint nos arquivos alterados e git diff --check retornaram 0. Cobertura e CI final pendentes | NOT RUN integral |

A primeira tentativa offline encontrou P1001 genérico. A correção consulta o transporte apenas em falha de conexão, sem repetir gravações. O manifesto primeiro tentou buscar a migration nova em commit anterior à criação dela. A verificação corrigida compara também a lista histórica completa. O driver pg emitiu aviso sobre consultas concorrentes no mesmo cliente. Investigar antes de atualizar para pg 9. A imagem PostgreSQL com o digest exato da suíte H47 não estava disponível localmente. Nenhuma substituição de digest, download ou build Docker. Preservados os estados da matriz histórica.

## P01 · 28/12/2026 · desenvolvimento local ef1dc7a

[Execuções e saídas selecionadas](evidencias/tests/p01-longitudinal.json). Alterações identificáveis por `git diff --name-only 921bbaf ef1dc7a`. Linux, Node local, PostgreSQL descartável nas portas 25443 e 25444, Next em 127.0.0.1:3118. Sessões sintéticas verificadas pelo mecanismo de teste MFA. Sem credenciais ou dados clínicos nos artefatos.

- P01 concorrência — A atualização concorrente de vínculo em outra conexão encontrou o bloqueio esperado. Com suspensão efetivada, a nova chamada recebeu 403 antes da escrita. O perfil do colega da mesma UBS permaneceu inalterado. O teste não cobre todas as modalidades de revogação.
- P01 histórico — Uma operação v1 sintética com edema originalmente em branco e padrão NONE foi montada em transação no esquema atualizado. A repetição preservou IDs, linha obstétrica, operação e auditoria. Um conteúdo diferente recebeu conflito. O ensaio é distinto do upgrade anterior das 17 linhas.
- R26 — A primeira execução não viu a confirmação no perfil profissional. Após proteger o formulário durante hidratação e aguardar a resposta, Playwright confirmou HTTP 200, recarga, valor salvo e IAM inalterado nos dois perfis. Zero pageerrors nos dois cenários finais.
- R28 — Com a pilha local iniciada, executar o teste em modo cycle. Aguardar PASS HTTP before, parar a aplicação e os dois servidores locais descartáveis, digitar offline na entrada do teste, aguardar PASS HTTP offline, reiniciar os três serviços com a mesma configuração e digitar after. A sessão permanece em memória no cliente. Os hashes de resposta de ambos os perfis foram iguais antes e depois. A primeira abordagem tentou repetir o cadastro MFA após restart e foi substituída pela continuidade da sessão. F1 na imagem imutável continua NOT RUN.
- Oito testes do laboratório, teste de esquema, teste v1, verificação de identidade, TypeScript e lint dos arquivos alterados passaram. Os testes de integridade mantêm hashes específicos e foram reexecutados nos arquivos afetados. O aviso do driver pg e o aviso de empacotamento em synthetic-pdf.ts permanecem para revisão.

### CI publicado · FAIL

[Run 52406233938](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52406233938/job/162106783979) em 921bbaf. A asserção anterior comparava toda a árvore Prisma com b622ba7. O diff continha somente o esquema e a migration 37. A correção local 30803b7 manteve a comparação de MEOWS com b622ba7, fixou a árvore Prisma inteira em 33a049d e verificou a lista exata de mudanças e arquivos não rastreados. Teste dirigido aprovado localmente. O CI remoto continua reprovado. Nenhum novo push nem reexecução manual.

## P01 · 29/12/2026 · continuidade e integridade

[Comandos, resultados e escopo por revisão](evidencias/tests/p01-integridade-upgrade.json). PR #8 publicada de 921bbaf para 6300205 por avanço direto. Sem merge. Validação dirigida em Linux local e bancos PostgreSQL descartáveis.

- **PASS** em 6300205. A referência 33a049d permite exatamente a criação da migration 37 e a alteração do esquema. O teste confronta o motor com b622ba7, e a árvore Prisma, o índice e os arquivos locais com a referência aprovada. Em índice temporário, trocou o conteúdo e excluiu individualmente cada uma das 36 migrations anteriores e o motor. A nova migration adulterada, o esquema alterado e uma adição extra também foram recusados. Uma evolução futura exige revisão explícita da referência e do manifesto.
- **FAIL** no [CI 52412323790](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52412323790/job/162127174964). A suíte anterior avançou. A etapa de upgrade parou em continuity36. O log detalhado estava restrito ao runner. O teste exigia 36 após deploy das 37 migrations. A incompatibilidade de contagem é comprovada. Outras causas ainda podem aparecer.
- **PASS** nos testes locais da correção d43d8d3. O controle de histórico verifica os prefixos legítimos de 35, 36 ou 37 migrations em cópias, exige 35 antes do upgrade e 37 ao final. Rejeita duplicação, omissão, inclusão extra e adulteração de cada checksum. O ensaio direto aplicou os arquivos reais em PostgreSQL local novo na porta 25449 e confirmou a mesma fixture de sete sessões com MFA, identidades, vínculos clínicos e notificação. Tentativas anteriores pararam diante de um banco já existente e de configuração MFA ausente. Nenhum banco anterior foi apagado. O ensaio SQL não criou histórico Prisma. Migrate deploy, drift, replay e restauração pela rotina remota seguem pendentes.
- **PASS** no recorte institucional e sintético. A suíte de 23 casos foi executada antes da revisão final da vinculação de escopo. Após essa mudança foram reexecutados o novo caso institucional e os três cenários sintéticos afetados. TypeScript e lint dirigidos passaram. Não extrapolar estes resultados para o CI da candidata.
