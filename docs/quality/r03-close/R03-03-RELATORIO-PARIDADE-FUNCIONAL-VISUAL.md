# R03-03-RELATORIO-PARIDADE-FUNCIONAL-VISUAL

Rev. 01 · 27/12/2026 UTC · Linux amd64, Node 24.22.3, npm 11.19.1, PostgreSQL 16, Chromium e CI Linux.

Referência 376947832e1eb33ae9b3bd65122895dc19b97ea3. [Alterações e arquivos](https://github.com/joaoCarlosGM/pap-saude/compare/376947832e1eb33ae9b3bd65122895dc19b97ea3...38dc67457da326c4ce31cb4d7b53088e252635e5). Código de referência ao final dos ensaios 38dc67457da326c4ce31cb4d7b53088e252635e5. Método de confronto entre código, [casos sintéticos](MATRIZ-HOMOLOGACAO.csv) e [CI](https://github.com/joaoCarlosGM/pap-saude/actions/runs/52171867188/job/161330829264). Os ensaios locais ocorreram ao longo dos commits e não equivalem a uma reexecução integral no HEAD.

Comparar registro e navegação em Chromium. tests/stability/browser.ts (b496775) percorreu cinco etapas em dois contextos com sessões de fixture em 1440, 768 e 375 px. Nas seis jornadas F1 rejeitou 37.55, aceitou 37.5 e retornou HTTP 200. Após recarga, política 1.0-draft, POLICY_UNRESOLVED e score nulo. Outras 54 visitas cobriram nove telas. Dos 36 pares PNG, 34 idênticos. Em Atendimento desktop e tablet houve diferença de 76 pixels associada à hora 13h46/13h47, inspecionada no tablet. Contagens de controles iguais. Tab e contraste axe não cobrem acessibilidade integral.

Os 72 PNG e seis extratos de trace foram recuperados no pacote privado R03-CLOSE.zip. Conferir hashes em evidencias/screenshots. Repetir com login pareado e dados equivalentes, verificar certificados, estados vazios, erros e divergência de cursos. No CI a asserção de ausência de pageerror falhou em tests/commercial-beta/showcase.spec.ts linhas 11 e 118. O teste compara duas sessões comerciais e não comprova paridade institucional.

**Aceite R03.3 — FAIL**
