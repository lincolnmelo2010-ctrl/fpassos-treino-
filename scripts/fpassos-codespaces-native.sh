#!/usr/bin/env bash
# Alternativa isolada para o Codespace que já compilou o Next.js nativamente.
# Reaproveita as credenciais e o banco de homologação, sem construir a imagem app.
set -euo pipefail
fail() { printf 'FPassos: %s\n' "$*" >&2; exit 1; }
[[ ${CODESPACES:-} == true && ${GITHUB_REPOSITORY:-} == lincolnmelo2010-ctrl/fpassos-treino- ]] || fail 'Execute apenas no Codespace autorizado do aplicativo.'
[[ ${CODESPACE_NAME:-} =~ ^[a-zA-Z0-9-]+$ && ${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-} == app.github.dev ]] || fail 'Identidade ou domínio inesperado.'
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
[[ $(git branch --show-current) == fpassos-treino-previa-privada ]] || fail 'Ramificação incorreta.'
[[ $# -le 1 && ${1:-start} =~ ^(start|status|stop)$ ]] || fail 'Uso: start | status | stop.'
action=${1:-start}
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH FPASSOS_HOMOLOG_DB_PASSWORD FPASSOS_HOMOLOG_JWT_SECRET FPASSOS_HOMOLOG_PORT
DOCKER=(docker --host unix:///var/run/docker.sock)
compose=("${DOCKER[@]}" compose -p fpassos-treino-homologacao --env-file .env.homologacao.local -f docker-compose.fpassos.homolog.yml -f docker-compose.fpassos.homolog.https.yml)
state="$HOME/.local/share/fpassos-codespaces-preview/$CODESPACE_NAME"
umask 077
mkdir -p -- "$state/uploads"
chmod 700 -- "$state"
healthy() { local response; response=$(curl -fsS --max-time 3 http://127.0.0.1:3032/api/health 2>/dev/null) && [[ "$response" =~ \"status\"[[:space:]]*:[[:space:]]*\"ok\" ]]; }
owned_pid() { local pid; [[ -f "$state/server.pid" ]] || return 1; read -r pid < "$state/server.pid"; [[ "$pid" =~ ^[1-9][0-9]*$ ]] || return 1; [[ -r /proc/$pid/cmdline && -L /proc/$pid/cwd ]] || return 1; [[ $(readlink -f "/proc/$pid/cwd") == "$PWD/.next/standalone" ]] || return 1; [[ $(tr '\0' ' ' < "/proc/$pid/cmdline") == *'next-server'* || $(tr '\0' ' ' < "/proc/$pid/cmdline") == *'node server.js'* ]] || return 1; printf '%s' "$pid"; }
ready_url() { printf '\nPrévia pronta (saúde local OK). Porta 3032: mantenha PRIVATE.\nhttps://%s-3032.%s/login\n' "$CODESPACE_NAME" "$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"; }
if [[ "$action" == status ]]; then
  if owned_pid >/dev/null && healthy; then ready_url; else printf 'Prévia nativa não está saudável.\n'; fi
  exit 0
fi
if [[ "$action" == stop ]]; then
  if pid=$(owned_pid); then kill "$pid"; fi
  printf 'Prévia nativa interrompida. Pare também o Codespace para poupar a franquia.\n'
  exit 0
fi
if owned_pid >/dev/null; then healthy && { ready_url; exit 0; }; fail 'Já existe processo da prévia; verifique o log antes de tentar novamente.'; fi
# Não usar qualquer configuração real de ambiente ou sobrescrever arquivos de código.
[[ ! -e .env && ! -e .env.local && ! -e .env.production && ! -e .env.production.local ]] || fail 'Há configuração local inesperada; interrompido para evitar banco/provedor externos.'
[[ -f .next/standalone/server.js && -f .next/BUILD_ID && -d .next/static && -f node_modules/prisma/build/index.js && -f public/sw.js ]] || fail 'Build nativo incompleto. Nenhum novo build foi iniciado.'
[[ -f .env.homologacao.local && ! -L .env.homologacao.local ]] || fail 'Credenciais de homologação não encontradas.'
mapfile -t cfg < .env.homologacao.local
[[ ${#cfg[@]} -eq 3 && ${cfg[0]} =~ ^FPASSOS_HOMOLOG_DB_PASSWORD=[0-9a-f]{48}$ && ${cfg[1]} =~ ^FPASSOS_HOMOLOG_JWT_SECRET=[0-9a-f]{64}$ && ${cfg[2]} == FPASSOS_HOMOLOG_PORT=3032 ]] || fail 'Credenciais inesperadas; preserve o arquivo.'
chmod 600 .env.homologacao.local
db_password=${cfg[0]#*=}; jwt_secret=${cfg[1]#*=}; unset cfg
node -e 'const s=require("net").createServer();s.on("error",()=>process.exit(1));s.listen(3032,"127.0.0.1",()=>s.close());' || fail 'Porta 3032 em uso; não será substituída.'
"${compose[@]}" config --quiet
[[ -z $("${compose[@]}" ps -q --status running app) ]] || fail 'O app Docker já está ativo; não iniciar uma segunda instância.'
printf 'Iniciando apenas o PostgreSQL isolado (sem porta publicada)...\n'
"${compose[@]}" up -d --no-build --wait --wait-timeout 120 db
db_id=$("${compose[@]}" ps -q db)
[[ "$db_id" =~ ^[0-9a-f]{12,64}$ ]] || fail 'Contêiner do banco não identificado.'
[[ -z $("${DOCKER[@]}" port "$db_id") ]] || fail 'Banco com porta publicada inesperada.'
db_ip=$("${DOCKER[@]}" inspect --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$db_id")
[[ "$db_ip" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail 'IP interno do banco não identificado.'
# Uma configuração limpa impede herdar chaves de IA ou conexões de produção.
db_url="postgresql://fpassos_homolog:$db_password@$db_ip:5432/fpassos_homolog?connect_timeout=5"
clean=(env -i "PATH=$PATH" "HOME=$HOME" LANG=C.UTF-8 NODE_ENV=production "DATABASE_URL=$db_url" "JWT_SECRET=$jwt_secret" SESSION_COOKIE_SECURE=true LLM_PROVIDER=demo "UPLOADS_DIR=$state/uploads" PORT=3032 HOSTNAME=127.0.0.1 NEXT_TELEMETRY_DISABLED=1)
unset db_password jwt_secret db_url
printf 'Aplicando as migrações existentes ao banco de testes...\n'
"${clean[@]}" node node_modules/prisma/build/index.js migrate deploy
mkdir -p .next/standalone/.next/static .next/standalone/public
cp -a .next/static/. .next/standalone/.next/static/
cp -a public/. .next/standalone/public/
# Usa o build que o Codespace já produziu. Sem npm install ou novo build.
(cd .next/standalone; nohup "${clean[@]}" node server.js > "$state/server.log" 2>&1 </dev/null & printf '%s\n' "$!" > "$state/server.pid")
unset clean
for ((i=0; i<30; i++)); do
  if healthy; then ready_url; exit 0; fi
  sleep 2
done
fail 'Servidor não ficou saudável em 60 segundos. Não inicie outro. Consulte o log local da prévia.'
