# S0 • 27/12/2026 UTC

PR 8 Rev.03 b622ba720e6afc548485d596fdc2b28759ab08a8, base f70c3a8 (#7). Branche filha feature/r03-estabilizacao. Os oito arquivos da PR são documentais. A árvore src/prisma inicial corresponde à H47 8e2ca3f, 34 commits e 78 arquivos de delta desde H46 27795b3. Segundo o inventário do operador, H46 está ativa com digest sha256:e98d07f2439023f343b420043d10c62ba93f9db8a8eaaa0842ff51d2facb1e6f. O CI anterior da H47 não publicou a candidata. Sem inspeção da VPS ou WSL pessoal. O 8/12 de paridade histórico não vale para esta revisão.

[Inventário de 51 refs](refs.csv) com ancestral, contagens, diff e exclusivos em relação à PR. PROD e develop são ancestrais. prod tem 4089621 e 043a31e exclusivos relativos ao build e pipeline legado. Não incorporar gatilhos de publicação. [Entradas](rotas.csv) com dependências diretas. 700 arquivos em src, 65.214 linhas TS/TSX inicialmente.

## Plano de integração antes da edição

| Fluxo | Caminho inicial e divergência | Decisão e risco |
|---|---|---|
| IAM e gestão | Admin → sessão, perfil efetivo, Prisma | Preservar autenticação, papéis, MFA e escopos. Sem acesso implícito do Admin. |
| Atendimento | (dashboard) → Clinical API → Prisma. (showcase) → SectionView → DemoProvider → showcase-state → PostgreSQL H47 ou memória | Convergir o laboratório para a superfície completa H47, sem acesso à base operacional. Proteger histórico Prisma. Não migrar prontuários entre bancos. |
| Sinais | Motor servidor draft e matriz distinta em lib/demo/meows | Remover a pontuação demonstrativa. Usar evaluateMeowsDraft no servidor, mantendo regras intactas e resultado bloqueado. Não reconstruir histórico. |
| Agenda, arquivos e identificação | Registro, chart, cards e documents da H47 | Verificar escrita, geração, escopo, reinício, autorização de PDF. A carteirinha é da Clínica. |
| Cursos | LMS real e placeholder comercial | Reusar somente recursos autorizados pelo IAM. Risco de exposição de materiais e progresso de usuário. |
| Release | H46 ativa e H47 candidata sem digest publicado | Estender verificação de identidade sem ativar publicação. Reversão por digest anterior com backup validado e compatibilidade de esquema. |

O mandante excluiu adequação 5C, PAP Gest e implantação. Sem alteração clínica ou comercial online.
