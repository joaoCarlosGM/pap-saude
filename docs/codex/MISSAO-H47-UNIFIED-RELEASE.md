# H47 — execução integral
Base H46 27795b3e88d51b2858f5f9d91b2fe646489c3bcd. Trabalhar na branch H47; preservar produção. Ler AGENTS.md e os 18 documentos normativos.
## A — inventário
Enumerar todas as refs com git ls-remote --heads e --tags; fetch sem alterar checkouts do operador. Para cada ref registrar SHA, merge-base, rev-list --left-right --count, commits exclusivos e diff; classificar ancestral/divergente; revisar semanticamente prod, PROD, develop, workflows e arquivos históricos. Inventariar VPS somente leitura por operador; não expor secrets. Nenhuma exclusão.
## B — documentação
Reconciliar documentos normativos com inventário; identificar conflitos com contratos históricos e registrar ADR. Criar matriz requisito→implementação→teste→evidência. Manter histórico.
## C/D — produto e paridade
Inventariar src/features/vitrine-premium, src/components/premium, rotas, providers, serviços, Prisma e fixtures. Comparar estados do laboratório privado e comercial. Reutilizar componentes aprovados, eliminar seleção degradada por ambiente; criar serviço sintético isolado compatível com contratos de dados, sem transportar fixture privada, segredos ou APIs de laboratório. Padronizar schema, seeds determinísticos e reset por sessão/tenant; preservar dados e regras. PAP-ID, PAP-Gest, PNG/PDF, documentos, prontuário, Registro, Agenda, Protocolos e demais módulos devem reproduzir os aceites H01–H43. Validar proveniência/licenças de documentos. Não ativar MEOWS assistencial ou integrações clínicas não autorizadas. Testar negativos e regressões históricas; adaptar testes de isolamento somente por contrato explícito, sem reduzir segurança.
## E — release e CI/CD
Reutilizar workflows H46 e SSH histórico com revisão; não executar deploy legado. Construir uma vez, publicar candidato por digest, gerar manifesto verificável, homologue o mesmo artefato em WSL e staging. Implementar gate de aprovação humana vinculado à árvore/digest, proteção e merge que não altere conteúdo aprovado, promoção automática comercial após gates, lock, SSH host key pinada e wrapper restrito ao destino, backup, migration compatível, smoke e rollback. Testar com mocks e staging descartável. Não habilitar gatilhos reais ou alterar secrets sem revisão e autorização específica. Clínica separada.
## F — homologação
Executar lint/typecheck, unidades, integração, E2E, screenshots comparáveis, MFA/IAM, scan, migrations, restore e rollback. Usar mesma fixture/digest. Relatar PASS somente com evidência; NOT RUN/BLOCKED impedem promoção. Entregar comando WSL único e roteiro de aprovação. Operador aprova explicitamente a candidata final.
## G — saneamento
Propor tags protegidas, branch canônica e arquivamento após reconciliação; preservar referências recuperáveis. Não excluir branches, worktrees, volumes ou arquivos do operador sem aprovação específica.
## Entregas
Commits pequenos, checkpoint por etapa, inventário Git, ADR, código e testes, manifesto, matriz de paridade, relatório GO/NO-GO. Não declarar H47 concluída antes da aprovação humana e evidências. Não modificar VPS ou banco oficial durante desenvolvimento.
