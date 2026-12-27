# R03-04-RELATORIO-PAP-ADMIN

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Verificar dez casos administrativos. R01, R03, R04, R06, R08, R09 e R10 com evidência parcial por suíte e resultado positivo no recorte da matriz. Faltam R02, R05 e R07. Executadas jornadas Playwright reais de primeiro acesso, login, TOTP e recuperação (5), governança (5) e convites (8). Não extrapolar sessões de fixture para autenticação.

8a5c9a3 e 24f8381 corrigiram aviso de acesso, ativação e imagem externa de e-mail. Quatro suítes F04 passaram a isolar esquemas sem apagar auditoria imutável. Caixa local e bancos separados corrigiram configuração de entrega e interferência de 429, sem reduzir limites. Conferir R03-06 e repetir adesão, contexto empresarial, edição, desativação e emissão de certificado antes do aceite.

**Aceite R03.4 — NOT RUN**
