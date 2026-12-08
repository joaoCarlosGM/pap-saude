# H47 — implementação da Vitrine canônica

## Runtime e banco sintético

A imagem H47 só ativa o serviço persistente quando `PAP_ADMIN_BETA_ONLY=1`, `PAP_BETA_COMMERCIAL_ENABLED=1` e `PAP_H47_SYNTHETIC_ENABLED=1`. Local por imagem e Comercial usam o mesmo servidor e essas mesmas flags. O banco `pap_h47_showcase` tem papel não privilegiado `pap_h47_runtime` e contrato próprio em `deploy/h47/synthetic-schema.sql`. Forneça `PAP_H47_DATABASE_URL_FILE` como arquivo privado no runtime, para uma instância separada do banco de autenticação e do banco oficial. As configurações do perfil privado legado permanecem fora da imagem.

O bootstrap do banco sintético exige operador autorizado no destino correto e role restrita criada antecipadamente. O runtime verifica nome do banco, role e marcador de schema antes da primeira leitura. As políticas de linha aplicam o escopo de uma identidade já validada no MFA Comercial. A transação também prende a linha do espaço durante a alteração e confere geração, versão e idempotência. O reset atualiza a geração e restaura a fixture; dados anexados de gerações anteriores deixam de ser acessíveis. Os limites do armazenamento incluem gerações anteriores, que exigem política de retenção aprovada antes de uso prolongado.

Os componentes aprovados de PAP-ID, PAP-Gest, visualizador, registro e prontuário foram ligados ao serviço. A emissão gera QR opaco por 24 horas. Reemissão e revogação invalidam o anterior. O renderer histórico é compartilhado com o laboratório. Endpoints aceitam apenas referências sintéticas do escopo autorizado. Os anexos versionados exigem confirmação de dados sintéticos e validação PDF, rejeitam os hashes dos três originais com distribuição pendente e mantêm o histórico de arquivamento. Os originais permanecem excluídos do artefato. A Agenda e as demais versões longitudinais persistem na mesma fronteira sintética.

O mapa Nginx de H47 em `deploy/h47/routes.map.conf` é separado e em conjunto com as flags opt-in. Os mapas de H46 e os destinos do SSH legado permanecem congelados.

## Homologação por digest no WSL

Em checkout limpo do SHA listado no manifesto atestado, com Node 22.21+, Chromium/Playwright e Docker local, verifique a atestação e a origem do digest do manifesto pelo canal deliberado pelo operador. Baixe `manifest.json` e `evidence.json` fora do checkout. Execute:

```bash
node scripts/h47/wsl-homologar.mjs /caminho/manifest.json /caminho/evidence.json sha256:<digest-revisado>
```

O comando valida a identidade antes do pull e testa a imagem web por digest com bancos novos e isolados de credenciais e dados existentes. Migrator e Tools também são baixados e conferidos. O comando não recompila as imagens nem torna o host acessível externamente. A homologação humana e o staging ainda usam as evidências e revisão formal de autorização separadas.

## Publicação, integração e ensaio de promoção

`h47-candidate.yml` executa os gates na branch específica. Pushes validam. A publicação é explícita por despacho com `publish=true`, executa somente após os gates oficiais, e produz o manifesto atestado com as três referências imutáveis e evidências de CI. O ambiente de execução precisa permitir atestação e gravação dos pacotes. O verificador `verify-merge.mjs` exige os dois pais previstos e a árvore aprovada antes de qualquer operação de integração. Alterar ref, política GitHub ou reviewer depende de decisão do operador.

O wrapper `deploy/h47/promote.mjs` só aceita a operação SSH forçada `pap-h47-rehearse` e um diretório próprio `/tmp/pap-h47-staging-*` com permissões privadas e marker `H47_DISPOSABLE_STAGING_V1`. Requer um Compose previamente preparado com `web`, `beta-db`, `showcase-db`, `migrate` e `tools`. A autorização local `approved.json` deve registrar escopo Comercial, projeto, commit e hash do manifesto. Registre em `current.json` a release anterior com seu manifesto verificado e evidência. Exija conhecida a host key por configuração do cliente SSH antes de instalar um wrapper restrito. O ensaio faz backup e verifica o catálogo, reaplica migrations compatíveis, muda somente web e verifica health. A volta usa o digest anterior quando o schema é idêntico. Uma falha de rollback mantém o lock e requer intervenção humana, sem restaurar dados automaticamente. O caminho real de VPS é deliberadamente recusado pelo wrapper desta etapa.
