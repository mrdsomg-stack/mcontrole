# MCONTROLE 2.0 - implementacao para revisao

Branch de trabalho: `redesign/mcontrole-2.0`. Nao publicar nem mesclar em `main` sem validacao adicional.

## Arquitetura

O `index.html` mantem o motor financeiro, os formularios e a API MCloud existentes. `mcontrole-v2.js` acrescenta as paginas reais; `mcontrole-pages.css` refina o tema bancario. Nao ha dados demonstrativos no codigo de producao. Fixtures e respostas simuladas ficam exclusivamente em `tests/`.

O script idempotente `node scripts/integrate-redesign.mjs` vincula os novos arquivos ao HTML existente e escapa textos dinamicos em renderizadores antigos. Nao substitui formulas financeiras. O workflow executa esse script e, somente apos todos os testes passarem, registra `index.html` na propria branch de redesign com push normal, sem force, merge ou deploy. Se houver atualizacao concorrente, o push deve falhar e exigir revisao.

## Implementado

- Inicio sem valores, atalhos SVG e navegacao responsiva.
- Cartoes: carteira colorida, resumo completo, compras, abatimentos, edicao, exclusao e acesso a antecipacoes originais.
- Contas: carteira e caixinhas, cadastro/edicao/exclusao pelos formularios existentes. Saldo livre identificado pelo icone legado; nao e integracao bancaria.
- Panorama: caixinhas, abas e barra de comprometimento.
- Despesas: extrato unificado, busca, filtros, recorrencias e escopo original de edicao/exclusao.
- Receitas: extrato, ganhos extras editaveis, salario mensal e opcao de zerar com confirmacao.
- Historico: periodos, detalhes e futuros separados; consultas nao criam meses nem enviam alteracoes.
- Analises: oito perspectivas, graficos mistos, filtros e observacoes aritmeticas; saldos das contas somente atuais.
- Categorias: personalizacao de nome/icone/cor, IDs estaveis e reclassificacao segura. Identificadores legados ambiguos bloqueiam a exclusao automatica.
- MCloud: estados reais, operacoes originais, atividades observadas nesta sessao e backup original.
- Login: layout executivo com os formularios e endpoints existentes; perfil por iniciais, preferencias claro/escuro/automatico e nome de exibicao.
- Saida: aviso de pendencias, exportacao e confirmacao de descarte. Nao se promete armazenamento offline criptografado.

As preferencias ficam em `S.uiV2` e acompanham o estado financeiro da conta. O nome de exibicao nao altera o e-mail ou a identidade de autenticacao.

## Protecoes de sincronizacao

A camada mantem revisoes de alteracoes locais e serializa atualizacoes que chegam durante um envio. Um recebimento remoto iniciado antes de uma alteracao local nao pode descarta-la. Conflitos bloqueiam novos envios nao forcados. A troca de usuario limpa os dados e preferencias do usuario anterior. Nao ha conciliacao automatica de edicoes conflitantes; as opcoes avancadas originais continuam exigindo revisao humana.

## Testes reproduziveis

Requisitos: Node 22, Python 3.12 e Playwright 1.57.0.

```sh
node scripts/integrate-redesign.mjs
node --check mcontrole-v2.js
python scripts/check-inline-syntax.py
python -m pip install playwright==1.57.0
python -m playwright install --with-deps chromium
python tests/browser_smoke.py
python tests/safety_checks.py
```

O navegador carrega os arquivos de producao com `page.set_content`. `fetch`, sessionStorage e localStorage sao substituidos somente pelo harness de testes. Nenhuma credencial real, mensagem Telegram ou escrita na conta do usuario e utilizada. `CHROMIUM_PATH` pode indicar um binario local; caso contrario usa Chromium do sistema ou do Playwright.

As verificacoes cobrem 1440 px no desktop, 390/360/320 px no celular, calculos mensais comparados ao motor original, CRUD selecionado, reclassificacao de categorias, revisao da voz, backup/restauracao com API simulada, concorrencia de sincronizacao, conflitos, isolamento entre usuarios e escaping de descricoes.

Relatorios JSON e capturas estao em `test-results/` no artefato da execucao. Os valores das capturas sao ficticios. Uma execucao aprovada nao substitui homologacao com servidor real ou auditoria de seguranca.

## Pendencias antes de producao

1. Telegram multiusuario: o repositorio nao contem endpoints de vinculacao/desvinculacao nem o Worker do bot. A tela informa indisponibilidade e nao simula conexao ou codigo de acesso.
2. Seguranca avancada: 2FA, biometria e dispositivos remotos nao implementados; precisam de suporte no servidor.
3. Atividade recente: somente sessao atual, nao auditoria persistente do servidor.
4. Backup: formato original `FinanceFlowBackup` preservado. Importacao pode substituir os dados na nuvem apos confirmacao; nao e uma mesclagem automatica.
5. Validar autenticacao real, recuperacao por e-mail, reconhecimento com microfone real, sincronizacao entre dispositivos e comportamento de CORS em um ambiente de homologacao autorizado.
6. Ampliar regressao de antecipacoes multiplas, descontos e combinacoes de overrides. As formulas originais foram reutilizadas, nao certificadas como livres de defeitos.
7. Revisar o isolamento e a retencao de dados no backend MCloud. Os testes locais nao constituem auditoria completa.

## Reversao

Antes de publicar, exportar backup da conta. Para reverter apenas a interface nesta branch, retirar os dois vinculos gerados (`mcontrole-pages.css` e `mcontrole-v2.js`) ou reverter os commits de redesign. Nao apagar dados nem categorias para reverter o visual. Preferencias `uiV2` podem permanecer no backup sem alterar valores financeiros.
