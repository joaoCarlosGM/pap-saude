# Sanitização e preservação

Base b622ba7 → inventário 19dcb67 → código 622c367. Consulte refs.csv, rotas.csv e PAP.patch no pacote. Não houve mudança remota. Para reproduzir no checkout com histórico completo, executar da raiz

```bash
git diff --name-status b622ba7 622c367
git grep -nE 'lib/meows|evaluateMeowsDraft|validateMeasures' 622c367 -- src scripts
git diff --exit-code b622ba7 622c367 -- prisma src/server/meows
git diff --check b622ba7 622c367
```

- src/lib/meows.ts devolvia zero sem constituir motor válido. Sem importador operacional identificado. Removido, com typecheck e build posteriores. A validação de entrada da Vitrine permanece.
- button.tsx, useReducedMotion.ts e demo/motion.ts da Vitrine passam a reutilizar implementações existentes. Mantidos caminhos de importação e a separação visual. A comparação de painéis não cobre todos os consumidores.
- A matriz demonstrativa foi retirada do caminho de cálculo. A API legada de simulação fica bloqueada no proxy. Não apagar handlers ou adaptadores privados até provar ausência de consumidores diretos e substituir todos os fluxos persistentes.
- Mantidos lockfiles, migrations e contratos históricos. Não há evidência suficiente para retirar dependências dinâmicas ou atualizar Prisma à força. Auditorias no relatório 04. Busca nas linhas adicionadas do código por cabeçalhos de chave privada e prefixos GitHub, AWS e Stripe sem ocorrência. Não equivale a scan de histórico ou imagem.

## Decisão proposta ao mantenedor

Revisar feature/r03-estabilizacao separadamente sobre o SHA da PR 8. Preservar PROD (default observado), develop e prod distintos. Os dois commits exclusivos de prod tratam de publicação legada. Não transportar gatilhos. Designar uma única branch canônica após revisão da árvore de integração, proteger com revisão humana, CI obrigatório, proibição de force-push e exclusão, permissões mínimas e ambientes de publicação separados. Antes de mudar default, reconciliar PRs abertos, tags e referências de automação. Arquivar somente com autorização, backup completo verificado em clone limpo e tabela nome → SHA → ref de recuperação. O bundle incremental desta entrega não é esse backup. Não excluir H46, H47 ou evidências.
