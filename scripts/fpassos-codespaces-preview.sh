#!/usr/bin/env bash
# Inicia somente a homologação isolada no Codespace do repositório de treino.
# Este script não cria Codespaces, publica portas, configura DNS ou acessa a loja.
set -euo pipefail

fail() { printf 'FPassos: %s\n' "$*" >&2; exit 1; }
[[ "${CODESPACES:-}" == true ]] || fail 'Execute somente dentro de um GitHub Codespace autorizado.'
[[ "${GITHUB_REPOSITORY:-}" == 'lincolnmelo2010-ctrl/fpassos-treino-' ]] || fail 'Repositório incorreto; nenhuma ação executada.'
[[ "${CODESPACE_NAME:-}" =~ ^[a-zA-Z0-9-]+$ ]] || fail 'Identidade do Codespace indisponível.'
[[ "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" == app.github.dev ]] || fail 'Domínio de encaminhamento inesperado.'

action=${1:-start}
[[ $# -le 1 && "$action" =~ ^(start|stop|status)$ ]] || fail 'Uso: start | stop | status.'
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
cd -- "$root"
for file in Dockerfile docker-compose.fpassos.homolog.yml docker-compose.fpassos.homolog.https.yml; do
  [[ -f "$file" ]] || fail "Arquivo de homologação ausente: $file"
done

# O Docker-in-Docker deste Codespace é o único daemon permitido.
# Nunca herdar um contexto Docker remoto ou credenciais de outro ambiente.
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS_VERIFY DOCKER_CERT_PATH
unset FPASSOS_HOMOLOG_DB_PASSWORD FPASSOS_HOMOLOG_JWT_SECRET FPASSOS_HOMOLOG_PORT
DOCKER=(docker --host unix:///var/run/docker.sock)
command -v docker >/dev/null || fail 'Docker local não está disponível.'
ready=false
for ((try=0; try<15; try++)); do
  if "${DOCKER[@]}" info --format '{{.ServerVersion}}' >/dev/null 2>&1; then ready=true; break; fi
  sleep 2
done
[[ "$ready" == true ]] || fail 'O Docker-in-Docker não iniciou; consulte os registros do Codespace.'
"${DOCKER[@]}" compose version >/dev/null || fail 'Docker Compose v2 indisponível.'

secret_file=.env.homologacao.local
[[ ! -L "$secret_file" ]] || fail 'O arquivo de credenciais não pode ser um link simbólico.'
git check-ignore -q -- "$secret_file" || fail 'O arquivo de credenciais não está protegido pelo .gitignore.'
if [[ ! -e "$secret_file" ]]; then
  if [[ "$action" != start ]]; then
    printf 'Nenhuma homologação foi inicializada neste Codespace.\n'
    exit 0
  fi
  umask 077
  db_password=$(openssl rand -hex 24)
  jwt_secret=$(openssl rand -hex 32)
  ( set -o noclobber; printf 'FPASSOS_HOMOLOG_DB_PASSWORD=%s\nFPASSOS_HOMOLOG_JWT_SECRET=%s\nFPASSOS_HOMOLOG_PORT=3032\n' "$db_password" "$jwt_secret" > "$secret_file" )
  unset db_password jwt_secret
fi
[[ -f "$secret_file" ]] || fail 'Arquivo de credenciais inválido.'
chmod 600 -- "$secret_file"
mapfile -t config < "$secret_file"
[[ ${#config[@]} -eq 3 && ${config[0]} =~ ^FPASSOS_HOMOLOG_DB_PASSWORD=[0-9a-f]{48}$ && ${config[1]} =~ ^FPASSOS_HOMOLOG_JWT_SECRET=[0-9a-f]{64}$ && ${config[2]} == FPASSOS_HOMOLOG_PORT=3032 ]] || fail 'Configuração inesperada; preservar o arquivo e os volumes.'
unset config

compose=("${DOCKER[@]}" compose --project-directory "$root" -p fpassos-treino-homologacao --env-file "$secret_file" -f docker-compose.fpassos.homolog.yml -f docker-compose.fpassos.homolog.https.yml)
"${compose[@]}" config --quiet
case "$action" in
  start)
    printf 'Preparando a prévia; a primeira compilação pode demorar vários minutos.\n'
    timeout --signal=TERM --kill-after=30s 25m "${compose[@]}" up -d --build --wait --wait-timeout 240
    response=$(curl --fail --silent --show-error --max-time 10 http://127.0.0.1:3032/api/health)
    [[ "$response" =~ \"status\"[[:space:]]*:[[:space:]]*\"ok\" ]] || fail 'Saúde do aplicativo não confirmada.'
    printf '\nFPassos Treino: prévia pronta (saúde local OK).\n'
    printf 'Confirme a visibilidade PRIVATE da porta 3032 na aba PORTS.\n'
    printf 'Abra no navegador, com a mesma conta GitHub: https://%s-3032.%s/login\n' "$CODESPACE_NAME" "$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
    printf 'Use conta fictícia. IA em modo demonstração, sem API paga.\n'
    ;;
  stop)
    "${compose[@]}" stop
    printf 'Aplicativo parado. Para economizar a franquia, pare também o Codespace.\n'
    ;;
  status)
    "${compose[@]}" ps
    ;;
esac
