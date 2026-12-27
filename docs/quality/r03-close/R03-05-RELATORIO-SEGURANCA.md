# R03-05-RELATORIO-SEGURANCA

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Examinar dependências, isolamento e trilha. Antes de 59cb58c, aplicação com 3 altas e 26 moderadas e migrador com 2 altas. Após ajustes de mysql2 3.27.0, semver e postcss-selector-parser, npm audit sem achados nas duas árvores. O CI 52138443107 apontou CVE-2026-124747 em BusyBox 1.38.0-r9. Atualização Alpine nos Dockerfiles, verificação da diferença permitida e inicialização do banco Java do Trivy corrigidas. As três verificações HIGH/CRITICAL retornaram código 0 na execução indicada no manifesto.

detect-secrets --no-verify gerou 2.549 sinais em 171 arquivos (2.391 hexadecimais, 75 Basic Auth, 52 palavras-chave, 31 base64, 26 sinais em src). Não houve verificação integral de validade. Sem valores publicados. Repetir triagem privada, análise estática e controles CSRF, XSS, autorização entre municípios, recuperação e cookies. Não há atestado de ausência de segredos ou de segurança global.

**Aceite R03.5 — BLOCKED**
