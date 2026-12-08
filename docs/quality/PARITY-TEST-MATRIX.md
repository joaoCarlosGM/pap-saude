# Matriz de paridade
Todos os itens começam NOT RUN. Comparar local e staging/comercial no mesmo digest, fixture, perfil e estado.
| Caso | Evidência obrigatória |
|---|---|
| Login/MFA/IAM | E2E e negativas por papel/URL/API |
| Dashboard | KPIs e navegação equivalentes |
| PAP-ID | QR câmera/PNG/código, múltiplos cartões, validação, expiração/revogação |
| PAP-Gest | frente/verso, emissão, histórico, PNG/PDF/impressão |
| Registro | 5 etapas, casos incompletos, MEOWS demonstrativo, salvar |
| Pacientes | ficha longitudinal, documentos, anexos sintéticos, versões |
| Agenda/Atendimentos | criação, filtros, transições e consistência |
| Protocolos/Ferramentas | fluxogramas, documentos autorizados, cálculos |
| Cursos/Chat | comportamento e disponibilidade homologados, sem ativação clínica indevida |
| Configurações/tutorial | reset isolado e jornada |
| Responsividade | 320/390/768/1440, claro/escuro, teclado, foco, movimento reduzido |
| Segurança | zero acesso cruzado, sem APIs privadas ou dados reais |
| Persistência | restart, concorrência, idempotência, reset sem afetar terceiros |
Capturas e traces versionados sem segredos; tolerância visual justificada, não atualizar baseline para esconder regressão.
