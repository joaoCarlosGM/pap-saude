# H47-A — inventário e fronteiras de implantação

Em 8 de dezembro de 2026, comparamos as 46 branches e a tag anotada do GitHub com o HEAD inicial H47 `13714c85d4f9004d71a1d3a4b90c13c88d47cbf8` (árvore `7fb2019ea3b74c85e38a55acb63fac62c68b777a`). O [inventário por referência](git-inventory.json) registra o objeto remoto, commit, merge-bases, contagem bilateral, commits exclusivos, resumo do diff entre pontas e arquivos alterados desde a base comum exclusiva. O snapshot é reproduzível com `git ls-remote --heads --tags origin`, `git merge-base --all`, `git rev-list --left-right --count A...B`, `git log --format=%H A..B` e `git diff --shortstat A B`.

| Referência | SHA observado | Exclusivos H47 / ref | Decisão de reconciliação |
|---|---|---:|---|
| PROD (default GitHub) | `00f45629f4c9e0ddd5239e44a92e13b8b54f14ea` | 332 / 0 | Ancestral. Preservar como referência, sem mover default. |
| develop | `8ed7c14e063c025a52722b959b08fe7c99cf0818` | 222 / 0 | Ancestral. Preservar. |
| prod | `40896212cb01e35fb6b204f6226b8d28ba1f6d1b` | 322 / 2 | Preservar. O workflow legado depende da referência. |
| H46 | `27795b3e88d51b2858f5f9d91b2fe646489c3bcd` | 20 / 0 | Baseline recuperável da publicação Comercial. |

Os dois commits exclusivos de `prod` são `043a31e` e `4089621`. O diff sem diferenças de formatação contém seis caminhos. Layout raiz troca o tipo de props, Sidebar e exames removem imports, cabeçalho remove helper de apresentação sem uso, e o MEOWS acrescenta `void data`. A calculadora muda a inicialização da DUM de reabertura do modal para inicialização do estado. A diferença é comportamental e precisa de avaliação de aceite antes de qualquer reaproveitamento. O MEOWS da branch não deve ser promovido por reconciliação. As demais referências divergentes continuam preservadas. A maior ramificação exclusiva é `feature/prod-vitrine-ui-refresh`, com 19 commits e 202 caminhos desde a base comum. O inventário classifica oito refs com commits exclusivos e enumera os SHAs para revisão semântica antes de arquivamento.

## CI, entrega e SSH

- `ci.yml` aciona publicação e deploy legado em pushes para `prod`. O job histórico `111003592964` concluiu no commit `4089621`, com ambiente `production`. O código de deploy usa `known_hosts` fixado, `StrictHostKeyChecking=yes`, `BatchMode=yes` e `IdentitiesOnly=yes`. O comando remoto chama `sudo -n /opt/pap-saude/scripts/deploy.sh` com SHA e pertence ao serviço legado. [Execução histórica](https://github.com/joaoCarlosGM/pap-saude/actions/runs/37056062406)
- H46 constrói, verifica e publica três imagens no GHCR sem etapa SSH. O workflow histórico final passou para o SHA H46 observado. Reaproveitar os gates e o empacotamento, com identidade H47 e destino isolado. [Execução H46](https://github.com/joaoCarlosGM/pap-saude/actions/runs/47901199753)
- `deploy/admin-beta/` contém Compose privado, entrypoint, Nginx, ACL, manifest de migrations e ferramentas de verificação. `scripts/admin-beta/` contém preparação, build, scan e publicação. A evidência histórica não atesta o estado atual do host ou do wrapper.
- **Inventário atual da VPS: BLOCKED, operador.** A missão atribui a leitura do host ao operador. Registrar owner/permissões, redes, volumes, Compose, rotas Nginx, TLS, firewall e escopo SSH/sudo sem valores de segredos. A evidência é pré-requisito para um plano de promoção real. Nenhuma conexão à VPS foi realizada.
