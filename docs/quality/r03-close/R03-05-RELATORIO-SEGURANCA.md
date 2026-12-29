# R03-05-RELATORIO-SEGURANCA

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Examinar dependências, isolamento e trilha. Antes de 59cb58c, aplicação com 3 altas e 26 moderadas e migrador com 2 altas. Após ajustes de mysql2 3.27.0, semver e postcss-selector-parser, npm audit sem achados nas duas árvores. O CI 52138443107 apontou CVE-2026-124747 em BusyBox 1.38.0-r9. Atualização Alpine nos Dockerfiles, verificação da diferença permitida e inicialização do banco Java do Trivy corrigidas. As três verificações HIGH/CRITICAL retornaram código 0 na execução indicada no manifesto.

detect-secrets --no-verify gerou 2.549 sinais em 171 arquivos (2.391 hexadecimais, 75 Basic Auth, 52 palavras-chave, 31 base64, 26 sinais em src). Não houve verificação integral de validade. Sem valores publicados. Repetir triagem privada, análise estática e controles CSRF, XSS, autorização entre municípios, recuperação e cookies. Não há atestado de ausência de segredos ou de segurança global.

**Aceite R03.5 — BLOCKED**

## Revisão 02 · 28/12/2026 · P06 · NO-GO

6fd3ff9. Linux, análise estática contextual do resultado privado detect-secrets já gerado, sem nova varredura ou autenticação externa. [Classificação das 2.549 ocorrências em 171 arquivos](evidencias/security/P06-triagem.csv). O número da linha de origem foi preservado. A coluna de comparação utiliza 342a42d, onde os 2.391 sinais hexadecimais coincidem com os identificadores registrados. Essa referência não prova a revisão exata da varredura. Não se publicaram os valores ou suas impressões individuais.

Foram separados 2.391 hashes ou referências, 75 URIs de laboratório ou teste, 29 integridades SHA512, 30 fixtures, 22 identificadores, referências e verificações de tipo, uma senha fixa de desenvolvimento e um sinal não reconciliado em ci.yml, linha original 58. A classificação contextual não verifica validade. O sinal do CI continua pendente. A versão de origem exata ou o diff local da época permitiria verificar essa divergência.

No docker-compose.yml local, PostgreSQL exige POSTGRES_PASSWORD fornecida no ambiente e escuta somente no loopback. A alteração não muda a senha de um volume existente. Não houve rotação, remoção de dados ou alteração de infraestrutura. Não reutilizar o valor histórico. Antes de iniciar com volume antigo, revisar sua credencial localmente. A verificação do manifesto confirmou o delta exato permitido. O Compose não foi executado. G07 ainda requer avaliação da candidata.

## P01 · 29/12/2026 · 88c86fb · FAIL

O comando `node scripts/security/guard-sql-injection.mjs` retornou 1. Foram 28 ocorrências da regra que proíbe SQL direto e acesso pg fora do padrão aprovado. Distribuição em showcase-documents.ts (5), showcase-state.ts (10), workspace-longitudinal.ts (4), workspace-records.ts (8) e registration-scope.ts (1). A checagem de escopo reaproveitou a consulta de seleção de geração, eliminando uma consulta duplicada. Não foram admitidas exceções ao controle. Os sinais demonstram incompatibilidade com a política do repositório. A contagem não comprova exploração nem estabelece severidade. Migrar o acesso para contratos de persistência admitidos e verificar novamente o isolamento antes da promoção.
