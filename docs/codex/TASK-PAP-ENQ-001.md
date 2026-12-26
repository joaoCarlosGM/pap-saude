# TASK-PAP-ENQ-001 — Memorial Descritivo para Consulta de Enquadramento Sanitário

**Projeto:** PAP Saúde — Beta 1  
**Revisão da tarefa:** 01 — 26/12/2026  
**Executor:** Codex  
**Natureza:** auditoria técnica e produção documental  
**Destinatário do memorial:** Anvisa — área técnica de dispositivos médicos (GQUIP/GGTPS)  
**Situação do memorial:** minuta para revisão humana

**Fase:** R01 — consulta de enquadramento, anterior a qualquer decisão de notificação/registro.

## 1. Objetivo

Gerar um memorial consolidado `PAP-ENQ-001.tex` e sua minuta PDF (quando houver compilador), autossuficiente quanto ao conteúdo e compilável no Overleaf, junto da ficha oficial de enquadramento preenchida em minuta e do texto para o Fale Conosco da Anvisa. O objetivo é obter orientação sobre enquadramento, não instruir petição de regularização nem solicitar autorização de implantação. Descrever fielmente o produto e, em particular, o MEOWS, permitindo avaliar se há SaMD, qual o escopo regulado e, se aplicável, a classe de risco e o regime de regularização. Não antecipar a conclusão da autoridade.

## 2. Restrições obrigatórias

- Não modificar código funcional, banco de dados, migrations, configurações de produção, permissões, dependências da aplicação ou releases.
- Não realizar deploy, peticionamento, envio de formulário, push ou merge sem autorização explícita.
- Preservar alterações locais preexistentes. Não executar reset, clean ou checkout destrutivo.
- Não inventar evidências, resultados de testes, referências, credenciais profissionais, parâmetros clínicos ou assinaturas.
- Não elaborar parecer clínico, validar limiares clínicos ou declarar eficácia clínica. Sinalizar pontos para revisão pela equipe clínica.
- Não incluir dados reais de pacientes, segredos, tokens, credenciais, endereços internos sensíveis ou dados pessoais desnecessários. Utilizar dados sintéticos em capturas.
- Não afirmar que a supervisão humana, a entrada manual ou o uso de uma escala publicada dispensam automaticamente a regularização.
- Não alterar a descrição de alertas para tornar o produto artificialmente gerencial. Relatar a implementação e a finalidade efetiva.
- Não produzir os demais documentos do programa regulatório nesta tarefa.

## 2.1 Baseline e confidencialidade

- Repositório de referência: `joaoCarlosGM/pap-saude`. Branch documental derivada de `feature/beta1-h47-unified-release-governance`, commit de referência `8e2ca3ff26297c07580d57432ed10d8a51e7d2d9`. H47 é candidata histórica, com NO-GO documentado em `docs/release/h47/GO-NO-GO.md`; não é release clínica aprovada. H46 publicada historicamente: `27795b3e88d51b2858f5f9d91b2fe646489c3bcd`. Não confundir branch documental, baseline auditada e artefato implantado. Confirmar com o CTO qual candidato representa a oferta pretendida; se incerto, trabalhar com a referência explicitamente provisória e impedir o envio até confirmação.
- Ler `AGENTS.md`, `docs/engineering/ENGINEERING-STANDARD.md` e `docs/codex/MISSAO-H47-UNIFIED-RELEASE.md` antes de trabalhar; preservar todas as restrições de governança. Não disparar workflows de publicação, não promover candidatos, não alterar regras de proteção.
- O repositório é público. Manter a documentação produzida para a consulta, ficha preenchida, evidências internas, capturas e dados institucionais em diretório **privado local fora do checkout**, com acesso limitado ao operador; não versionar nem anexar ao PR público. Se a execução for em ambiente remoto, usar apenas a pasta privada de artefatos da sessão; fornecer instruções para exportação. A tarefa Markdown é o único arquivo destinado ao PR público desta fase.
- Dados da empresa responsável serão fornecidos pelo operador no prompt privado; identificar razão social, CNPJ, CNAEs declarados, papel do estabelecimento, titularidade/fabricante legal, endereço, representante legal e RT. Distinguir declaração do operador de comprovação documental. Não inferir CNAE principal, licenças, AFE, habilitação ou poderes de assinatura. Ausência de documentos é pendência, não autorização implícita. Não inserir carteiras pessoais, assinaturas ou contatos particulares no repositório.

## 3. Auditoria inicial (somente leitura)

1. Identificar repositório, branch, commit HEAD, estado do working tree e versão candidata à consulta. O ambiente WSL historicamente utilizado é `~/projetos/pap-saude-p0-unified-rc`; confirmar o caminho real, sem presumir que seja a baseline atual.
2. Inventariar README, docs, especificações, ADRs, homologações, testes, código de domínio, rotas, interfaces, modelos de dados, configurações de flags e documentação de releases. Identificar documentos obsoletos ou contraditórios.
3. Localizar o fluxo operacional real do MEOWS: formulário, validação de entradas, algoritmo, limiares, persistência, alertas, histórico, permissões, confirmação profissional e comportamento em falhas.
4. Separar implementação existente, funcionalidade habilitada, demonstração sintética e funcionalidade futura. Verificar a delimitação pretendida da Beta 1 (sem IA clínica), inclusive no backend; não assumir que o bloqueio existe apenas porque está documentado.
5. Verificar se há aquisição automática, dispositivos conectados, monitoramento contínuo, análise de tendências, notificações assíncronas, recomendações de conduta, priorização, diagnóstico ou prescrição. Registrar o resultado de cada verificação e a evidência correspondente.
6. Identificar finalidade pretendida, usuários, população e ambientes de uso documentados. Quando a intenção do fabricante não estiver formalizada, indicar revisão necessária pelo CTO e pela equipe clínica.
7. Comparar ambiente operacional com a Vitrine Premium e PAP Capacita, se existentes. Não usar comportamento simulado como evidência do produto clínico real.
8. Registrar conflitos entre código, documentação, interface e escopo comercial. Não corrigi-los nesta tarefa.
9. Auditar transparência do MEOWS: verificar se o profissional vê, antes de decidir, os valores brutos, unidades, critérios individuais, pontos por parâmetro, composição do escore, limiares, lógica de disparo, metodologia e referência da escala. Distinguir informação acessível na interface, disponível apenas em código e ausente. Testar pontuações de fronteira e falhas com dados sintéticos, sem validar clinicamente os critérios; identificar se há interpretação automática além do cálculo e efeito dos alertas no fluxo. Registrar texto literal, localização, destinatário e ação resultante de cada alerta.
10. Auditar outras funções potencialmente clínicas (protocolos, interpretação de informações, prioridades, ferramentas, alertas e IA), mesmo se desabilitadas. Verificar flags no servidor, rotas, ACL, APIs e diferenças de perfil. A decisão do profissional não é prova de não enquadramento.
11. Para cada ponto fraco, registrar evidência, impacto regulatório/técnico potencial, proposta de melhoria e responsável pela validação. Classificar como impeditivo de consulta, impeditivo de implantação ou melhoria futura; não alterar o software nesta missão.

### 3.1 Fontes existentes para reaproveitamento

Localizar e conferir vigência na baseline selecionada; as referências a seguir são pontos de partida e podem não corresponder ao produto efetivamente ofertado:

- `docs/architecture/{SYSTEM-ARCHITECTURE,DATA-ARCHITECTURE,ARCHITECTURE-DECISIONS,APPLICATION-PARITY,ENVIRONMENT-CONTRACT}.md`;
- `docs/deployment/DEPLOYMENT-ARCHITECTURE.md`;
- `docs/release/2026-10-26/p0-remediation/{09-meows-operational-state,03-clinical-integrity,05-review-provenance,04-atomic-registration,07-integrated-validation}.md`;
- `docs/release/beta1-final-local/{INVENTARIO-FINAL,CHECKLIST-FUNCIONAL}.md`;
- `docs/release/beta1-immersive-ux-h38-h42/FLUXOGRAMAS-CONSTRUCAO-PROGRESSIVA.md`;
- `docs/release/beta1-hospital-pilot-h45/DOCUMENTOS-INSTITUCIONAIS-E-ACEITE.md`;
- `docs/integration/pap-id-protocols/PLANO-CLINICO-OFICIAL.md`;
- `docs/release/beta1-longitudinal-h23-h28/{MATRIZ-DADOS-E-ORIGENS,MATRIZ-PERSISTENCIA}.md`;
- `docs/governance/{GIT-GOVERNANCE,RELEASE-APPROVAL,IMMUTABLE-RELEASES}.md`;
- `docs/release/h47/{B-MATRIZ-NORMATIVA,GO-NO-GO}.md`.

Não tratar a mera existência de um documento como comprovação de implementação.

## 4. Referências regulatórias

Consultar, se disponíveis localmente ou em fontes oficiais:

- RDC Anvisa nº 657/2022 — regularização de SaMD;
- RDC Anvisa nº 751/2022 — classificação de risco, especialmente Regra 11;
- Manual para Regularização de Equipamento Médico e Software como Dispositivo Médico na Anvisa, GQUIP, versão 1.3 (2025), especialmente definição, identificação sanitária, arquitetura e Regra 11;
- Perguntas e respostas oficiais sobre a RDC 657/2022: **priorizar a segunda versão anunciada em 24/12/2026**, que substitui a de 2022 e aborda transparência do cálculo; usar a publicação oficial como ponto de acesso: https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-publica-nova-versao-de-perguntas-e-respostas-sobre-software-como-dispositivo-medico . Consultar o PDF vigente ali vinculado, especialmente enquadramento e calculadoras. Trata-se de orientação, não norma vinculante.
- Ficha oficial: https://www.gov.br/anvisa/pt-br/centraisdeconteudo/publicacoes/produtos-para-a-saude/formularios-1/ficha-de-enquadramento-v-2.docx . Confirmar se é a versão vigente e preservar integralmente o formulário original.
- Canal de consulta: https://www.gov.br/anvisa/pt-br/canais_atendimento/formulario-eletronico . Confirmar dados do canal, campos, anexos e limites na data do preparo; não presumir que consulta seja peticionamento ou que haja taxa; não submeter nada.

Verificar vigência, versão, página, artigo e URL antes de citar. Não inventar números de questões ou páginas. Se não houver acesso ao original, registrar a limitação no relatório de evidências e solicitar a fonte ao usuário. Distinguir enquadramento como dispositivo médico de classificação de risco: aplicar a Regra 11 somente se o enquadramento como SaMD for pertinente. Não reproduzir extensos trechos normativos.

## 5. Estrutura obrigatória do memorial

Meta editorial: 6–10 páginas A4, admitindo extensão justificada para preservar clareza e evidências. Utilizar linguagem técnica, neutra e concisa.

| Seção | Conteúdo mínimo |
|---|---|
| 1. Identificação | Nome, versão, finalidade da consulta, fabricante legal se confirmado, revisão, data e situação de minuta. |
| 2. Finalidade pretendida | Objetivo, população, usuários, ambiente, limites de uso e papel do profissional. Identificar afirmações pendentes de aprovação. |
| 3. Inventário funcional | Módulos gerenciais, documentais, educacionais e funções com possível finalidade médica. Estado de disponibilidade de cada módulo. |
| 4. Arquitetura funcional | Diagrama simplificado de componentes, interfaces, processamento, persistência e fronteiras funcionais. |
| 5. MEOWS | Descrição técnica do algoritmo, origem dos dados, critérios computacionais, resultados, alertas e limitações observadas. |
| 6. Entradas, processamento e saídas | Matriz de dados, unidades, validações, regras, resultados e destinatários. |
| 7. Fluxo profissional | Aferição, entrada, processamento, apresentação, avaliação humana e eventual conduta. Evidenciar se há ou não bloqueios ou ações automáticas. |
| 8. Interfaces | Capturas representativas e legendadas do ambiente correto, com dados sintéticos. |
| 9. Escopo Beta 1 | Funcionalidades incluídas, excluídas, futuras e mecanismos de segregação efetivamente comprovados. |
| 10. Consulta regulatória | Questionamentos objetivos à Anvisa e referências verificadas. |

### 5.1 Matriz funcional mínima

Para cada módulo, registrar: identificação, finalidade, entrada, processamento, saída, usuário, influência potencial sobre decisão clínica, disponibilidade na baseline e evidência. Não rotular definitivamente um módulo como não SaMD sem fundamentação.

### 5.2 Matriz MEOWS mínima

Registrar os parâmetros efetivamente implementados, unidades, origem manual/automática, validações, regras de pontuação, tratamento de dados ausentes ou inválidos, resultados, categorias e mensagens literais dos alertas. Distinguir cálculo matemático, interpretação de risco e recomendação de conduta. Identificar a versão da escala e a fonte clínica apenas quando comprovadas; marcar aprovação clínica pendente quando necessário. Explicitar transparência da metodologia e da fonte ao usuário, inclusive diferenças entre UI e código. Descrever limitações e pontos de atenção que possam alterar o enquadramento, sem induzir resposta de isenção.

### 5.3 Questionamentos à Anvisa

1. As funcionalidades gerenciais e documentais descritas estão sujeitas à regularização como dispositivo médico?
2. O cálculo automatizado do MEOWS, com as entradas, saídas e alertas efetivamente descritos, caracteriza SaMD?
3. Em caso positivo, quais critérios de classificação e qual regra são aplicáveis, considerando a finalidade e o fluxo de uso apresentados?
4. É possível delimitar a regularização ao módulo MEOWS, e quais condições de separação funcional seriam necessárias?
5. Existe procedimento formal para manifestação de enquadramento ou não enquadramento?
6. Quais informações ou documentos complementares são necessários para avaliar o caso?
7. Considerando a transparência do cálculo, o alerta e as saídas descritas, a função é somente calculadora de escala ou suporte à decisão clínica sujeito à regularização? Quais elementos são determinantes?
8. Se aplicável, indicar o regime pertinente (notificação ou registro), sem confundir a consulta com a regularização, e orientar sobre requisitos empresariais aplicáveis ao caso.

## 6. Diagramas e capturas

Produzir diagramas nativos em TikZ, editáveis, sem imagens externas para representar arquitetura ou fluxo. Incluir pelo menos:

- Diagrama de contexto e fronteiras dos módulos;
- Fluxograma de funcionamento do MEOWS, com distinção visual entre ações do profissional e do software;
- Fluxo de dados, mostrando entrada, processamento, saída e persistência.

Capturar, se possível, a interface real da baseline em ambiente local isolado e com dados sintéticos: entrada de sinais vitais, resultado MEOWS, alerta e histórico. Usar Playwright ou ferramenta já disponível no projeto, sem instalar dependências na aplicação nem acessar produção. Não simular telas inexistentes. Se não for possível executar o ambiente com segurança, registrar o bloqueio e deixar indicação explícita de captura pendente na minuta.

## 7. Padrão LaTeX e apresentação

- A4, português brasileiro, margens consistentes, tipografia legível, paleta institucional discreta extraída de ativos existentes e cabeçalho/rodapé com código, revisão e paginação.
- Utilizar pacotes comuns do Overleaf, compatíveis com pdfLaTeX ou indicar explicitamente outro motor necessário. Preferir `babel`, `geometry`, `booktabs`, `tabularx`, `longtable`, `graphicx`, `tikz`, `xcolor` e `hyperref` conforme necessidade.
- Evitar dependência de fontes locais, caminhos absolutos, shell-escape e serviços externos. Usar caminhos relativos para imagens.
- Não usar logotipo da Anvisa nem aparência de documento emitido pela Agência.
- Não incluir assinaturas fictícias. Identificar revisão técnica e clínica pendentes.
- Garantir que tabelas, diagramas, legendas e URLs não ultrapassem margens; evitar páginas vazias e excesso de texto.
- O documento deve ser compreensível sem acesso ao GitHub privado. Não incluir detalhes de código desnecessários ao destinatário.

## 8. Entregáveis

Gerar os seguintes arquivos em pasta privada de trabalho `PAP-ENQ-001/`, fora do repositório público (ver §2.1). Apenas a tarefa pode ser versionada neste PR.

```text
PAP-ENQ-001/
├── PAP-ENQ-001.tex                  # memorial consolidado
├── PAP-ENQ-001.pdf                  # minuta renderizada, se viável
├── FICHA-ENQUADRAMENTO-ANVISA.docx   # original oficial preenchido em minuta
├── TEXTO-FALE-CONOSCO.md             # texto para copiar no canal
├── assets/                          # capturas sintéticas, se disponíveis
├── EVIDENCIAS.md                    # rastreabilidade interna
├── PENDENCIAS.md                    # lacunas, riscos e aprovações
└── README.md                       # instruções de compilação/revisão
```

**Pacote proposto para consulta, após revisão:** ficha oficial e memorial PDF consolidado; o texto do Fale Conosco será copiado no formulário. Não enviar os controles internos automaticamente. Verificar formato/tamanho admitidos pelo canal e converter a ficha para PDF se exigido, preservando o DOCX original preenchido. Se não houver acesso ao formulário oficial, não recriá-lo como se fosse oficial: produzir mapa de preenchimento em Markdown, marcar a ficha BLOQUEADA e indicar a fonte. Não preencher assinatura ou campo não comprovado. Se não houver acesso ao Manual GQUIP enviado pelo operador, pedir o arquivo ou localizar versão oficial.

**Gate R01:** revisão técnica CTO, conferência institucional pelo representante da empresa e validação da descrição da finalidade/fluxo/escala pela equipe clínica; posteriormente avaliar conveniência de consulta regulatória especializada. Gerar texto de consulta objetivo com os anexos e pedido de manifestação; nenhuma submissão nesta etapa. A manifestação de enquadramento não equivale a registro/notificação, licença, AFE ou autorização de uso.

O arquivo `EVIDENCIAS.md` deve relacionar cada afirmação técnica relevante à seção do memorial, caminho do arquivo, símbolo/linha quando possível, commit, teste ou documento de origem e situação da verificação. Usar estados: comprovado, documentado mas não verificado, conflitante, pendente ou não aplicável fundamentado. Não publicar este relatório interno como anexo à Anvisa sem revisão.

O arquivo `PENDENCIAS.md` deve separar: decisões do CTO, validações clínicas, dúvidas regulatórias, dados institucionais e limitações de evidência. Incluir pendências que impeçam o envio do memorial.

## 9. Compilação e renderização

A entrega principal é o `.tex` e seus recursos, com a minuta PDF compilada e inspecionada visualmente quando possível. Se houver compilador LaTeX disponível, realizar compilação de verificação em diretório temporário, sem alterar a aplicação. Exemplo, executado a partir do diretório do memorial:

```bash
latexmk -pdf -interaction=nonstopmode -halt-on-error PAP-ENQ-001.tex
```

Caso `latexmk` não esteja disponível, documentar o procedimento para Overleaf ou pdfLaTeX. Não instalar ferramentas globalmente sem autorização. Registrar erros, referências indefinidas, imagens ausentes e avisos de layout relevantes. Inspecionar a minuta página a página se for renderizada; corrigir clipping, tabelas e diagramas ilegíveis. O PDF para envio só poderá ser aprovado após revisão humana e fechamento de pendências. Não declarar PDF final aprovado nesta tarefa.

## 10. Critérios de aceite

- [ ] Baseline Git identificada e auditada.
- [ ] Nenhuma alteração funcional realizada.
- [ ] Dez seções do memorial presentes.
- [ ] Escopo Beta 1 e diferenças entre operação, demonstração e futuro claramente descritos.
- [ ] MEOWS descrito conforme implementação, incluindo alertas e papel profissional.
- [ ] Matrizes funcionais e de entradas/processamento/saídas completas ou com lacunas explícitas.
- [ ] Diagramas TikZ coerentes com as evidências.
- [ ] Capturas sanitizadas ou pendências explicitadas.
- [ ] Referências normativas verificadas ou limitações identificadas.
- [ ] Nenhuma conclusão sanitária definitiva ou aprovação clínica inventada.
- [ ] Rastreabilidade interna e lista de pendências entregues.
- [ ] LaTeX compilável ou bloqueio de compilação documentado.
- [ ] Transparência do cálculo, fontes, alertas e demais funções clínicas auditados.
- [ ] Ficha oficial em minuta ou bloqueio explícito e mapa de preenchimento.
- [ ] Texto para Fale Conosco entregue; nenhum envio realizado.
- [ ] Dados institucionais declarados separados dos documentos comprobatórios.
- [ ] Revisão do diff confirma alterações restritas à documentação; artefatos privados fora do checkout público.
- [ ] Gate R01 permanece pendente de revisão humana.

## 11. Relatório final do Codex

Ao concluir, informar: repositório/branch/commit auditados; arquivos criados; fontes reaproveitadas; principais constatações sobre o MEOWS; divergências e pendências; resultado da compilação de verificação, se executada; comandos de compilação; resumo de `git diff --stat` e arquivos novos; confirmação de ausência de alterações funcionais. Não declarar conclusão de verificações não executadas. Aguardar aprovação humana antes de qualquer commit ou push dos resultados, aprovação do PDF final ou envio à Anvisa. Não marcar H47 como GO. Fornecer caminho privado dos arquivos e instruções para download/exportação. Nenhum merge está autorizado.