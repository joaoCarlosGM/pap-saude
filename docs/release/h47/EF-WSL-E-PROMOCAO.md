# H47-E/F — WSL, identidade da release e procedimento de promoção

## Reproduzir a linha de base isolada no WSL

No WSL2 com Node 22+, Docker local, Compose v2 e Chromium disponível em `/usr/bin/chromium`, execute no checkout limpo da branch H47:

```bash
npm ci
DATABASE_URL=postgresql://build_no_connect:unused@127.0.0.1:1/beta_build_only npx prisma generate
DATABASE_URL=postgresql://build_no_connect:unused@127.0.0.1:1/beta_build_only PAP_FIRST_ACCESS_E2E=0 npm run build
bash scripts/h47/test-parity.sh
```

O script inicia a fixture em loopback sem perfil privado do operador, executa o runner Comercial em PostgreSQL sintético descartável e encerra a própria fixture. A saída indica a pasta privada com capturas. O relógio, tema, altura e navegador são compartilhados. O registro incompleto é exercitado separadamente nas duas superfícies. A comparação visual é exata no conteúdo principal para 390 e 1440 px. Este diagnóstico usa fixture Next local e standalone Comercial. A homologação final exige executar o mesmo artefato por digest em WSL e staging.

## Vincular identidade a conteúdo e evidência

O utilitário local `scripts/h47/release-identity.mjs` aceita três referências OCI completas por digest, com chaves `web`, `migrator` e `tools`. Use as referências verificadas no registro e um arquivo de evidência sanitizado. O SHA precisa existir no checkout.

```bash
node scripts/h47/release-identity.mjs create "$RELEASE_SHA" evidence.json images.json > manifest.json
node scripts/h47/release-identity.mjs verify "$RELEASE_SHA" evidence.json manifest.json "$REVIEWED_MANIFEST_DIGEST"
```

A identidade inclui tree, digests OCI, hashes do conjunto de fontes de schema/migrations, fixtures, assets, configuração versionada e bytes de evidência. A verificação exige o digest SHA-256 do manifesto obtido por canal de confiança. Hash local, sozinho, não atesta o builder, o registro, a aprovação, o conteúdo da evidência ou a configuração real do destino.

## Sequência proposta pós-gates

1. Somente após paridade e isolamento completos, o job candidato deve publicar as três imagens por digest uma vez e gerar evidência de CI, SBOM, proveniência e manifesto. Fixar política de retenção. Validar identidade do builder e digests no GHCR.
2. O operador homologa as mesmas três referências em WSL e staging com instâncias e identidades sintéticas próprias. Registrar casos, evidências, resultado, horário UTC, identidade do aprovador e escopo Comercial. Vincular a aprovação ao SHA, tree e digest do manifesto em ambiente protegido do GitHub.
3. A futura automação revalida aprovação, checks, proveniência, ambiente e igualdade da árvore final, adquire lock por destino e conecta com host key pinada ao wrapper específico da Vitrine. O wrapper recebe só referências autorizadas e verifica configuração, schema, digest anterior e backup restaurável antes de alterar o serviço. A promoção consome o digest homologado sem compilar.
4. Fazer smoke autenticado e verificar serviços vizinhos. Em falha, restaurar configuração e digest anterior só se o schema for compatível. Qualquer restauração de dados após escritas exige decisão explícita. Preservar evidências e interromper o destino se o rollback falhar.

**BLOCKED.** A aprovação humana e a revisão do destino ainda não ocorreram. A branch não recebeu gatilho de deploy, credencial, acesso SSH ou promoção ativa. O verificador local não emite autorização. A autorização clínica é um gate separado.
