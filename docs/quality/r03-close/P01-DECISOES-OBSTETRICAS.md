# P01 · Decisões obstétricas para a equipe clínica

Revisão de 28/12/2026 · **PENDING CTO APPROVAL** · Revisão clínica pendente

| Campo | Valores antigos | Novos registros v2 | Regra proposta para validação |
|---|---|---|---|
| Movimentação fetal | Booleano ou nulo na Clínica. Presente, reduzida, ausente ou não avaliada na Vitrine | Booleano original ou detalhe explícito, incluindo reduzida e não avaliada | Manter o booleano como tal. Não deduzir intensidade nem equiparar redução a ausência. Confirmar terminologia. |
| Sangramento vaginal | Sim, não ou nulo e descrições de intensidade | Booleano original ou ausente, leve, moderado, intenso, não avaliado | Sim não indica grau. Preservar as categorias declaradas. A equipe deve definir a aplicabilidade de cada intensidade. |
| Edema | NONE ou ONE_PLUS a FOUR_PLUS. O formulário anterior podia aplicar NONE por padrão | Ausente, 1+ a 4+, não avaliado ou em branco | Manter NONE histórico sem afirmar que houve exame. Preservar grafia original, local e proveniência. Validar a equivalência das grafias de cada grau. |
| Consciência | Alerta, confusa, sonolenta ou inconsciente no histórico demonstrativo. Escala institucional em registros estruturados | Seleção explícita de ALERT, VOICE, PAIN ou UNRESPONSIVE | Preservar a descrição histórica. Nenhuma correspondência automática entre escalas. Confirmar a apresentação ao profissional. |
| Dado ausente | Nulo, campo vazio ou padrão histórico | Branco e não avaliado são estados distintos de ausência confirmada | Nunca completar lacunas por inferência. Revisar o significado dos padrões históricos antes de qualquer transformação. |

Conservar identificador, origem, versão e auditoria de cada registro. A migração não transforma descrições antigas em escores. Esta tabela não constitui validação clínica nem autorização para alertas. Registrar a decisão, a versão do protocolo, o responsável e a data somente após manifestação efetiva da equipe.
