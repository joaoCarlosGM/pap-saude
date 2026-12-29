# R03-07-MANUAL-HOMOLOGACAO-LOCAL

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Preparar laboratório de desenvolvimento descartável. Não há imagem homologável. Em WSL2 Linux amd64 com Git, Node 24.22.3, npm 11.19.1, Docker e Compose, conferir espaço livre, portas e dependências. Usar diretório novo e Docker local. Não importar .env institucional.

```bash
umask 077
git clone --single-branch --branch docs/r02-meows-transparencia-review https://github.com/joaoCarlosGM/pap-saude.git ~/pap-r03-close
cd ~/pap-r03-close
git rev-parse HEAD
docker compose version
df -h .
npm ci
node scripts/stability/wsl.mjs check
node scripts/stability/wsl.mjs seed
```

Em outro terminal no mesmo diretório executar `node scripts/stability/wsl.mjs diagnose`. Admin http://127.0.0.1:3860/login, comercial /comercial e Vitrine ou profissional /vitrine/dashboard conforme conta. Portas PostgreSQL 16436 IAM, 16437 comercial e 16438 profissional. Contas privadas em .local/pap-r03-close/seed-accounts.json (0600). Consultar mensagens locais com `node scripts/stability/wsl.mjs mail` e `node scripts/stability/wsl.mjs mail 1`.

Usar seed somente em laboratório novo. Para criar o Admin manualmente substituir seed por start. Para retomar usar start. Para encerrar Ctrl+C e `node scripts/stability/wsl.mjs stop`. Reset comercial somente em Configurações → Restaurar demonstração no laboratório. Não apagar volumes. Não há reset integral comprovado.

99fc078 testado em Linux com banco marcado, repetição e reinício. 13 contas, dois municípios, quatro UBS, dois profissionais por UBS e cinco pacientes sintéticos com atendimentos. Completar massa LMS, certificados e agenda. WSL real, requisitos mínimos e execução pelo digest ainda não verificados.

**Aceite R03.7 — BLOCKED**
