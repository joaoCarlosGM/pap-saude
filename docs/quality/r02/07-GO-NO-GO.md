# NO-GO para homologação integral e promoção

| Gate | Situação | Responsável e evidência para fechar |
|---|---|---|
| S0 | Parcial | Produto e engenharia devem reconciliar o mapa de rotas com todos os aceites históricos e artefatos H46/H47 |
| S1 | Parcial | Engenharia deve eliminar consumidores paralelos, fallback e dependências órfãs comprovadas |
| S2 | Parcial | Mantenedor deve revisar proteção, arquivo recuperável e scan completo de segredos |
| S3 | BLOCKED | Produto e engenharia devem concluir agenda persistente, cursos, integração administrativa e demais casos ausentes |
| S4 | Parcial | QA deve provar equivalência visual, semântica e persistência em todos os pares |
| S5 | BLOCKED | Segurança e engenharia devem sanar auditorias altas, executar migrations Prisma, testes negativos, SBOM e scans completos |
| S6 | Fora da execução | 5C adiado por instrução do solicitante. Nenhuma decisão clínica ou regulatória |
| S7 | BLOCKED | Engenharia de release deve congelar imagens e manifesto verificáveis |
| S8 | NOT RUN | CTO deve executar toda a matriz no WSL com artefato congelado |
| S9 | Parcial | Infraestrutura deve validar o pipeline e ensaiar promoção e rollback isolados |
| S10 | Não autorizado | Operador e CTO, apenas em missão futura |

Ordem de retomada sugerida. Resolver acesso ao engine e espaço, atualizar dependências, concluir unificação, repetir testes e scans, ensaiar recuperação, congelar imagem e colher aceite por caso. Nenhuma falha, bloqueio ou caso obrigatório sem execução pode ser dispensado automaticamente. O ZIP permite revisão do código e testes de desenvolvimento. Não autoriza assistência, publicação ou migração operacional.

Revisor técnico ______   Segurança ______   CTO ______   Data ______   SHA/digests ______   Decisão ______
