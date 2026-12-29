# Laboratório WSL2 para revisão de engenharia

Pré-requisitos Ubuntu em WSL2, Docker local com integração WSL e contexto Unix local, Git com histórico completo, Node 24.22.3, npm 11, navegador e autenticador TOTP separado. Use o filesystem Linux, terminal interativo novo, portas 3600 e 15436–15438 livres, espaço para três bancos e build. Sem .env externo, DATABASE_URL, flags de produção, segredos reais ou outros laboratórios ativos. Não reutilizar um volume com dados. O nome do diretório abaixo pressupõe extração do conteúdo do ZIP em ~/PAP-R03.

```bash
cd ~/PAP-R03
sha256sum -c SHA256SUMS
git clone --branch docs/r02-meows-transparencia-review https://github.com/joaoCarlosGM/pap-saude.git ~/pap-revisao-r03
cd ~/pap-revisao-r03
git bundle verify ~/PAP-R03/PAP.bundle
git fetch ~/PAP-R03/PAP.bundle HEAD
git switch -c review/r03 FETCH_HEAD
git log -3 --oneline
npm ci
node scripts/stability/wsl.mjs check
```

Pare em qualquer erro. Não aplicar também o patch. Se a branch não existir, obter o histórico da PR 8 até b622ba7 antes de verificar o bundle. Para iniciar e retomar a partir da raiz após a preparação

```bash
node scripts/stability/wsl.mjs
```

O check verificou Docker local e disponibilidade momentânea de 3600 no Linux. Não testa os outros serviços. A execução integral no WSL não foi comprovada. Se houver erro Prisma 403, restaurar acesso ao binário oficial com checksum antes de continuar. Não contornar migrations. Não registrar segredos ou links de convite em evidências.

O comando inicia o perfil p0-unified-rc (IAM pap_p0_unified_rc 15436), migra, prepara pap-r03-commercial 15437 e pap-r03-clinical 15438 com pap_h47_showcase em instâncias diferentes e solicita o primeiro Admin em banco vazio. Guardar .local/pap-p0-unified-rc e .local/r03 em privado. Se houver inicialização parcial, verificar propriedade e backup antes de retomar. Não apagar marcadores. É Next dev, sem digest de aceite.

## Contas do CTO

1. Use contas e endereços exclusivamente fictícios. Após o servidor indicar prontidão, abra http://127.0.0.1:3600/login. Use perfis de navegador distintos por conta e laboratório, pois cookies não separam portas. Complete MFA e novo login do Admin.
2. Organizações → município ativo sob PAP. Em outra sessão /solicitar-adesao, cadastre responsável e UBS com cidade e UF idênticas. Em Solicitações aprove e confirme uma única UBS ativa. Convites → UBS → responsável. Em outro terminal na mesma raiz consulte a caixa local com `npm run local:unified -- mail` e depois `npm run local:unified -- mail 1` ajustando o índice. Convites locais de desenvolvimento não comprovam envio.
3. Aceite como responsável, configure MFA e entre novamente. Convide profissional na própria UBS. Conclua aceite e habilitação pelo fluxo normal. Verifique PROFESSIONAL ativo em uma única unidade, com leitura de paciente e sinais, criação de atendimento e avaliação. Abra /vitrine/dashboard e /vitrine/registro. Consulte também docs/admin/local-development.md.
4. Como Admin, em convites globais selecione Comercial e Criar convite global para outra conta. Complete a revisão, vínculo, primeiro acesso e MFA. Acesse /comercial e abra a Vitrine. Não acumule perfis. Se faltar permissão, fluxo ou convite, registre BLOCKED. Não conceda acesso via SQL nem use a fixture automatizada para o aceite.
5. Execute casos.csv em cada perfil, inclusive negativos e recarga após reinício. Registre evidência sem dados de login, resultado, SHA, horário e assinatura do revisor. Não usar reset fora da massa descartável. Para parar use Ctrl+C, confira nomes e propriedade dos contêineres e rode
```bash
npm run local:unified -- stop
docker stop pap-r03-commercial pap-r03-clinical
```
Preserve volumes. Retome com o comando único e verifique persistência. Repetir todo o aceite em imagens imutáveis quando disponíveis.
