# R03-08-RELATORIO-CICD-IMUTABILIDADE

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Rastrear build única e recuperação. c793be6 restringiu os jobs de publicação e implantação na branch. O CI de revisão executou build e Trivy em web, migrator e tools. Ver manifesto-release.json para IDs locais e hashes CycloneDX. Os SBOMs não foram recuperados do runner. A execução 52171381756 e a posterior 52171867188 falharam em H47.

Não há digest OCI de registry privado, manifesto final verificável ou promoção autorizada. Exigir validação de digest divergente, aprovação explícita, promoção local sem rebuild e rollback com compatibilidade de esquema comprovada. A restauração de banco no CI não demonstra rollback de versão.

**Aceite R03.8 — BLOCKED**

## R38 · 29/12/2026 · db42e84 · BLOCKED

O verificador de revisão inclui o manifesto das migrations e os scripts 003-clinical.sql e 004-longitudinal.sql. Compara cada insumo com os bytes do commit declarado. O teste dirigido confirmou a recusa do esquema divergente de f724539. A execução 52412323790 parou antes da construção da candidata. Não há imagem desta revisão atestada, pacote OCI recuperado ou digest a homologar. Importação, promoção e rollback não executados. Nenhuma implantação, publicação oficial ou nova execução manual.
