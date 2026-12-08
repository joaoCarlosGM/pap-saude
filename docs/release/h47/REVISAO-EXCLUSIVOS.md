# H47 — decisões sobre commits exclusivos

O recorte de `feature/prod-vitrine-ui-refresh` termina em `64fc7a9`. A branch tem 19 commits exclusivos, incluindo os dois de `prod`. A verificação com `git cherry` encontrou 19 patches distintos da árvore H47. Isso não implica 19 funcionalidades ausentes. A tabela registra a disposição de cada commit.

| Commits | Conteúdo | Disposição H47 |
|---|---|---|
| `043a31e`, `4089621` | Pipeline legado e correções de build/lint, inclusive inicialização da DUM | Preservar em prod. H47 tem build e workflow próprios, e mantém os testes do wizard homologado. |
| `ccfab3e`, `340b0dd`, `5d67088` | Fixture unificada, histórico de Registro, sincronização ficha/Dashboard | Reusar o agregado `initialDemo`/`saveDemo` já evoluído na H46. A H47 acrescenta transação, idempotência e persistência sintética, sem importar a cópia anterior do estado. |
| `aa42ee6`, `7c10b77`, `87bf310` | Interações, avisos, estados móveis e decoração Chat | Recuperar os avisos e navegação através dos componentes homologados atuais. Chat continua pausado na Vitrine, conforme contrato mais recente. |
| `c231954`, `aef219c`, `50dddba`, `64fc7a9` | Consistência de Registro, evidências, bloqueios de browser e aceites históricos | Usar para rastreabilidade e conferir via testes atuais de browser, paridade e histórico. Logs antigos não dão PASS à H47. |
| `66dddc5`, `7f40791`, `fd2627f`, `c8bddfe`, `41d5553` | Sidebar, cartões clicáveis, motion, tutorial e foco | Preservar Sidebar, PageMotion, cards e tutorial atuais. A suíte da fixture mede os fluxos responsivos, foco e módulos suspensos. |
| `1b1d360`, `66c12c0` | Motor MEOWS demonstrativo e integração com histórico | Preservar o motor demonstrativo atual, suas regras de incompletude e seus testes. A persistência reutiliza a mesma regra; nenhum motor concorrente ou modo assistencial foi importado. |

Nas outras refs divergentes, `7897a4d` é especificação de onboarding, `a92c82f` é template transacional, `2b434b7` é ajuste de README e `b56119b`/`f7087c1`/`95f155e` são documentação P0 vinculada ao perfil histórico. Nenhum deles é dependência do novo armazenamento. `ae2a5b9`/`5ddc31c` são evidências e conceitos do Registro QR; confrontar com a implementação atual da Identificação e as negativas do PAP-ID. `4754c18`/`f14b00b` são a referência gráfica do Admin V3, preservada para consulta. A `prod` conserva os dois commits legados descritos acima. Nenhuma ref divergente foi mesclada ou removida.
