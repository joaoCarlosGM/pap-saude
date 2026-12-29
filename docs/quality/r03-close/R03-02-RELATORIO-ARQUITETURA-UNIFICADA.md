# R03-02-RELATORIO-ARQUITETURA-UNIFICADA

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Verificar compartilhamento e isolamento. Em ceb8f9b, clinical-workspace.ts resolve a UBS ativa única com perfil e MFA via Prisma. showcase-state.ts distingue escopo e autor, vincula repetição ao autor e recusa reset profissional. scripts/stability/002-workspace-audit.sql registra revisões por trigger sem escrita direta pelo runtime. Observadas 40 e 41 revisões com 13 atores por contexto. Registros individuais históricos preservados sem conversão. Em d28ea86 a agenda e a linha do tempo passam a usar eventos persistentes no modo durável.

```mermaid
C4Container
Person(user,"Usuário")
System_Boundary(pap,"PAP Saúde"){
Container(web,"Interface","React")
Container(api,"Serviços","Next.js")
ContainerDb(iam,"Institucional e IAM","Prisma / PostgreSQL")
ContainerDb(com,"Comercial","PostgreSQL sintético")
ContainerDb(pro,"Profissional H47","PostgreSQL sintético")
}
Rel(user,web,"Opera")
Rel(web,api,"HTTPS")
Rel(api,iam,"Perfil e clínica institucional")
Rel(api,com,"Escopo comercial")
Rel(api,pro,"Escopo UBS do laboratório")
```

```mermaid
sequenceDiagram
participant UI
participant API
participant IAM
participant PG
UI->>API: comando e revisão
API->>IAM: sessão, MFA, perfil e unidade
alt autorizado
API->>PG: gravar no contexto resolvido
PG->>PG: registrar revisão por trigger
PG-->>API: estado
API-->>UI: resposta
else sem escopo
API-->>UI: negar
end
```

|Componente|Serviço|Rota|
|---|---|---|
|AgendaPanel e usePatientAppointments|showcase-state|/api/showcase-state|
|NoticeInbox e IntegratedTimeline|eventos do workspace|/api/showcase-state|
|Registro|clinical-workspace e estado H47|/vitrine/registro|
|Clínica institucional|Prisma|/api/clinical|

O contrato tests/helpers/workspace-contract.ts passou nas integrações sintéticas. A API institucional ficou bloqueada no laboratório. Ainda é preciso convergir os repositórios e provar a migração de escopos sem exposição cruzada. MEOWS preservado.

**Aceite R03.2 — FAIL**

## Revisão 02 · 28/12/2026 · P01 e P02 · NO-GO

Complemento local a cd1f861. [Evidências por revisão](evidencias/tests/p01-p02-regressao.csv) e [método](R03-06-RELATORIO-TESTES-E-REGRESSAO.md). Os contratos anteriores permanecem históricos.

```mermaid
sequenceDiagram
  participant U as Profissional ou comercial
  participant API as API showcase-state
  participant IAM as Prisma IAM
  participant S as PostgreSQL sintético
  U->>API: POST com sessão e origem
  API->>IAM: Validar sessão e contexto
  API->>API: Ler corpo limitado
  API->>IAM: Revalidar sujeito, MFA e permissões sob bloqueio
  API->>S: Gravar no escopo derivado pelo servidor
  S-->>API: Confirmar transação com auditoria
  API->>IAM: Liberar bloqueios
  API-->>U: Responder
```

813ef48 protege leitura, comandos, cartão e documento com bloqueios compartilhados de sessão, usuário, fatores, vínculos e concessões. A unidade clínica inclui seus ancestrais. A recusa de revogação concorrente foi observada para suspensão de vínculo. Transações em bancos distintos ainda não têm confirmação atômica distribuída. Queda de conexão e inclusão simultânea de novo vínculo exigem provas próprias.

cf0943a exige seleção institucional explícita nos novos atendimentos. O pré-validador e o servidor deixaram de presumir ALERT. A API interpreta descrições antigas somente ao ler o histórico ou reproduzir uma operação já registrada. Nenhuma pontuação clínica foi liberada. O estado JSON do fluxo sintético e as tabelas Prisma institucionais permanecem distintos. Ainda faltam um repositório único, a troca de UBS e a representação sem perda de detalhes obstétricos.

d8e9c2b atualiza apenas o seed R03 local identificado por auditoria, contas sintéticas e escopo ativo. Uma concessão anterior registrada impede recriação após revogação. O LMS usa os serviços institucionais de publicação, matrícula, progresso, avaliação e certificado sintético. A nova verificação de logout usa login por senha e MFA por código de recuperação. Falta homologação no navegador da revisão consolidada.

### R32 · d5b491e e 561b911 · 28/12/2026

A lacuna de troca de unidade descrita acima foi tratada no laboratório local. O servidor exige escolha explícita entre vínculos profissionais ativos quando há várias UBS. A seleção é registrada por sessão em evento CLINICAL_UNIT_SELECTED. Uma sessão nova não herda a escolha. Cada leitura ou escrita revalida a autorização e o escopo. Suspender o vínculo escolhido exige nova escolha, sem redirecionar comandos para outra UBS. O mesmo profissional voltou ao estado anterior sem perda. O perfil comercial não pode selecionar uma UBS. A página de escolha e a ação de servidor exigem o ambiente sintético isolado. Não existe autorização para ativação em produção.

O estoque sintético continua em JSON e o institucional em Prisma. O controle de escopo não elimina essa divergência. Restam testes de concorrência entre várias abas e sessões durante revogação de acesso e mudanças de UBS.

## P01 · revisão incremental de 28/12/2026 · NO-GO

Base f724539. Implementações 33a049d e c99a1c5 em Linux com PostgreSQL local descartável. Escopo limitado ao cadastro e à consulta obstétrica. A lista exata de arquivos é reproduzível com `git diff --name-only f724539 c99a1c5`.

A API institucional e o adaptador de laboratório passam pelo validador de registro e pelo repositório Prisma em `src/server/registration-repository.ts`. O primeiro conserva a transação institucional. O segundo usa exclusivamente o banco sintético selecionado pelo servidor. A identificação do paciente cadastrado é reidratada por vínculo ativo. Atendimento, sinais vitais, observações e novas notas SOAP de consultas relacionais têm linhas próprias. A consulta mantém o texto de origem, estado da política e versão do protocolo. Nenhuma política clínica foi liberada.

```mermaid
sequenceDiagram
  participant A as API do laboratório
  participant I as IAM
  participant S as Banco sintético do contexto
  A->>I: Validar sessão, MFA, perfil e unidade, manter travas
  A->>S: Abrir transação, definir escopo e travar workspace
  A->>S: Validar geração e operação, inserir grafo e revisão
  A->>I: Revalidar sessão dentro da transação IAM
  alt Sessão válida
    A->>S: Commit local
    A->>I: Encerrar transação IAM
  else Falha antes do commit
    A->>S: Rollback local
  end
```

As políticas de linha e chaves compostas vinculam escopo, geração e registro. O perfil comercial permanece separado por usuário. No laboratório profissional a chave de compartilhamento é a UBS. A revalidação usa o contexto assíncrono da rota. Um chamador interno direto não recebe automaticamente essa proteção. Não existe commit distribuído. Uma queda após a última verificação pode deixar a gravação sintética confirmada sem resposta. Reconciliar pelo identificador original da operação antes de repetir. A prova de falha injetada não esgota as corridas de revogação.

### Decisões para revisão clínica · PENDING CTO APPROVAL

| Campo | Persistência | Decisão humana pendente |
|---|---|---|
| Movimentação | Presente, reduzida, ausente e não avaliada em detalhe. Booleano legado separado | Confirmar vocabulário e distinção entre reduzida e ausente |
| Sangramento | Ausente, leve, moderado, intenso ou não avaliado. Booleano não gera intensidade | Validar definições e aplicabilidade |
| Edema | Ausência explícita e graus de 1+ a 4+ conservam a grafia original. Branco e não avaliado permanecem distintos | Confirmar escalas e localização. NONE antigo pode refletir o padrão anterior |
| Consciência | Seleção institucional explícita nos novos registros. Descrições antigas sem conversão | Validar apresentação retrospectiva sem equivalências inferidas |

A migration 37 mantém as linhas prévias em v1 LEGACY e separa novas observações v2 por origem. A compatibilidade da assinatura antiga serve apenas para repetição de operações já concluídas. Nenhuma alteração no motor científico. Revisão clínica ainda não realizada.

**Limites de aceite** — O workspace ainda guarda extensões do formulário, projeções do perfil e eventos de prontuário e agenda em JSON. Registros históricos continuam legíveis no formato anterior. O esquema sintético tem DDL próprio, sem equivalência integral de todos os módulos e vínculos institucionais. Faltam a convergência dessas operações, o ensaio de repetição com assinatura v1 real em base descartável e a prova integral de revogação concorrente. G02 permanece aberto.

## P01 · atualização de persistência em 28/12/2026 · ef1dc7a

Linux local, dados exclusivamente sintéticos. Referência publicada 921bbaf. [Decisões pendentes da equipe clínica](P01-DECISOES-OBSTETRICAS.md) e [provas dirigidas](evidencias/tests/p01-longitudinal.json).

| Fluxo da API /api/showcase-state | Implementação compartilhada entre os contextos do laboratório | Limite de leitura |
|---|---|---|
| Perfil | workspace-longitudinal.ts → professional_profiles | Escopo, geração e identificador derivado do profissional. Nomes de município e unidade são rótulos sem efeito no IAM |
| Agenda e prontuário | appendShowcaseChart → chart_versions | Versões crescentes por entidade, sem sobrepor alterações concorrentes |
| Cadastro e atendimento | registration-repository.ts e workspace-records.ts → patient_versions e encounter_extensions | Identificação via vínculo ativo. A projeção do paciente usa campos relacionais tipados |
| SOAP | encounter_notes | Referência única à consulta corrente ou a ID histórico conferido por trigger |

O SQL 004 exige o banco sintético indicado pelo contrato. O runtime recebe SELECT e INSERT sob políticas de linha. A autoridade IAM e as travas continuam no banco de identidade. A atualização de versão do workspace, a escrita clínica e o registro de revisão do laboratório compartilham a transação sintética. Não existe atomicidade distribuída. A falha entre commits permanece um risco.

As extensões novas não gravam conteúdo em supplement. A coluna histórica mantém o objeto vazio para novos vínculos. A ordenação de referências, a base de demonstração, os registros legados, o controle de operações e os cartões anteriores continuam no workspace. As consultas históricas aceitam anotações relacionais sem sobrescrever o original. A migração não apaga nem reclassifica o acervo. Objetos JSON na fronteira da consulta SQL transportam valores para colunas nomeadas e tipos compostos do PostgreSQL.

**Alcance da comparação.** O teste schema-parity confrontou campos, índices, constraints e políticas de 12 tabelas entre os dois bancos sintéticos. Comparou nome, tipo e nulabilidade de 81 colunas em seis tabelas com o esquema institucional descartável. Não verificou igualdade de todos os tipos compostos, triggers e vínculos de produção. As extensões de laboratório ainda usam DDL próprio e SQL pela transação Prisma. A API institucional não recebeu contratos completos de perfil, agenda e prontuário equivalentes nesta revisão. G02 segue em aberto.

## P01 · 29/12/2026 · 88c86fb

O repositório comum passou a validar data, queixa, vínculo e consistência da gestação antes da inserção. O fluxo institucional continua com validação da organização e transições auditadas. O modo sintético, de inserção única, exige a transação vinculada à geração, banco, papel e escopo da unidade. O teste rejeitou conclusão sintética no banco institucional descartável, gestação de outra paciente e consulta anterior à DUM sem alterar o grafo. [Provas](evidencias/tests/p01-integridade-upgrade.json). A equivalência completa das demais rotas e da persistência de extensões permanece aberta.
