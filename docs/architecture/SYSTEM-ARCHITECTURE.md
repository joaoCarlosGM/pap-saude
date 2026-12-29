# Arquitetura alvo PAP Saúde Beta 1 — revisão R02
A decisão [ADR-R02 — Base canônica](ADR-R02-BASE-CANONICA.md) atualiza a arquitetura H47 e prevalece sobre nomenclatura histórica. Uma aplicação Next.js, componentes e serviços de domínio compartilhados, contratos tipados e persistência canônica/compatível.
- PAP Admin: gestão institucional e workspace Comercial. Admin não acessa prontuários automaticamente.
- PAP Clínica: workspace oficial do profissional. Vitrine Comercial: a MESMA Clínica, código, UI, serviços, regras e persistência, em ambiente/escopo sintético isolado para reuniões; não versão demonstrativa nem modo degradado.
- PAP Gest: plataforma futura de consulta/exportação para a gestante, sem escrita clínica nem confirmação de presença/exame; fora da Beta 1/R02. PAP-ID/carteirinha é serviço de identificação da Clínica, não PAP Gest.
- Banco sintético isolado, IAM/MFA/ACL reais e escopo por perfil/tenant. Reset somente sintético, credenciais/storage/integrações independentes, nenhuma conexão cruzada. Não levar dados reais a QA/Vitrine. Uma política MEOWS e trilha server-side; em ambos os contextos mesmos estados seguros quando política pendente. Não ativar clínica.
- Artefato por digest único; WSL/staging e produção homologados antes da promoção. Preservar H46 online e governança H47 até decisão explícita. Sem deploy nesta missão.
