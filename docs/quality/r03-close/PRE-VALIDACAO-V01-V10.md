# R03-CLOSE · Compatibilidade V01–V10 · revisão 1

29/12/2026 UTC · Linux, Node 24.22.3, PostgreSQL descartável, Chromium · PR 8
Referência 6300205. A revisão local 34108b4 já continha ajustes de contagem e vínculos parciais de SQL. As mudanças abaixo complementam essa revisão. Último código local ff81fa1. Os resultados são dirigidos por mudança e não constituem CI integral dessa revisão.

[Extrato sanitizado dos testes](evidencias/tests/pre-validacao-v01-v10.txt). As seções identificam as execuções locais. Apenas linhas de resultados, contagens e hashes de dumps foram retidas. Omissão de logs privados de contas e servidores.

|Achado|Correção|Arquivo|Teste|Resultado|
|---|---|---|---|---|
|V01–04|81a2992. Manifesto aprovado com SHA independente, 37 migrations, baselines 35/36, ordem e checksums. O seed verifica as duas bases.|scripts/local/upgrade-history.mjs, validate-beta1-copy.mjs, tests/beta1/upgrade-continuity.ts, run-isolated.mjs, tests/premium-unified/seed-isolated.mjs|v14log, histórico Git e ordem|PASS 2/2. Prisma completo NOT RUN|
|V05|a392bff e 97d2aaa. Recusar ausência, troca e acréscimo de insumos no manifesto.|scripts/stability/oci-review.mjs e persistence-inputs.mjs|v60, mutações dos 60 insumos|PASS|
|V06–07|Mesmos commits. Exigir identidade v2, imagens por digest, hash de montagens autorizadas e esquema compatível.|scripts/h47/release-identity.mjs, scripts/stability/identity.mjs, deploy/h47/promote.mjs, scripts/stability/restore.sh|v56log e v60 com descritores de teste, v7restore com pg_dump e pg_restore reais|PASS nos controles e restauração. Promoção e rollback reais BLOCKED|
|V08|8029c01 e ff81fa1. Classificação por ocorrência, hash de arquivo e AST. 27 operações parametrizadas e uma importação de Pool. Sem concatenação vulnerável confirmada nessas 28 ocorrências.|scripts/security/workspace-sql-policy.mjs e guard-sql-injection.mjs|Alterar cada ocorrência, deslocar ou acrescentar acesso deve falhar|PASS 1/1 e guard obrigatório|
|V09|ff81fa1. Executar registro, contratos, revogação concorrente, histórico v1, isolamento, agenda, perfil, LMS e certificados.|scripts/stability/check-lab.sh, lab-database.mjs, tests/stability/unit-browser.ts|vclinic e checklms2|PASS 23/23 e 14/14, R32, R26 e jornadas sintéticas LMS|
|V10|ff81fa1. Exigir reinício HTTP e importação local Skopeo com preservação de digests antes da cifragem.|.github/workflows/stability-review.yml, scripts/stability/seal-review.sh e import-review.sh|vci, compatibility-ci, vclinic|PASS controles de workflow e ciclo HTTP. Importação OCI BLOCKED|

## Reprodução dirigida

Executar na raiz em ambiente descartável com portas livres. Saída zero nos controles abaixo. Os testes v60 atualizam a verificação de V05 e V06 após a expansão dos insumos. Não somar com os dois casos correspondentes de v56log.

~~~bash
node --test tests/stability/upgrade-history.test.mjs
node scripts/security/guard-sql-injection.mjs
node --test tests/stability/workspace-sql.test.mjs
node --test --test-name-pattern='V05|V06|H47 binds|H47 accepts|promotion |candidate cannot|staging has' tests/stability/{review-contract,identity}.test.mjs tests/h47/{promotion,release-identity}.test.mjs
node --test tests/stability/review-contract.test.mjs
bash scripts/stability/restore.sh
node scripts/security/guard-f04-ci-workflow.mjs
node --test tests/security/f04-ci-workflow.test.mjs tests/premium-unified/ci-policy.test.mjs
node --test tests/stability/compatibility-ci.test.mjs
tsc --noEmit --incremental false
bash scripts/stability/check-lab.sh clinical
~~~

ESLint passou nos scripts e testes alterados. O laboratório usa PG_BINDIR e CHROMIUM_PATH locais. A segunda instância Docker não coube no disco. Os testes nativos usaram bancos novos com SQL aplicado na ordem aprovada, sem reproduzir o ledger Prisma. No LMS, a primeira partida falhou ao resolver o alias de módulos. Após fixar TSX_TSCONFIG_PATH, retomamos os três clusters descartáveis já inicializados e executamos seed e navegador com saída zero. A execução limpa de `bash scripts/stability/check-lab.sh lms` permanece para o CI. A restauração v7restore usou PostgreSQL 16 isolado em Docker e comparou perfil, auditoria, políticas e gatilhos. Não autoriza reversão de esquema incompatível.

O ciclo HTTP interrompeu Next dev e os dois clusters e comparou os hashes das respostas após a volta. A comparação de 12 tabelas e 81 colunas centrais e os testes Prisma não provam paridade institucional integral. O servidor local registrou erros de escrita de stream durante navegação, avisos de fontes, de createRequire e do cliente pg. As asserções do navegador passaram. A causa dos erros de stream permanece sem confirmação.

## Decisão

**NO-GO** para promoção. Sem Skopeo e sem a candidata OCI correspondente neste ambiente. O CI da PR precisa executar upgrade Prisma, seed e restauração, laboratórios limpos, importação e conferência das três imagens. O transporte OCI entre diretórios não comprova inicialização em runtime. Permanecem pendentes a execução da candidata, a promoção e o rollback isolados por digest e a paridade institucional integral. Nenhum CI remoto disparado. Push aguardando autorização do CTO. Homologação humana pendente.
