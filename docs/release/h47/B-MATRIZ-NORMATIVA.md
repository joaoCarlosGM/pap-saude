# H47-B — requisitos, implementação, testes e evidências

A [Norma](../../engineering/ENGINEERING-STANDARD.md) e a [Missão](../../codex/MISSAO-H47-UNIFIED-RELEASE.md) regem a sequência. A tabela indexa os outros 17 documentos normativos, preservados em seus caminhos. As referências a código e testes descrevem o estado observado e o trabalho restante. PASS requer evidência da candidata exata.

| Requisito e fonte | Implementação observada / requisito restante | Teste ou evidência |
|---|---|---|
| [Arquitetura do sistema](../../architecture/SYSTEM-ARCHITECTURE.md) | O shell e os componentes da Vitrine são compartilhados. Os adaptadores e as capacidades ainda divergem. | Comparar montagens e cookies por estado. |
| [Paridade de aplicação](../../architecture/APPLICATION-PARITY.md) | Recuperar componentes aprovados em vez de reproduzir UI. | Matriz C/D, fixtures e capturas equivalentes. |
| [Arquitetura de dados](../../architecture/DATA-ARCHITECTURE.md) | Prisma operacional e SQL privado da fixture existem. Falta serviço sintético canônico isolado. | Concorrência, versão, reset e isolamento direcional. |
| [Contrato de ambientes](../../architecture/ENVIRONMENT-CONTRACT.md) | Gate Comercial com MFA. A fixture privada tem autorização própria. | E2E de mesmos papéis e rejeição de flags privadas em produção. |
| [ADRs](../../architecture/ARCHITECTURE-DECISIONS.md) | Os cinco ADRs existentes são normativos. Aplicar as decisões abaixo para resolver conflitos históricos. | Revisão de decisões e evidências nas etapas C a G. |
| [Governança Git](../../governance/GIT-GOVERNANCE.md) | Inventário A. Default remoto continua PROD. | Comparar tree aprovada com tree de eventual merge, confirmar proteções com operador. |
| [Reconciliação](../../governance/REPOSITORY-RECONCILIATION.md) | Inventário A e revisão prioritária de prod. | Revisar commits exclusivos restantes antes de qualquer arquivamento. |
| [Release imutável](../../governance/IMMUTABLE-RELEASES.md) | H46 produziu três digests. H47 requer manifesto com árvore, proveniência, fixture e evidências. | Negativas de troca de SHA, tree, digest, fixture e evidências. |
| [Aprovação](../../governance/RELEASE-APPROVAL.md) | Pendente identidade, aprovação, escopo e vínculo com manifesto verificado. | Rejeitar origem, identidade, candidato e escopo divergentes. |
| [Arquitetura de implantação](../../deployment/DEPLOYMENT-ARCHITECTURE.md) | Compose Beta isolado existente. Promoção H47 depende de staging e wrapper restrito. | Exercício descartável com mesmos digests. |
| [Pipeline](../../deployment/CI-CD-PIPELINE.md) | Reuso dos gates H46. Fluxo legado direcionado a prod e preservado. | Inspecionar workflow e executar promoção sem rebuild em staging aprovado. |
| [Inventário da VPS](../../deployment/VPS-INFRASTRUCTURE.md) | A contém snapshot histórico. Inventário atual está com operador. | Evidência somente leitura de host, redes, permissões e escopo SSH/sudo. |
| [Migrations](../../deployment/DATABASE-MIGRATION-POLICY.md) | Histórico e ACL separados preservados. | Aplicar em banco sintético vazio e cópia suportada, checar drift, schema e compatibilidade anterior. |
| [Backup e rollback](../../deployment/BACKUP-ROLLBACK-RUNBOOK.md) | H46 contém exercícios isolados. Gates da candidata ainda pendentes. | Restaurar cópia descartável, testar falha de smoke e voltar ao digest anterior. |
| [Protocolo de homologação](../../quality/HOMOLOGATION-PROTOCOL.md) | Roteiros H38–H43 e H46 existem e cobrem ambientes diferentes. | WSL e staging com a mesma candidata e fixture, aprovação humana explícita. |
| [Matriz de paridade](../../quality/PARITY-TEST-MATRIX.md) | Diferenças observadas em C/D. | Capturas pareadas e E2E por rota no SHA e digest aprovados. |
| [Gates](../../quality/QUALITY-GATES.md) | G01–G13 permanecem com estado explícito no relatório final. | CI, evidências de staging e decisão do operador. |

## Decisões de compatibilidade

- **Proteger o contrato padrão do produto.** O runner privado oferece artefatos licenciados de forma local e rotas de fixture com consentimento e banco próprios. Recuperar o componente homologado e criar um contrato comercial independente da fixture privada. Autorizar e verificar cada insumo antes de distribuí-lo remotamente. Preservar as negativas de namespace, MFA, isolamento e ausência de vazamento.
- **Manter a referência histórica de implantação.** O SSH de `prod` comprova apenas o caminho legado. O plano H47 precisa de configuração e wrapper específicos para staging e Vitrine, sem alterar Dockerfile, Compose ou workflow legado por conveniência.
- **Distinguir publicação e promoção.** O GHCR armazena a candidata imutável. A decisão de operar um destino exige aprovação verificada, recuperação testada e evidência atual da infraestrutura. Aprovação Comercial tem escopo Comercial.
