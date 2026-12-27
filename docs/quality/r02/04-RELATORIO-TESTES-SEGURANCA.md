# Execução de engenharia

Linux, Node 24.22.3, npm 11.19.1, Next 16.4.6, Chromium Playwright, PostgreSQL sintético. Código correspondente a 622c367 durante desenvolvimento, sem imagem certificada. Caixa de evidências no ZIP. Não somar linhas com testes repetidos.

| Comando ou entrada em tests/ | Resultado |
|---|---|
| npm ci --offline, prisma generate com recurso local WASM, next build, tsc --noEmit | Instalação e geração locais, 45/45 páginas, tipos sem erros |
| npm run lint | 0 erros, 7 avisos, incluindo expressões em isolation.test.mjs e símbolos não usados em testes históricos |
| tsx --test vitrine-premium/*.test.mjs | Antes 92/92. Primeira execução após mudança com 65 falhas. Após revisão 93/93. Preservados vetores de limites e rejeições, agora exigindo ausência de pontuação local e congelamento por hash. Revisar alteração de contrato na PR. |
| node --import ./tests/protocols/load.mjs --test tests/protocols/*.test.mjs tests/pap-id/*.test.mjs | 22/24 inicialmente, 25/25 após fixar bytes das mudanças autorizadas e exigir presença da guarda workspace antes do parse |
| npm run test:beta1:unit | 21/21, 8/8 e 2/2 |
| core com tsx --test | 48/48, motor, política, estado operacional, política local, H47, admin deployment e disponibilidade comercial |
| node --test tests/stability/identity.test.mjs tests/h47/*.test.mjs | 10/10 incluindo testes de unidade com dublês. H47 completa antes das edições 9/9. |
| tsx --test tests/stability/clinical.test.ts | 2/2. Inclui Admin e MFA, escrita concorrente idempotente, score injetado recusado, geração cruzada, reset e rejeição de replay |
| clinical/{meows-lifecycle,meows-access,clinical-api-ui}.integration.test.ts via tsx --test em série | 4/4, 4/4 e 8/8. Primeira execução de acesso 3/4 por falta de espaço. Bancos descartáveis e triggers mantidos. |
| p0-remediation/clinical-registration.integration.test.ts | 21/21 |
| tests/stability/browser.ts | 4/4 após revisão. Ver 03. Autenticação por sessão de fixture não testa onboarding. Avisos next start com standalone e consultas pg concorrentes a investigar. |
| bash scripts/stability/restore.sh | PostgreSQL 16 isolado, 36 migrations SQL, dump e restauração dos dois contextos do ensaio, conferência de workspace e triggers. Não certifica upgrade Prisma. |

Cobertura focal medida com
```bash
node --import tsx --experimental-test-coverage --test-coverage-include='src/server/meows/*.ts' --test tests/clinical/meows-{engine,policy}.test.ts
```
16 passaram. Arquivos carregados 96,70% linhas, 82,89% ramos e 100% funções. Motor 91,39% linhas, política 99,34%, scoring 95%. Ramos não percorridos em evidências/coverage.txt. Não comprova cobertura total ou tendência frente à base.

## Bloqueios

- npm run test:beta1:lms, test:beta1:upgrade e test:beta1:browser bloqueados antes dos cenários. Após falta de espaço e tentativa local incompatível com migrate, nova execução limpa falhou em migrate ou baseline35-migrate. HTTP 403 de binaries.prisma.sh para schema-engine.gz.sha256. Requer binário compatível e checksum verificável. Não ignorar verificação.
- npm audit retornou 3 altas e 26 moderadas. npm audit --prefix docker/migrator retornou 2 altas. Cadeia mysql2/Prisma, incluindo GHSA-f763-mv98-7rv9. Sem correção automática indicada para a cadeia alta. Avaliar alcance e atualizar lockfiles com regressão completa. PostgreSQL não constitui dispensa.
- Sem execução integral de CI, scan de imagens, SBOM, scan completo de segredos, validação abrangente de CSRF, revogação, ACL por paciente, falhas de rede, recuperação pós-restart ou testes de toda a árvore. No ensaio Linux IAM e comercial usaram bancos separados na mesma instância, profissional em outra instância. Testar novamente a topologia WSL. Não há aceite de segurança.
