# Telegram + MCloud (uso pessoal)

Worker separado do MCloud atual. Recebe mensagens privadas de um único usuário Telegram autorizado, solicita confirmação e usa a API MCloud existente. Não requer IA paga. Texto apenas nesta versão.

## Configuração

1. No Telegram, abra @BotFather, execute /newbot e escolha nome e username. Guarde o token em local seguro.
2. Obtenha seu ID numérico do Telegram: antes de configurar o webhook, envie /start ao seu próprio bot; consulte getUpdates usando o token em ambiente privado (nunca compartilhe o token). Procure message.from.id. Não use o username como ID.
3. No painel Cloudflare, crie um banco D1 e execute o conteúdo de schema.sql no console SQL.
4. Crie um Worker separado, por exemplo mcontrole-telegram. Use o conteúdo de worker.js como código ES module. Adicione um binding D1 chamado DB apontando para o banco criado.
5. Nas configurações do Worker, adicione os seguintes segredos (tipo Secret):
   - TELEGRAM_BOT_TOKEN: token do BotFather.
   - TELEGRAM_WEBHOOK_SECRET: valor aleatório longo com letras, números, hífen ou sublinhado.
   - TELEGRAM_USER_ID: seu ID numérico.
   - MCLOUD_EMAIL e MCLOUD_PASSWORD: credenciais da conta MCloud que receberá os lançamentos. O Worker autentica a cada confirmação e tenta encerrar a sessão em seguida. Nunca envie senha pelo Telegram, chat ou GitHub.
6. Publique o Worker. Registre o webhook com POST https://api.telegram.org/bot<TOKEN>/setWebhook, corpo JSON {"url":"https://<seu-worker>.workers.dev/telegram/webhook","secret_token":"<SEGREDO>","allowed_updates":["message","callback_query"]}. Execute em ambiente privado, sem salvar tokens no repositório. Consulte getWebhookInfo para verificar o endereço.
7. Envie /start ao bot e teste uma despesa pequena. Confirme, abra o MCONTROLE e recarregue após assegurar que não há alterações locais pendentes. Verifique se o valor aparece uma única vez e exclua o lançamento de teste.

## Exemplos

- Gastei 80 reais de gasolina
- R$ 450 Supermercado; cartão: Nubank; 3x
- R$ 120 Internet; mensal
- R$ 90 Farmácia; mês: 2026-12
- R$ 100 Academia; 6 meses; categoria: Outros

O cartão deve ter o mesmo nome do cadastro. Para compras no cartão, use explicitamente o campo cartão. Valores são totais nas compras parceladas e mensais nas despesas recorrentes. A competência padrão é o mês atual em America/Fortaleza.

## Segurança e limitações

- Configure os segredos exclusivamente no Cloudflare. O repositório é público.
- O webhook exige o segredo e verifica o ID do remetente e o chat privado. Não há suporte multiusuário.
- A confirmação expira em 24 horas. O banco D1 guarda dados temporários de lançamento; a limpeza ocorre ao receber novos comandos válidos. Não envie informações sensíveis no texto.
- O Worker usa controle de versão do MCloud e ID estável para evitar duplicações. A proteção depende de a API respeitar expectedVersion. Uma execução interrompida pode deixar uma confirmação em estado saving; verifique o MCloud antes de reenviar.
- O navegador já usa sincronização ao voltar à aba. Evite alterações simultâneas até testar conflitos entre os dispositivos; não force sobrescrita.
- Não há teste de ponta a ponta com conta real, nem publicação automática. Verifique limites dos planos gratuitos Cloudflare e Telegram.
- Revogação: remova o webhook pelo método deleteWebhook, desative o Worker e remova os segredos. Revogue o token via BotFather se necessário. Troque a senha MCloud se houver exposição.
