# Implementação parcial para revisão

Commit 622c367a98016c03d3a5d2f225c01caf56d2771c, árvore src c05e112e3564c921db84ea3fd7840034684b4186. Base funcional H47, sem incorporar os gatilhos exclusivos de prod. O delta H46 → H47 não comprova aceite das funcionalidades antigas.

| Área | Alteração e evidência |
|---|---|
| src/server/demo/clinical-assessment.ts | assessRegistration valida a entrada e chama evaluateMeowsDraft para PA sistólica e diastólica, FC, FR, temperatura e saturação. Conserva as observações de oxigênio e consciência sem criar equivalência clínica. Rejeita mudança de política que produza total, alerta ou validação. Testes core e security. |
| showcase-state.ts e scripts/private-review/longitudinal-store.ts | Novos registros passam pelo servidor. Estado inicial sintético usa o adaptador. Não aceitar score do cliente. Estados INCOMPLETE ou POLICY_UNRESOLVED, versão 1.0-draft, sem alerta. O motor e suas tabelas não mudaram. |
| features/vitrine-premium | VitalSignsStep valida sem pontuar, ResultStep apresenta indisponibilidade, AssessmentDetails, PatientSummary e chart-projection distinguem registros armazenados. Não reprocessar resultados históricos. Revisar rótulos e identificadores legados antes de qualquer uso além do teste. |
| clinical-workspace.ts, commercial-page-session.ts, layouts dashboard/showcase e API showcase-state | No laboratório local autorizado, profissional com uma UBS e permissões explícitas usa a mesma interface da Vitrine. Comercial continua com guarda própria. Sessão, perfil efetivo e MFA no servidor. Isolamento por banco e chave de ator, com unidade no caso profissional. Sem permissão clínica para Comercial. Guarda também no cartão e documento. |
| src/proxy.ts | Bloqueio de /api/vitrine e, no laboratório, /api/clinical. Avaliar consumidores antigos antes de promover. Não se alterou o schema operacional. |
| tests/helpers/clinical-case-schema.ts | Cliente Prisma e schema descartável por caso nas três suítes clínicas. Reaplicação das migrations conserva triggers append-only. Nenhuma autorização de apagar auditoria operacional. |
| scripts/stability e deploy/h47 | Inicialização local, restore e verificações de imagem. Relatórios 05 e 06. |

## Limites de consolidação

A superfície comum é experimental e sintética. O fluxo Prisma fora do laboratório continua separado. O armazenamento por ator não demonstra compartilhamento entre profissionais da mesma UBS. Permanecem código privado em memória, agenda com estado local, cursos indisponíveis no player da Vitrine, LMS separado e placeholder administrativo comercial distinto de /comercial. Resolver esses caminhos, revisar autorização por operação e paciente, comprovar migração e restart sem perda antes de remover legados. Não houve reconciliação funcional completa de H01–H47. A aprovação clínica de mapeamentos e políticas permanece externa ao trabalho. Sem atividade de 5C.
