#!/usr/bin/env bash
# Teste local de orquestração: Docker/curl simulados, sem abrir serviços ou portas.
set -euo pipefail
here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
testdir=$(mktemp -d)
trap 'rm -rf -- "$testdir"' EXIT
mkdir -p "$testdir/bin" "$testdir/repo/scripts"
cp "$here/fpassos-codespaces-preview.sh" "$testdir/repo/scripts/"
cd "$testdir/repo"
git init -q
printf '.env*.local\n' > .gitignore
touch Dockerfile docker-compose.fpassos.homolog.yml docker-compose.fpassos.homolog.https.yml
export MOCK_LOG="$testdir/docker.log"
cat > "$testdir/bin/docker" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "$1" == --host && "$2" == unix:///var/run/docker.sock ]]
[[ -z "${DOCKER_HOST:-}${DOCKER_CONTEXT:-}${FPASSOS_HOMOLOG_DB_PASSWORD:-}${FPASSOS_HOMOLOG_JWT_SECRET:-}${FPASSOS_HOMOLOG_PORT:-}" ]]
printf '%s\n' "$*" >> "$MOCK_LOG"
MOCK
cat > "$testdir/bin/curl" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "${*: -1}" == 'http://127.0.0.1:3032/api/health' ]]
printf '%s' "${MOCK_HEALTH:?defina a resposta de saúde simulada}"
MOCK
chmod +x "$testdir/bin/"*
export PATH="$testdir/bin:$PATH"
export CODESPACES=true GITHUB_REPOSITORY=lincolnmelo2010-ctrl/fpassos-treino- CODESPACE_NAME=fpassos-test GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN=app.github.dev
export DOCKER_HOST=tcp://untrusted.invalid:2375 DOCKER_CONTEXT=foreign FPASSOS_HOMOLOG_DB_PASSWORD=override FPASSOS_HOMOLOG_JWT_SECRET=override FPASSOS_HOMOLOG_PORT=9999
script=scripts/fpassos-codespaces-preview.sh
expect_fail() { if "$@" > "$testdir/fail.log" 2>&1; then echo 'Falha esperada não ocorreu' >&2; exit 1; fi; }
expect_fail env CODESPACES=false bash "$script" start
expect_fail env GITHUB_REPOSITORY=wrong/repo bash "$script" start
expect_fail env GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN=untrusted.invalid bash "$script" start
[[ ! -e "$MOCK_LOG" && ! -e .env.homologacao.local ]]
export MOCK_HEALTH='{"status":"ok"}'
bash "$script" start > "$testdir/start.log"
[[ -f .env.homologacao.local && $(stat -c %a .env.homologacao.local) == 600 ]]
grep -q 'https://fpassos-test-3032.app.github.dev/login' "$testdir/start.log"
grep -q -- 'up -d --build --wait --wait-timeout 240' "$MOCK_LOG"
grep -q -- 'docker-compose.fpassos.homolog.https.yml' "$MOCK_LOG"
cp .env.homologacao.local "$testdir/saved"
bash "$script" start > "$testdir/restart.log"
cmp .env.homologacao.local "$testdir/saved"
if grep -F -f <(cut -d= -f2 "$testdir/saved" | head -n2) "$testdir/start.log" "$testdir/restart.log" "$MOCK_LOG"; then echo 'Segredo exposto' >&2; exit 1; fi
expect_fail env MOCK_HEALTH='{"status":"unavailable"}' bash "$script" start
! grep -q 'prévia pronta' "$testdir/fail.log"
bash "$script" status >/dev/null
bash "$script" stop >/dev/null
grep -q ' ps$' "$MOCK_LOG"; grep -q ' stop$' "$MOCK_LOG"
cmp .env.homologacao.local "$testdir/saved"
printf 'INJECTED=1\n' >> .env.homologacao.local
expect_fail bash "$script" start
[[ $(wc -l < .env.homologacao.local) == 4 ]]
printf 'PASS: guardas de ambiente, daemon local, configuração, segredos, saúde, reinício e parada.\n'
