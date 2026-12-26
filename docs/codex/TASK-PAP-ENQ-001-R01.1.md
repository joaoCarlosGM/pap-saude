# TASK-PAP-ENQ-001-R01.1 — Complementação e revisão da consulta de enquadramento

**Projeto:** PAP Saúde — Beta 1  
**Fase:** R01.1 (continuação de R01)  
**Revisão da tarefa:** 00 — 26/12/2026  
**Executor:** Codex  
**Dependência:** PR #6, `docs/codex/TASK-PAP-ENQ-001.md` Rev. 01  
**Status:** proposta para revisão humana; não autoriza envio, peticionamento ou implantação.

## 1. Objetivo e escopo

Reutilizar integralmente o pacote R01 já produzido e gerar uma **Rev. 02** do memorial PAP-ENQ-001, da ficha oficial preenchida e do texto para eventual Fale Conosco. A pergunta é se as funções da Beta 1 são ou não SaMD, e, se forem, quais funções, regra, classe e regime se aplicam. Não produzir o dossiê de regularização, não predeterminar a resposta e não começar a regularização. Esta é somente preparação documental para decisão posterior do operador.

A entrega R01 continha sete páginas A4, LaTeX, evidências, pendências, mapa de preenchimento e minuta de consulta. Não havia ficha oficial preenchida, capturas reais da versão candidata nem aprovação humana. R01.1 fecha as lacunas que as fontes e a auditoria permitem fechar, mantendo o restante explicitamente pendente.

## 2. Restrições invioláveis

- **PROIBIDO enviar, transmitir, preencher formulário eletrônico ao vivo, protocolar, peticionar, encaminhar e-mail, solicitar reunião, pagar taxa, assinar ou fazer qualquer operação de submissão na Anvisa.** Nem mesmo teste ou rascunho em ambiente externo. O texto e a ficha serão arquivos locais, para o operador decidir depois.
- Permitida apenas leitura de referências públicas, se necessária. Priorizar fontes locais do pacote; não depender de downloads externos para as fontes já fornecidas. Não clicar em links de submissão, fazer login ou criar protocolo.
- Não modificar código, dependências, bancos, migrations, configuração, flags, infraestrutura ou releases. Nenhum deploy, push/merge dos resultados, promoção de H47, acesso a produção ou dados de pacientes. Não enviar arquivos a terceiros; não utilizar serviço de conversão externo.
- Repositório público: **apenas esta tarefa e documentação de instruções genérica** podem estar no GitHub. Pacote de entrada e resultados, fichas, dados institucionais, imagens e evidências devem ficar fora do checkout público, em diretório privado de artefatos da sessão. Nunca incluir ZIP ou saídas no PR.
- Não inventar identificação, atos de autorização, assinatura, validação clínica, bibliografia, exemplos de telas, logs, resultado de teste ou fonte normativa. Não inferir que transparência/controle humano garanta isenção. Não produzir parecer clínico.
- Preservar R01 intocada; trabalhar em cópia Rev. 02. Não alterar arquivos históricos ou trabalhar em branch de produção. Ler AGENTS.md e governança H47.

## 3. Entradas privadas — verificação obrigatória antes de executar

O operador fornecerá em anexo o arquivo `PAP-ENQ-001-R01.1-INSUMOS.zip`. Extrair fora do repositório. Ler o inventário `LEIA-ME.md` e verificar `SHA256SUMS.txt` (se disponível) antes de editar. O pacote inclui:
- Manual GQUIP 2025 v1.3 completo, 216 páginas, enviado pelo operador;
- Perguntas & Respostas – Regularização de SaMD, versão 02, 165 páginas, publicação de 24/12/2026;
- Ficha de Enquadramento v.2 DOCX original, baixada da Anvisa;
- fontes/links da RDC 657/2022 e 751/2022 e orientação de canal; conferir originais offline quando presentes;
- ZIP original R01, com PDF/TeX, EVIDENCIAS.md, PENDENCIAS.md, mapa e texto;
- tarefa R01 Rev. 01, roadmap Rev. 02 e versões históricas; são contexto do projeto, não base legal;
- declarações institucionais do operador e evidência de orientação recebida, de uso restrito.

Se um arquivo obrigatório não estiver acessível, procurar o anexo na sessão e pedir ao operador apenas o item ausente; não substituir ficha original por formulário inventado. Registrar nome, tamanho, versão, origem e hash. Não alegar leitura de material não inspecionado. Evitar duplicar imagens de páginas do manual porque o PDF integral está presente.

## 4. Referências primárias e leitura direcionada

1. RDC 657/2022: art. 1º (escopo e exclusões), definição pertinente e art. 19 (consulta de enquadramento). Verificar vigência/alterações no texto oficial.
2. RDC 751/2022: enquadramento/classificação; Regra 11 apenas após estabelecer hipótese de SaMD. Considerar finalidade, gravidade/impacto das decisões e monitoramento; não concluir classe por mera entrada manual ou supervisão.
3. Manual GQUIP v1.3: capítulos de notificação/registro SaMD, critérios, exemplos, referências e fluxo de documentos; citar página impressa e página PDF quando divergirem. Conferir compatibilidade com normas e orientações mais recentes.
4. P&R v02: Seção 1, Tema 5, especialmente questão 5.1 (transparência/protocolo); Tema 2–4 e Tema 9 (enquadramento), conforme pertinentes. Seção de regularização, questão 4.1 (ficha, plataforma e entradas/saídas), e orientação subsequente sobre consulta. Ler fonte integral da seção pertinente, citar questão e página. Tratar P&R como orientação, não norma vinculante.
5. Confrontar os cinco critérios de transparência da questão 5.1 com o que o profissional realmente vê: etapas, resultados intermediários, referência bibliográfica, acesso à fonte original e base científica consolidada. Verificar separadamente operação e Vitrine. A presença de uma tabela interna ou de um aviso de supervisão não basta. Não inventar protocolo clínico ou declarar isenção.
6. Ficha oficial v.2: preservar layout e todos os campos, versão original intocada. Preencher cópia com o que estiver comprovado; identificar campos indeterminados ou de responsabilidade institucional/clínica. Incluir plataforma genérica, fluxos, entrada/saída, indicação, módulos, limites e demais itens aplicáveis no campo correspondente. Não preencher assinatura, poderes ou campo obrigatório com suposição.
7. Canal público Fale Conosco: a consulta técnica é distinta do peticionamento; Art. 19 e P&R orientam uso da ficha. Não confundir requisitos de acesso a processo com os de consulta técnica; não supor que AFE/licença seja pré-requisito para uma pergunta. Não fazer chamada externa de submissão; apenas preparar arquivo local.

Links oficiais para verificação, não para envio:
- https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-publica-nova-versao-de-perguntas-e-respostas-sobre-software-como-dispositivo-medico
- https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/produtos-para-a-saude/manuais/p-r-software.pdf
- https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/produtos-para-a-saude/formularios-1/ficha-de-enquadramento-v-2.docx
- https://www.gov.br/anvisa/pt-br/canais_atendimento/formulario-eletronico

## 5. Baseline e rastreabilidade técnica

A referência auditada na R01 foi H47 `8e2ca3ff26297c07580d57432ed10d8a51e7d2d9` e não o checkout genérico usado pelo executor. H47 permanece NO-GO; nenhuma autorização clínica. H46 histórica não é automaticamente oferta atual. Confirmar com o CTO (ou deixar pendente) o artefato, commit, ambiente, módulos efetivamente comercializados e configuração da oferta; registrar baseline provisória se não houver confirmação.

Preservar a investigação E1–E10 da R01 e conferir as evidências na base exata. Em particular:
- MEOWS operacional: pontos parciais, estados incompleto/política pendente, total e alerta nulos na referência H47; avisos visíveis, falta de matriz e fonte na interface. Não extrapolar para instalações não verificadas.
- Vitrine demonstrativa: cálculo total, categorias de alerta, divergências de regra/validação e dados sintéticos. Separar sempre os cenários. Não usar dados ou telas demo como evidência clínica operacional.
- Confrontar a alegação pública de classificação de risco e intervenção com as capacidades verificadas. Documentar inconsistência, não alterá-la nesta tarefa.
- Completar matriz de transparência e finalidade por módulo, incluindo alergias, registro, cursos/PAP Capacita, protocolos, calculadoras gestacionais, chat/IA, histórico, prioridades e interfaces de integração.
- Distinguir testes isolados relatados (20/20 na R01, com substituição do enum Prisma e transpilação em memória) de testes integrados, validação clínica ou homologação de release. Reexecutar somente se ambiente isolado seguro já estiver disponível e registrar método/resultados. É proibido promover candidato ou usar dados reais.
- Se houver ambiente local isolado autorizado, gerar capturas sintéticas reais do fluxo operacional, entrada, resultado, erro, histórico/avisos, e da Vitrine exclusivamente como demonstração separada; registrar perfil, commit e origem. Se não houver, marcar bloqueio, não criar telas fictícias. Não instalar dependências da aplicação nem conectar produção.
- Revisar diferenças de temperatura, oxigenação, consciência, pressão, estados ausentes e alertas demonstrativos apenas como inconsistências de implementação. Separar pendências que impedem **descrição fiel para consulta** das que impedem implantação clínica, sem exigir resolver toda a engenharia para fazer uma pergunta.

## 6. Documentação institucional e aprovações

Usar o arquivo privado de declarações institucionais como ponto de partida. Não converter declaração em comprovação. Conferir razão social/CNPJ, CNAEs, representante, papel da empresa, fabricante legal, titularidade/licenciamento, endereço, contato institucional e RT/designação quando houver fonte. Não exigir documentação que o canal não peça como se fosse condição legal de consulta. Distinguir pendência interna de requisito legal e pendência para implantação. Não incluir personalização desnecessária ou comprovantes restritos no memorial externo.

Preparar quadro de aprovação para CTO (baseline e descrição técnica), clínica (descrição da finalidade, fluxo, população, critérios e riscos; não validação fictícia), representante da empresa (identidade, poderes e autorização de eventual consulta) e revisão regulatória se necessária. Nenhuma aprovação presume assinatura, registro ou licença. Não marcar aprovado automaticamente.

## 7. Entregáveis obrigatórios — todos em pasta privada

```text
PAP-ENQ-001-Rev02/
├── PAP-ENQ-001.tex
├── PAP-ENQ-001.pdf
├── FICHA-ENQUADRAMENTO-ANVISA.docx
├── FICHA-ENQUADRAMENTO-ANVISA.pdf  # cópia para revisão, se converter com fidelidade
├── TEXTO-FALE-CONOSCO.md
├── EVIDENCIAS.md
├── MATRIZ-TRANSPARENCIA.md
├── PENDENCIAS.md
├── CHECKLIST-REVISAO-E-APROVACAO.md
├── FONTES.md
├── CHANGELOG-REV02.md
├── README.md
└── assets/                         # somente capturas autorizadas, sintéticas
```

O memorial permanece consolidado, meta de 6–10 páginas, com identificação, finalidade, inventário, arquitetura, MEOWS, entradas/processamento/saídas, fluxo profissional, interface, escopo Beta 1 e perguntas claras. Manter diagramas TikZ, legibilidade, links de fontes e distinção de cenário. Acrescentar síntese normativa fundamentada e matriz de transparência resumida no memorial; deixar detalhes internos na matriz. Referenciar artigo, regra, questão, seção/página e edição, apontar se fonte foi conferida. Não sustentar conclusão definitiva nem declarar produto aprovado. Não incluir dados reais.

A ficha deve ser preenchida a partir do DOCX original, preservando campos; produzir revisão visual página a página do PDF e, se convertível, da ficha. Caso um campo não possa ser preenchido, indicar lacuna no checklist e no campo quando o formato admitir. O texto de consulta deve ser consistente com os anexos reais, sem afirmar que foi enviado. Não inserir deferimento, nº de registro ou protocolo.

Entregar um ZIP privado com as saídas e uma lista **separada** do que seria eventualmente anexado (memorial PDF e ficha oficial no formato admitido, após aprovação). Não incluir o pacote inteiro de insumos ou evidências internas em anexo externo. A autorização de envio permanece explicitamente **PENDENTE** em todos os outputs; somente operador pode decidir futuramente.

## 8. Critérios de aceite e relatório final

- [ ] Pacote de insumos aberto e referências reais conferidas, com versões/páginas.
- [ ] R01 preservada; Rev. 02 comparada, 10 seções mantidas, mudanças documentadas.
- [ ] Ficha oficial preenchida em minuta, lacunas identificadas, original preservado.
- [ ] Matriz de transparência auditada, distinção operação/Vitrine, sem conclusão automática de não SaMD.
- [ ] Baseline e divergência da publicidade claramente qualificadas.
- [ ] Capturas sintéticas verificáveis ou bloqueio justificado, sem falsas evidências.
- [ ] PDF compilado e revisado visualmente em todas as páginas; DOCX conferido.
- [ ] Aprovações humanas e institucionais pendentes explicitadas; nenhum envio realizado.
- [ ] Diff sem alterações funcionais; nenhum push/merge, deploy, peticionamento, comunicação ou publicação dos resultados.

Ao finalizar, fornecer caminho do ZIP privado, lista dos documentos, fontes verificadas, diferenças da R01, pendências realmente impeditivas de envio e pendências de implantação, resultado da compilação, testes executados/não executados, e recomendação documental de GO/GO condicionado/NO-GO **para revisão pelo operador**. Não autorizar nem iniciar envio por qualquer meio. Se restarem bloqueios, não escondê-los; completar tudo o que for possível sem inventar informação.
