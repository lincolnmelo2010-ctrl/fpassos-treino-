# FPassos Treino — homologação local

Este roteiro é para validar a versão personalizada do aplicativo de treino, **não o site de suplementos**. Não use a imagem pré-compilada do GymCoach para testar a identidade FPassos: aquela imagem pertence ao projeto original. O Compose de homologação compila o código deste repositório, mantém banco e fotos em volumes exclusivos e disponibiliza apenas uma porta local.

## 1. Preparação

Requisitos: Docker Engine ou Docker Desktop com Compose v2, Git, acesso ao repositório e OpenSSL no terminal. No Windows, os comandos abaixo podem ser executados no Git Bash ou WSL com integração Docker.

Entre na cópia do repositório e confirme a branch de personalização:

```bash
git status --short --branch
git switch fpassos-treino-identidade-pt-br
git pull --ff-only
```

Não use uma cópia com alterações locais não salvas. Não execute esses comandos sobre o repositório do site de suplementos.

Crie as credenciais **uma única vez** no diretório do aplicativo. O arquivo é ignorado pelo Git. A senha hexadecimal é adequada para a URL de conexão PostgreSQL. Preserve esse arquivo para reabrir o mesmo banco de homologação.

```bash
if [ ! -e .env.homologacao.local ]; then
  umask 077
  printf 'FPASSOS_HOMOLOG_DB_PASSWORD=%s\nFPASSOS_HOMOLOG_JWT_SECRET=%s\nFPASSOS_HOMOLOG_PORT=3032\n' \
    "$(openssl rand -hex 24)" "$(openssl rand -hex 32)" > .env.homologacao.local
fi
```

## 2. Iniciar

```bash
docker compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml config --quiet
docker compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml up -d --build
docker compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml ps
```

A primeira compilação pode demorar. O aplicativo aplica as migrações existentes na inicialização. Confirme a saúde em `http://127.0.0.1:3032/api/health` (resposta `{"status":"ok"}`) e abra [FPassos Treino local](http://127.0.0.1:3032). Caso a porta esteja ocupada, escolha outra em `FPASSOS_HOMOLOG_PORT`.

O PostgreSQL não publica porta no host. O modo de IA `demo` é obrigatório neste arquivo: respostas demonstrativas, sem credenciais pagas. O modo de conta pública de demonstração está desativado. Este ambiente HTTP é local; não o exponha à internet ou à rede por meio de um proxy.

## 3. Aceitação funcional

- [ ] Cadastro e login com conta fictícia; interface pt-BR e fotos da marca.
- [ ] Navegação e idioma funcionais em desktop e tela móvel.
- [ ] Catálogo, instruções dos exercícios e os 11 modelos em português.
- [ ] Criar programa, iniciar treino, registrar série, concluir e conferir histórico.
- [ ] Conferir progresso, exportação e troca de idioma, sem alterar os identificadores e registros.
- [ ] Gerar um programa e uma sessão de hoje em modo demonstrativo; conferir resumo e chat.
- [ ] Conferir a saúde do banco e ausência de acesso ao ambiente de produção.

Os testes automatizados de navegador estão em `tests/e2e/fpassos-brand.spec.ts` e `tests/e2e/fpassos-homologacao.spec.ts`. A configuração original do Playwright usa um banco de testes próprio; não aponte testes destrutivos para o banco de homologação ou produção. O fluxo nativo de integração usa `docker-compose.test.yml` e `npm run test:integration`.

## 4. Parar com segurança

```bash
docker compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml stop
```

Isso mantém os volumes e os dados de teste. Para retomar, use `up -d` com as mesmas opções. Não execute `down -v`, `prune`, nem troque credenciais de um banco existente.

## 5. Antes de produção

A homologação é separada da publicação. Confirme os testes do PostgreSQL nativo e, se desejar IA real, escolha e configure o provedor numa etapa autorizada, com consentimento sobre dados de treino e orçamento. Não use as credenciais, volumes ou configuração HTTP deste ambiente em produção. A versão principal e o site FPAssos Suplementos não são alterados por este roteiro.
