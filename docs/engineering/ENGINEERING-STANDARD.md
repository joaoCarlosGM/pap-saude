# PAP Saúde — Norma de engenharia H47
Status: proposta normativa para implementação, 2026-12-08. Não constitui aprovação clínica ou autorização de deploy.
Base observada: H46 27795b3e88d51b2858f5f9d91b2fe646489c3bcd.

## Contratos
- Uma árvore canônica de código, regras, componentes, assets e migrations. Vitrine Local e Comercial devem ser idênticas em fluxos, apresentação e comportamento para a mesma fixture, perfil e estado. Não selecionar UI degradada por ambiente.
- Separar execução e dados: instâncias sintéticas isoladas local/remota, mesmas fixtures versionadas, e banco oficial independente. Nenhum acesso cruzado, nenhum seed sintético no banco oficial. Não importar APIs privadas de laboratório para produção.
- Reutilizar componentes homologados e manter IAM, MFA, RBAC, isolamento, auditoria, segurança e limites clínicos. Operação clínica exige autorização própria; homologação da Vitrine não autoriza atendimento real.
- Build once, deploy many: aprovação humana ligada a SHA, árvore, digests de web/migrator/tools, migrations, fixtures, assets, configurações relevantes e evidências. Mudança invalida aprovação. Proteger referências, não sobrescrever tags, verificar digest e proveniência. Merge só se árvore resultante igual à aprovada; caso contrário re-homologar.
- Após aprovação e gates, promoção automática da Vitrine via CI/CD e SSH de escopo mínimo, sem recompilar. Não reutilizar script legado para destino Beta sem revisão. Backup, verificação de schema, smoke tests, rollback e auditoria obrigatórios. Promoção clínica separada e autorizada.
- Proibir force push, exclusão de branches não reconciliadas, bypass de gates e alterações manuais da release. Documentar exceções mediante ADR e nova aprovação.
- Falha ou evidência ausente = NO-GO, não PASS. Não confundir CI verde, health check e homologação humana.
- Não publicar dados pessoais, segredos, dumps ou credenciais. Não exibir QR/token real em evidências. Dados sintéticos precisam ser inequivocamente fictícios.

## H47 — execução
A: inventário Git, commits exclusivos, workflows e VPS somente leitura.
B: consolidar 18 documentos e referenciar no AGENTS.md sem apagar história.
C: unificar serviços, componentes e contratos de schema; verificar isolamento.
D: recuperar paridade de todos os módulos com referências H38–H43 e aceites anteriores.
E: aprovação vinculada ao artefato, proteção Git, promoção e rollback automatizados.
F: testar a imagem exata localmente e em staging, aprovação humana explícita, validação externa.
G: arquivar referências e consolidar checkouts somente após reconciliação e aprovação.

## Critério de encerramento
Todos os gates com evidência e SHA, paridade visual/funcional, teste de recuperação, segregação de dados, aprovação do operador. Nenhum merge/deploy clínico ou exclusão de branch por este documento.
