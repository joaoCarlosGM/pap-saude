# R03-CLOSE · Auditoria preventiva CI · revisão 1

29/12/2026 UTC · PR 8 · branch docs/r02-meows-transparencia-review · NO-GO

Último remoto conhecido 1bb9d19, [CI 52419594651](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52419594651) reprovado segundo o CTO. Sem consulta remota nesta retomada. Código local b269544, árvore 25af455366571341aee2af5c23e737f93b1edbeb. Validação incremental dos arquivos durante a edição. O commit de documentação é posterior. Nenhuma candidata construída nesta execução.

## 1 · Auditoria preventiva do workflow

A referência é .github/workflows/stability-review.yml. O [inventário](evidencias/tests/ci-imports-b269544.csv) agrupa 305 caminhos de entrada e importações estáticas resolvidas, incluindo auxiliares de laboratório. O inventário é conservador. Não comprova execução, não resolve todo carregamento dinâmico e não substitui os lockfiles, os 60 insumos de persistence-inputs.mjs nem o SBOM. Os [resultados locais](evidencias/tests/ci-local-b269544.txt) registram comandos, arquivos e casos.

|Etapa e arquivo|Achado e causa|Correção ou controle preservado|Verificação e resultado|Risco residual|
|---|---|---|---|---|
|Checkout e setup-node|Histórico completo necessário aos hashes|SHA da PR, fetch-depth 0, credenciais não persistidas, actions fixadas, contents read|Ancestralidade das referências locais e YAML PASS|Actions externas não consultadas|
|npm ci, Prisma generate, Next typegen, tsc, lint|V13, runner flutuante e ferramentas implícitas|Ubuntu 24.04, Node 24, preparação condicional PostgreSQL/Skopeo no runner e runner-check.sh|TS e lint dirigidos PASS, setup PENDING CI|Disponibilidade APT, binários Prisma e cache npm|
|F04, políticas CI e SQL|V11, fixture só instalava o helper de locks|row-lock-policy.test.mjs copia workspacePaths e o helper, byte a byte|Guard F04 e SQL da fixture PASS|Sem mudança nos controles ou permissões|
|Contratos stability e OCI|V12, risco de inventários desatualizados|Mantidos manifesto, hashes, baselines e regras de identidade|isolation 9/9, manifesto e contratos preventivos PASS|Revisão nova exige execução remota|
|Beta1 unit e metadata|Falha anterior interrompia testes posteriores|Fixture V11 e negativo de APIs Unsafe|3/3 PASS|Restante da sequência PENDING CI|
|H47, Vitrine, MEOWS, identidade|V14, integração H47 omitia 002|showcase-state.integration.test.ts exige também log antes e depois do restore|Ordem e SQL nativo PASS|PostgreSQL Docker e regressão completa PENDING CI|
|restore.sh, upgrade e LMS|V16, dump sem privilégios e drift só na origem|run-isolated.mjs reaplica separação e testa ACL e drift na cópia|Sequência estática PASS|Prisma e sete sessões PENDING CI|
|seed-isolated.mjs|Risco de divergência entre originais e restore|Ordem e checksums nos dois bancos mantidos|V01–04 reaproveitados|Replay de seed PENDING CI|
|Playwright, provision-audit.sh, check-lab.sh|V13/V17, descoberta do binário, shutdown do pai apenas, mesmo log após restart|Checagem executável, grupo próprio, porta livre, logs separados e código de saída|Processo com filho, dois ciclos, falha de saída e PostgreSQL PASS|Next dev com coproc e MFA PENDING CI|
|Auditoria npm e scan-images.mjs|Bases externas variam|Dois manifests e Trivy 0.76.0 por digest, HIGH/CRITICAL bloqueantes|NOT RUN nesta revisão|Base de vulnerabilidades e espaço do runner|
|build-images.sh --h46, Dockerfile e Dockerfile.tools|Builder, web, migrator e tools usam contextos distintos|Preservados base fixada, revisão e três imagens finais|Inspeção estática, PENDING CI|Sem compilação local|
|image-inventory.sh e export-layout.mjs|V15, último TAR e árvores extraídas retidos|Staging exclusivo por execução, descarte após exportação e SBOM, hard links finais mantidos|Fixture de limpeza PASS|Pico físico real pendente|
|commercial-browser e h47-parity.ts|V14/V19, faltava 002 e havia só 390/1440|002 antes de 003/004, larguras 375/390/768/1440 sem reduzir comparação|Contrato PASS|Seis rotas, duas identidades comerciais, pixels e texto PENDING CI|
|seal-review.sh, import-review.sh e oci-review.mjs|V15/V18, cópias acumuladas e comparação embutida|Um destino por vez, verificador compartilhado, cópia local --all --preserve-digests|Fixture e cifragem sintética PASS|Skopeo real e pacote completo BLOCKED localmente|
|upload-artifact|Exposição de artefatos privados|Somente CMS na PR 8 do repositório, ausência falha, retenção sete dias|Inspeção estática|Recuperação e decriptação externas não verificadas|

### Condições operacionais

Local Linux amd64, Node 24.22.3, npm 11.19.1, Prisma 7.10.1, PostgreSQL 16.16 por PG_BINDIR, Docker 29.9.2, Buildx 0.31.0, Bash 5.2.37, OpenSSL 3.5.7 e Chromium 156. pg_config, initdb, pg_ctl, Skopeo e Trivy ausentes do PATH local. Runner exige Linux amd64 sem root para initdb, Docker acessível, Buildx, setsid, tar, OpenSSL, Chromium Playwright e Skopeo. APT condicional apenas no workflow. O runner registra versões e disco. Não houve instalação local. BuildKit ativo e recursos do runner remoto ainda precisam de confirmação.

O teste SQL usou socket privado sem TCP. O usuário de execução não lê, apaga nem trunca revision_log. O proprietário registra a revisão pelo gatilho com ator e escopo. Foram verificadas 14 tabelas com RLS forçada, rejeição de salto de revisão e isolamento de escopo. O contrato estático compara schema → 002 → 003 → 004 nos cinco provisionadores. A promoção não provisiona bases. Mudança de schema continua bloqueada sem plano separado. O replay nativo não valida o upgrade Prisma.

A cadeia de upgrade mantém a origem histórica c7b1d755 com 35 migrations, valida nomes e checksums, 37 após deploy, replay, drift, backup, restauração e reinício com conferência dos endpoints. continuity-fixture.ts verifica snapshots, vínculos, credenciais, MFA e sete tokens sem atualizar lastSeen. Os estados intermediários de 36 permanecem históricos. Nenhum hash foi atualizado.

O coproc mantém tokens em memória, exige before/offline/after em até 180 s por fase e verifica as respostas. O teste dirigido usou um servidor Node e processo filho. O erro anterior de stream 4087982124 é compatível com desconexão, sem causa conclusiva. As evidências anteriores de R26/R32 e LMS não mostraram falha de página. Logs separados evitam sobrescrever a primeira inicialização. Nenhuma exceção de aplicação foi suprimida. A comparação comercial usa sessões de fixture, não prova login, logout, MFA ou paridade institucional integral.

## 2 · Compatibilidade dos avaliadores

- V11. A fixture importa a lista oficial. Aceita cópia íntegra e rejeita falta, byte adicional, leitura parametrizada fora da lista, escrita bruta e ambas as formas Unsafe. Mantidos AST, 16 locks, 27 operações e Pool. O controle V08 por ocorrência permanece válido porque a política e os arquivos examinados não mudaram.
- V12. Referências c7b1d755, 376947832e, 1129ad72f, f724539 e 33a049d7 são ancestrais. O avaliador de isolamento aceitou o inventário, modelos, rotas, contratos clínicos e dependências históricas e atuais. A origem dos lockfiles atuais é 59cb58c. As asserções históricas de 36 não foram convertidas em alvo corrente.
- V18. A fixture preservou o grafo após remover apenas os blobs temporários da própria fixture. Rejeitou alterações de ID local, índice, plataforma, config, camadas e atestado. Uma anotação de transporte pode mudar index.json. O descritor OCI original e o manifesto amd64 seguem verificados separadamente. O teste CMS usou o certificado público com conteúdo sintético, sem chave privada. Nenhum ensaio de promoção ou rollback real foi executado.
- V20. Executar `bash scripts/stability/preflight.sh` na raiz. Registra HEAD, comando e código, mantém logs privados, continua etapas independentes e agrega falhas. O negativo controlado produziu 1, depois 0, e saída final 1. O workflow permanece bloqueante. O coletor foi validado incrementalmente, incluindo o teste de transporte acrescentado depois da primeira execução.
- V21. [Matriz de 69 IDs](MATRIZ-CI-V21.csv). O estado da revisão é separado do histórico. Ver [pré-validação](PRE-VALIDACAO-V01-V10.md) e [matriz original](MATRIZ-HOMOLOGACAO.csv). As linhas PENDING CI indicam prova remota necessária, sem garantia de cobertura integral pelo workflow.

## 3 · Economia de recursos

Inicial 175.640.576 bytes livres. Depois dos testes e commits de código 125.685.760 bytes livres. O cluster descartável de auditoria ficou parado em /tmp/tmp.DxdIJXhSFA e preservado. Os clusters anteriores de 138 e 147 MiB também foram preservados. Caches regeneráveis identificados após o saneamento anterior em /workspace/estab/.next-first-access/dev/cache (80 MiB), /tmp/tsx-1000 (4,4 MiB) e /workspace/estab/.next/cache (16 KiB). Sem série histórica por diretório para medir todo o crescimento. Remoção proposta somente após autorização e nova verificação de uso.

Para o CI, S é a soma dos layouts, M o maior TAR ou layout individual e C o CMS final. Orçar aproximadamente max(S+2M, S+M, S+C) além do Docker, cache de build, scan Trivy, bancos, browser e margem de filesystem. Exemplo de planejamento com S=3 GiB, M=2 GiB e C próximo de 3 GiB resulta em 7 GiB adicionais. Não é medição de imagens reais. Hard links não duplicam camadas dentro da exportação. Nunca executar limpeza global.

Sem downloads, npm ci, novos checkouts, builds ou consultas ao CI nesta retomada. Reutilizados os resultados históricos de locks, isolamento clínico, registros v1, LMS, baseline, recuperação e contratos de promoção somente nos trechos inalterados. Reexecutados os avaliadores da Vitrine porque o CI parou antes deles, contratos de workflow após edição, lint e TypeScript pelos arquivos afetados. A mudança de sequência, processo, largura e transporte invalida uso de resultados anteriores como aceite integral desses fluxos.

## 4 · Parecer pré-push

Sete achados de engenharia tratados localmente, agrupados por causa. Fixture incompleta, preparação implícita do runner, divergência do SQL 002, retenção de temporários OCI, restore sem revalidação de ACL e drift, supervisão insuficiente da aplicação, larguras ausentes. Três hipóteses descartadas nos limites dos testes locais. Inventário da Vitrine incompatível, perda de blobs ao liberar staging e ocultação de falha pelo coletor. V18, V20 e V21 receberam controles adicionais. Não se atribui aprovação remota a esses resultados.

Commits 380c680, aa0c4aa e b269544. [Arquivos e extrato](evidencias/tests/ci-local-b269544.txt). Recomenda-se autorização para um único push de validação após revisão do CTO. Não há falha pendente nas verificações locais realizadas. Permanecem os riscos de versão do runner, ACL real, disponibilidade de disco, tempos do navegador, comportamento do Next e preservação OCI pelo Skopeo. Sem digest de nova candidata. A aprovação de promoção exige ainda os gates R03-CLOSE.

GITHUB PUSH AUTHORIZED: NO
MERGE AUTHORIZED: NO
VPS DEPLOY AUTHORIZED: NO
ANVISA SUBMISSION AUTHORIZED: NO
CTO LOCAL HOMOLOGATION: PENDING
RELEASE STATUS: NO-GO
