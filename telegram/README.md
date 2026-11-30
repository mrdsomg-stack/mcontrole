# Telegram + MCloud — multiusuário

Substitui a versão de usuário único. Um bot atende várias contas MCloud, com isolamento de confirmações por usuário Telegram e vínculo. Não armazena senhas ou tokens de sessão dos usuários no Worker Telegram. O backend MCloud precisa implementar o contrato abaixo **antes da publicação**. O código desse backend não está no repositório acessível.

## Configuração

- Reutilize o bot BotFather, Worker mcontrole-telegram e D1 mcontrole-telegram-db (binding DB).
- Execute schema.sql no D1. A nova tabela telegram_pending é independente da antiga pending; não é preciso excluir dados.
- No Worker Telegram, configure apenas os secrets TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET e MCLOUD_TELEGRAM_SERVICE_SECRET. Remova MCLOUD_EMAIL, MCLOUD_PASSWORD e TELEGRAM_USER_ID se cadastrados.
- O segredo de serviço deve ser aleatório, exclusivo, também configurado no backend MCloud, com autorização somente às rotas internas abaixo. Não deve ser aceito nas rotas comuns de autenticação ou dados.
- Publique somente após integrar e testar o backend. Registre o webhook via POST setWebhook da API Telegram com url https://mcontrole-telegram.mrdsomg.workers.dev/telegram/webhook, secret_token igual a TELEGRAM_WEBHOOK_SECRET, allowed_updates ["message","callback_query"]. Nunca compartilhe token ou segredo no chat, URL pública ou GitHub.

## Contrato obrigatório do backend MCloud

Prefixo /v1/integrations/telegram/. Todas as rotas POST, HTTPS, JSON. Respostas sem dados financeiros desnecessários.

Rotas de conta (Bearer de sessão MCloud normal, identificar usuário exclusivamente pela sessão):
- pair {} -> {url:"https://t.me/<bot_username>?start=<codigo>"}: gerar código de uso único com pelo menos 128 bits de entropia (32 a 64 caracteres base64url), armazenar somente hash vinculado ao usuário autenticado, expirar em 5 minutos, invalidar códigos anteriores. Bot username fixo no servidor. Rate limit. Não registrar código em logs.
- account-status {} -> {linked:boolean}.
- account-unlink {} -> {linked:false}: revogar vínculo e códigos pendentes.

Rotas internas (Bearer MCLOUD_TELEGRAM_SERVICE_SECRET, comparação segura; nunca aceitar sessão normal):
- redeem {telegramUserId,code}: consumir código de forma atômica, associar ID Telegram à conta autenticada que gerou o código. Um Telegram por conta e uma conta por Telegram. Não sobrescrever vínculo existente de outra conta; exigir desvinculação. Gerar linkId aleatório e novo a cada vínculo. Validar ID decimal positivo, expiração e uso único.
- status {telegramUserId} -> {linkId: string|null}. 
- unlink {telegramUserId}: revogar vínculo.
- expense {telegramUserId,linkId,requestId,expense}: resolver conta pelo vínculo ativo, nunca aceitar accountId fornecido pelo cliente. Validar linkId, campos e valores novamente. A operação deve verificar vínculo ativo e gravar despesa + recibo de idempotência (único por conta/linkId/requestId) atomicamente; retornar sucesso somente após persistir. Repetição retorna sucesso sem duplicar. Usar controle de versão compatível com /v1/data; não sobrescrever snapshot antigo. Usar ID numérico único compatível com UI. Categoria deve ser resolvida pelo cadastro da conta ou catálogo padrão. Cartão deve corresponder univocamente ao nome cadastrado. Sem expor saldo, credenciais ou outros dados.

Formato expense: {desc,valor,card,parts,repeat,month,category}. valor positivo com até dois decimais, desc 1–160 caracteres, mês AAAA-MM válido, parts 1–120, repeat -1 ou 1–120. Cartão não admite repeat diferente de 1; avulsa não admite parts > 1. No armazenamento existente: despesa de cartão {id,desc,valor,cat,anoInicio,mesInicio,parcelas,overrides:{},antecipadas:{}} em cartoes[].despesas; avulsa {id,desc,valor,cat,anoInicio,mesInicio,repeticoes,overrides:{},excluidos:[]} em outrasDespesas. mesInicio zero-based. Validar valores e escapar texto na renderização.

## Testes obrigatórios antes de ativar

Dois usuários A e B: vincular separadamente, registrar despesas e conferir isolamento. Rejeitar código expirado, reutilizado ou de vínculo existente; rejeitar webhook sem segredo, grupo e callback de outro usuário; confirmar repetidamente e testar concorrência com navegador; desvincular e recusar confirmação antiga após novo vínculo. Testar erro de rede e expiração. O Worker mantém registros temporários no D1; limpar periodicamente registros expirados, e reconciliar saving interrompido antes de repetir.

## Uso após ativação

Minha conta > Telegram > Vincular Telegram > abrir link e pressionar Start. Exemplos: Gastei 80 reais de gasolina; R$ 450 Supermercado; cartão: Nubank; 3x; R$ 120 Internet; mensal. Confirmar no bot. /desvincular remove vínculo. Texto somente nesta versão.

## Estado

Frontend, Worker e schema alterados. Sintaxe JS validada. Backend, implantação e testes reais pendentes. Não publicar o frontend isoladamente como integração funcional.
