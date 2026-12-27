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
