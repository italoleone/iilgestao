# Assistente Leone
- [x] Corrigir visibilidade, filtros e atualização dos pedidos em Demandas.
- [x] Preservar nomes nas descrições e corrigir os sete pedidos existentes.
- [x] Adicionar conversa, respostas e conclusões com aviso único e permissões no servidor.
- [x] Testar os fluxos em PostgreSQL isolado, publicar chat-pedido e conferir telas e bloqueio de não participante na conta do Diretor; envio real entre participantes não exercitado para não gerar mensagens em produção.
- [x] Criar a função de cobrança e testar as regras, sem front-end ou migrações.
- [x] Atualizar os tipos a partir do banco existente (as quatro tabelas já estão representadas).
- [x] Confirmar o controle diário no banco e o modelo de IA solicitado.
- [x] Atualizar e publicar os modelos das duas funções, verificando as chamadas de IA.
- [x] Criar o chat flutuante com mensagens, notificações, leitura e decisões.
- [x] Exibir justificativas de atraso no detalhe da tarefa.
- [x] Criar a página Agentes e o acesso exclusivo do Diretor.
- [x] Testar o fluxo no modo Teste com o Diretor e a apresentação no computador e celular; regras de visibilidade dos demais perfis cobertas por testes, sem migrações ou alterações de RLS.
# Entregas por etapa
- [x] Unificar tarefa finalizada e retirar ações antigas.
- [x] Criar registro de envios com permissões e auditoria.
- [x] Exibir envios, revisões, progresso calculado e etapas prontas.
- [x] Testar regras e permissões em PostgreSQL isolado (DO + RAISE), agente e validação: 108 testes; conferir compilação e contagens (235 etapas, 173 projetos); atualizar versão sem publicar.
- [ ] Conferir registro/edição/exclusão real no preview: sessão do Diretor bloqueada pelo 2FA; não contornar. Simulação de papéis no banco conectado bloqueada pelo papel sandbox_exec; teste da migração exata feito em PostgreSQL isolado, sem alterar dados reais.
