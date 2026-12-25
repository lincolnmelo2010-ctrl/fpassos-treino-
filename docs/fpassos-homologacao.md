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

Os testes automatizados de navegador estão em `tests/e2e/fpassos-brand.spec.ts`, `tests/e2e/fpassos-homologacao.spec.ts` e `tests/e2e/fpassos-pwa.spec.ts`. Este último verifica o manifesto, o service worker ativo, o registro offline de uma série, a fila persistida após recarregar e o envio único quando a rede volta. A configuração original do Playwright usa um banco de testes próprio; não aponte testes destrutivos para o banco de homologação ou produção. O fluxo nativo de integração usa `docker-compose.test.yml` e `npm run test:integration`.

## 4. Homologação privada no celular (requer um host autorizado)

O endereço local `127.0.0.1:3032` só funciona no próprio computador que executa o aplicativo. Para abrir no celular e instalar como PWA é necessário um endereço HTTPS confiável e acessível ao aparelho. Mantenha o teste privado, com dados fictícios; não publique a porta do aplicativo ou do banco na internet.

Foi preparado um override opcional que mantém o bind local, mas ativa cookies seguros para uso atrás de um proxy HTTPS privado no mesmo host. Antes de executar qualquer comando, confirme que o host foi autorizado, que o túnel/proxy não interfere em serviços existentes e que o hostname privado escolhido encaminha somente para o ambiente de homologação.

```bash
docker compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml -f docker-compose.fpassos.homolog.https.yml config --quiet
```

Este comando somente valida a configuração; não inicia o serviço nem abre acesso remoto. Quando houver autorização para a implantação, use as mesmas opções com `up -d --build`. O proxy HTTPS deve preservar o host de destino e o protocolo externo nos cabeçalhos encaminhados, sem confiar em cabeçalhos enviados pelo cliente. Não use este override para uma instalação HTTP simples: os cookies seguros requerem HTTPS.

No celular, acesse o endereço HTTPS privado fornecido pelo operador, faça login e use a opção do navegador **Adicionar à tela inicial / Instalar aplicativo**, quando disponível. Confira se a marca FPAssos aparece no ícone, se o painel abre em português e se o registro de uma série sem internet é sincronizado ao reconectar. A interface é uma PWA, não um APK ou aplicativo distribuído pela loja de aplicativos.

## 5. Parar com segurança

```bash
docker compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml stop
```

Isso mantém os volumes e os dados de teste. Para retomar, use `up -d` com as mesmas opções. Não execute `down -v`, `prune`, nem troque credenciais de um banco existente.

## 6. Antes de produção

A homologação é separada da publicação. Confirme os testes do PostgreSQL nativo e, se desejar IA real, escolha e configure o provedor numa etapa autorizada, com consentimento sobre dados de treino e orçamento. Não use as credenciais, volumes ou configuração HTTP deste ambiente em produção. A versão principal e o site FPAssos Suplementos não são alterados por este roteiro.

## Evidência de homologação nativa — 25/12/2026

Validação do código de aplicação no commit `30f99ad0c73098bda213c21e9cad206fe1d7ad76`:

- PostgreSQL **16.16 nativo**, executado sem privilégios, em dois bancos descartáveis e somente no loopback. Binários fornecidos pelo pacote `@embedded-postgres/linux-x64@16.16.0-beta.19`, cuja integridade SHA-512 foi conferida. O pacote de laboratório não foi adicionado às dependências do aplicativo.
- Prisma `migrate deploy`: 43 migrações originais aplicadas nos dois bancos.
- `tests/integration/register-route.test.ts`: 6/6 aprovados; os dois casos de violação de unicidade que falharam na simulação PGlite passaram no PostgreSQL nativo.
- Demais testes de integração: 74 arquivos, 965/965 testes aprovados; total de **75 arquivos e 971 testes aprovados**.
- Runtime standalone do Next.js com arquivos estáticos e públicos, conectado ao segundo PostgreSQL nativo: saúde OK. Cinco testes FPassos no Chromium real aprovados, incluindo viewport móvel, cadastro e login, marca e idioma, treino/histórico, geração e chat demo, e fila offline com persistência após recarga e sincronização sem duplicação.
- Limites: o Docker/Compose não está instalado no executor, portanto a imagem de contêiner ainda não foi executada; a versão standalone foi testada diretamente. O teste móvel usa navegador emulado, não aparelho físico. Não foi usado provedor de IA real, servidor externo nem dados reais. Nenhuma publicação, alteração de DNS ou acesso ao site de suplementos.

Antes de publicar, valide o Compose no host de destino, o endereço HTTPS, o acesso por aparelho real e o provedor de IA escolhido, se houver.
