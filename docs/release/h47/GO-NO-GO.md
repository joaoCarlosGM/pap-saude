# H47 — checkpoint NO-GO

Execução isolada de 8 de dezembro de 2026. Referência histórica publicada: H46 `27795b3e88d51b2858f5f9d91b2fe646489c3bcd`. A candidata H47 ainda não está apta para homologação integral ou promoção.

## Gates e evidências

| Gate | Resultado | Evidência |
|---|---|---|
| G01 identidade | Parcial | Verificador local com 2/2 testes. Faltam manifesto atestado e identidade da imagem da candidata integral. |
| G02 unidades e contratos | PASS local, escopo baseline | 116/116 na bateria de componentes e protocolos. Contratos de implantação, disponibilidade/RSC e publicação 23/23. ESLint 0 erros, 4 avisos históricos. TypeScript e build standalone passaram. |
| G03 integração | Parcial | Upgrade/replay 35→36 com ACL e restart isolados passaram. Falta integrar serviço sintético canônico e executar as imagens H47. |
| G04 E2E | Parcial | 9/9 Chromium Comercial e 17/17 jornadas da fixture H38–H43/Protocolos/Registro/Agenda. Ausência de E2E do artefato H47 em staging. |
| G05 visual | FAIL | 8/12 pares iguais. Em Configurações, o painel de autorização privada altera conteúdo e pixels. No Dashboard, ocorreram 31 pixels divergentes em cada largura; texto coincidente. Não foi adotada tolerância. [SHA-256 das 24 capturas](parity-baseline.json) |
| G06 funcional | FAIL | Registro incompleto e salvamento demonstrativo passaram nos dois perfis representativos. Faltam emissão, revogação, prontuário durável e anexos equivalentes no Comercial. PDF original tem bloqueio de direitos. |
| G07 IAM/MFA/isolamento | Parcial | Sessões, MFA e ACL do baseline passaram. Os testes para o futuro serviço sintético compartilhado estão pendentes. |
| G08 segurança | Parcial | Auditorias npm completas de aplicação e Migrator retornaram zero vulnerabilidades. Scan de imagens e verificação de segredos/proveniência da candidata integral pendentes. |
| G09 schema | Parcial | 35→36, replay, drift e histórico passaram no PostgreSQL descartável. Falta a consolidação do contrato sintético. |
| G10 backup/rollback | Parcial | Dump, restore e retomada do runner de upgrade passaram, preservando sete sessões MFA sintéticas. Rollback de aplicação/digest em staging não foi executado. |
| G11 aprovação humana | BLOCKED | Sem aprovação da candidata, licença dos PDFs para o destino Comercial e inventário atual de implantação. |
| G12 digests/proveniência | NOT RUN | As imagens publicadas conhecidas são H46. Nenhum digest novo foi atribuído a H47. |
| G13 autorização clínica | BLOCKED | Autorização independente pendente. Nenhuma ativação clínica. |

As regressões base usaram o código de aplicação do commit inicial H47. O comparador e as evidências estão associados a `fab12231bfde5c5be3731f4086ca59702542e288` e sua árvore. Os resultados chegam até a comparação entre fixture local e standalone, antes dos gates do mesmo artefato e staging.

## O que falta para GO

- Operador: registrar o inventário somente leitura da VPS e o destino isolado de staging, sem valores de credenciais.
- Responsável institucional: registrar autorização para os três PDFs no destino Comercial ou aprovar um substituto comum. Recuperar também os concepts originais citados no aceite H38–H43 para a verificação visual completa.
- Engenharia: consolidar o serviço sintético e o schema com isolamento por escopo, concluir a paridade, validar o manifesto e as imagens no mesmo digest, editar os gates de promoção com o operador e testar rollback isolado.
- Operador e governança: aprovar formalmente a candidata, o destino, o escopo Comercial e o plano de proteção/consolidação Git. O gate clínico continua separado.

[A — inventário](A-INVENTARIO.md) · [B — matriz normativa](B-MATRIZ-NORMATIVA.md) · [C/D — paridade](CD-PARIDADE.md) · [E/F — WSL e promoção](EF-WSL-E-PROMOCAO.md) · [G — governança](G-GOVERNANCA-PROPOSTA.md)
