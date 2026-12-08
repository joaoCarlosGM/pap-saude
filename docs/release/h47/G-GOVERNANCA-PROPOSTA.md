# H47-G — proposta de reconciliação e proteção

A leitura da API GitHub em 8 de dezembro de 2026 retornou zero rulesets visíveis para a credencial usada e `protected: false` para a branch `prod`. O default observado é `PROD`. Nenhuma regra ou referência foi alterada.

## Destino proposto dos commits exclusivos

| Ref | Conteúdo exclusivo observado | Disposição proposta |
|---|---|---|
| `docs/missao-03-primeiro-acesso-mfa` | Especificação de onboarding e MFA | Comparar com a missão e os aceites de primeiro acesso vigentes; arquivar apenas após registrar substituição. |
| `feature/admin-beta-email-premium` | Templates transacionais e teste | Conferir a equivalência com produção via testes de e-mail; revisão de links, origem, tokens e avisos obrigatória. |
| `feature/foundation-03-vital-signs` | Revisão do README | Comparar instruções com a execução atual para decidir se precisam ser portadas. |
| `feature/p0-premium-operational-local` | Três commits de instruções, matriz e especificação P0 | Preservar como evidência; o perfil persistente da porta 3600 é independente da fixture H47. |
| `feature/pap-id-v1-registro-ux-spec` | Especificação e PNGs de Registro QR | Recuperar referências visuais compatíveis com os aceites H38–H43 e revisar os estados protegidos. |
| `feature/prod-vitrine-ui-refresh` | Desenvolvimento visual, fluxo Registro, KPIs sintéticos, testes e motor demo alternativo | Recuperar evidências e comparar funcionalidade por módulo; preservar o histórico sem integrar por lote ou ativar regras clínicas. |
| `prod` | Dois commits de build/lint e ajuste de DUM | Manter durante a validação do deploy legado e verificar comportamento no histórico, conforme A. |
| `reference/pap-admin-v3` | Referência visual aprovada e documentação de escopo | Reter como fonte de aceite, sem introduzir a referência interativa no produto. |

As demais refs não apresentam commits exclusivos frente ao snapshot A. Antes de aprovar seu arquivamento, repetir o inventário, verificar dependências do GitHub Actions, links e consumidores WSL, e provar restauração da referência pelo SHA. A tag `pre-foundation-v1` é anotada e os SHAs do objeto e do commit constam do inventário.

## Sequência sujeita a aprovação

1. Revisar os commits exclusivos e decidir o destino de cada ref em registro recuperável. Enumerar as referências utilizadas por runbooks, regras GitHub e automações.
2. Confirmar por decisão humana a branch canônica e a aposentadoria do deploy legado. Proteger a branch canônica e as tags de release contra sobrescrita, exclusão e bypass. Exigir PR, aprovação independente e checks obrigatórios. Manter `PROD`, `prod` e `develop` preservadas durante a transição.
3. Comparar a árvore da integração, a versão aprovada do manifesto e o HEAD do destino previsto. Se um deles mudar, invalidar a aprovação e repetir os gates. Vincular a prova de aprovação ao escopo Comercial ou clínico.
4. Registrar cada ref arquivada com SHA completo, base, contexto, localização, autorização e comando de recuperação. Validar a recuperação em checkout descartável. Solicitar autorização específica antes de remover qualquer referência antiga.

G permanece **PROPOSTA**, condicionado à candidata homologada, ao inventário atual do operador e à aprovação de governança.
