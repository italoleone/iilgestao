# Assistente Leone
# Filtros e retorno das listas
- [x] Preservar filtros/abas na URL e últimos filtros por usuário em Tarefas, Projetos, Demandas, Recebimentos e Painel de cobranças.
- [x] Preservar retorno dos detalhes e rolagem por URL; 135 testes passaram, versão 2026-12-02.6 sem publicar; sem mudanças no banco ou permissões.
- [ ] Conferir fluxo completo nas listas do preview: sessão disponível do Diretor exige código 2FA; testes de navegação/rolagem passaram sem contornar segurança.
# Correção de tarefas próprias
- [x] Incluir tarefas próprias dos coordenadores e controles de execução por responsável; 121 testes de regras passaram, DO + RAISE de Daniel confirmou início/timer e rollback no banco real; versão 2026-12-02.5 sem publicar.
- [ ] Conferir controles com Daniel no preview: sessão dessa conta não autorizada; sessão disponível do Diretor exige 2FA.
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
# Envio por tarefa
- [x] Retirar envios por etapa; manter a tabela vazia descontinuada, sem uso, preservando migrações aplicadas.
- [x] Restaurar sugestão de conclusão e progresso de projetos anteriores.
- [x] Registrar envio direto de aprovada para enviado_cliente por coordenador do projeto ou Diretor/Gerente; proteger data/autor no banco.
- [x] Adicionar revisão opcional, envio individual e seleção múltipla atômica.
- [x] Testar guard e permissões com DO + RAISE em PostgreSQL isolado, incluindo fluxo de validação; 109 testes passaram.
- [x] Conferir contagens por coordenador e atualizar versão para 2026-12-02.4 sem publicar.
- [ ] Verificar envio real no preview: sessão do Diretor exige código 2FA; não contornado. Simulação no banco conectado continua limitada pelo papel sandbox_exec; os testes executaram a migração exata em PostgreSQL isolado sem alterar dados reais.
