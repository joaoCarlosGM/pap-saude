# R03-CLOSE — reconciliação antes das correções

PR 8 aberta, HEAD local e remoto 67b2dbb8cd320368bb6ef857f56d6377eb9b9bdd. Diferença contra 67b2dbb vazia. Nenhum commit posterior na PR no momento da consulta. Os nove relatórios e as matrizes anteriores permanecem históricos.

[Execução 52271607191](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52271607191/job/161649726479) — FAIL. O upload foi ignorado depois da falha de empacotamento. Não existe candidata homologada. A classificação de implementação abaixo é independente do resultado de aceite. Não transferir PASS entre revisões.

|Relatório|Confronto com o código e a execução|
|---|---|
|01|Não implementada integralmente a eliminação de caminhos paralelos. O delta desde 38dc674 mantém os dois repositórios.|
|02|Não implementada a persistência única. src/server/demo/clinical-workspace.ts exige uma UBS, showcase-state.ts usa o store sintético e src/proxy.ts nega /api/clinical no laboratório.|
|03|Resolvida e comprovada a regressão de hidratação no recorte H47. f72a429 e 4a64cdb fixam a referência civil inicial e verificam erros nas duas páginas. Três comparações locais anteriores e um teste H47 neste SHA não equivalem a três suítes integrais neste SHA. Paridade integral aguarda teste.|
|04|Implementada, aguardando teste a cobertura dos fluxos administrativos no navegador. A suíte LMS não cobre todos os dez casos.|
|05|Resolvidas e comprovadas as verificações npm e Trivy no escopo alto/crítico. Triagem integral de segredos não implementada. Sem atestado global.|
|06|Resolvidos e comprovados no CI os passos de tipagem, lint, unitários, contratos H47, restauração, upgrade 35→36, LMS e build. Cobertura global e validação completa na mesma revisão não implementadas.|
|07|Implementado, aguardando teste o laboratório com seed atualizado. scripts/stability/wsl.mjs inicia dev. Inicialização pelo artefato bloqueada.|
|08|Bloqueada a entrega. export-layout.mjs:31 comparou o digest de configuração 7d0507dc… com o índice BuildKit 337ece95…. Manifesto amd64 ea6f3451…. A simulação de promoção não comprova rollback real.|
|09|Bloqueada a consolidação final. NO-GO. R40 permanece exclusivamente PENDING CTO APPROVAL.|

## Classificação das pendências técnicas

- P01 não implementada integralmente. P02 implementada no laboratório, aguardando teste integral. a76cc7b e ec762dd usam a matrícula canônica, certificado sintético e permissão limitada. Avaliar também bases sem o novo vínculo de seed e execução fora do laboratório.
- P03 resolvida e comprovada quanto ao erro original. A repetição integral e o CI verde aguardam teste.
- P04 não implementada a execução unificada. P05 implementada, aguardando teste das jornadas. P06 não implementada a triagem integral. P07 bloqueada pela falta de links oficiais verificáveis. P08 não implementada a medição global e por módulo na mesma execução.
- G11–G13 bloqueados pelo artefato. G14 depende dos resultados restantes. G15 reservado ao CTO.

A planilha anexa classifica o caso completo, não apenas a existência de uma rota. "Implementada, aguardando teste" indica caminho existente com resultado integral a confirmar. Casos compostos sem parte obrigatória permanecem não implementados ou bloqueados.

MERGE AUTHORIZED: NO
VPS DEPLOY AUTHORIZED: NO
ANVISA SUBMISSION AUTHORIZED: NO
CTO LOCAL HOMOLOGATION: PENDING
PAP GEST: OUT OF SCOPE
MEOWS 5C REGULATORY ADAPTATION: OUT OF SCOPE

## Correção posterior à classificação — G11 / R38

Implementada, aguardando teste com as imagens da PR. Commit b92332f3ee6e9915f408f878d02b6afeb143f8bf. O impedimento de R39 permanece. O diagnóstico anterior de conversão pelo Skopeo não explicava a repetição da falha sem Skopeo. As linhas de exportação do BuildKit no job 161649726479 distinguem o índice, o manifesto linux/amd64 e a configuração.

- scripts/stability/oci-review.mjs verifica o índice aninhado e as atestações vinculadas ao manifesto. Docker clássico continua exigindo que o ID seja o digest da configuração.
- scripts/stability/export-layout.mjs preserva os bytes do grafo, comparando configuração e camadas com manifest.json do Docker.
- scripts/stability/image-inventory.sh e seal-review.sh usam a mesma exportação para o SBOM e o pacote. Nenhum novo upload foi executado nesta etapa.

|Comando local em b92332f|Esperado e observado|Saída|
|---|---|---|
|node --test --test-reporter=tap tests/stability/oci-review.test.mjs|4/4 em layouts de teste. Rejeição de identidades erradas, adulteração, ambiguidade e divergência de camadas|0|
|eslint scripts/stability/{export-layout,oci-review}.mjs tests/stability/oci-review.test.mjs|Sem diagnóstico|0|
|bash -n scripts/stability/image-inventory.sh|Sintaxe válida|0|
|bash -n scripts/stability/seal-review.sh|Sintaxe válida|0|

[Resultados TAP](evidencias/cicd/oci-b92332f.tap). Não houve execução da suíte completa, construção de candidata nem homologação. O checkout contém commits locais posteriores ao HEAD auditado. A publicação na branch dispararia a suíte integral via pull_request.synchronize.
