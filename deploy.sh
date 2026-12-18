#!/usr/bin/env bash
# Wild Heaven production deploy: wildheaven.ma + admin.wildheaven.ma on one server.
#
#   ./deploy.sh            build, back up, migrate, (re)start everything
#   ./deploy.sh backup     back up the database and the uploaded images
#   ./deploy.sh status     show the containers
#   ./deploy.sh logs       follow the app and Caddy logs
#
# Needs Docker with the compose plugin. Run it from the Dashboard folder on the server.
set -euo pipefail

cd "$(dirname "$0")"
# Secrets and backups are readable by their owner only.
umask 077

ENV_FILE=".env.production"
SERVER_IP="${SERVER_IP:-191.215.45.43}"
BACKUP_DIR="backups"
KEEP_BACKUPS=14

say()  { printf '\033[1;32m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[!]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[x]\033[0m %s\n' "$*" >&2; exit 1; }

compose() { docker compose --env-file "$ENV_FILE" "$@"; }

random_hex() { head -c "$1" /dev/urandom | od -An -tx1 | tr -d ' \n'; }

check_tools() {
  command -v docker >/dev/null || die "Docker is not installed (https://docs.docker.com/engine/install/)."
  docker compose version >/dev/null 2>&1 || die "The Docker compose plugin is missing (docker compose v2)."
  docker info >/dev/null 2>&1 || die "Cannot talk to Docker. Run as root or add this user to the docker group."
}

create_env() {
  [[ -f "$ENV_FILE" ]] && return
  say "Creating $ENV_FILE with new random secrets"
  local admin_password
  admin_password="$(random_hex 12)"
  cat > "$ENV_FILE" <<ENV
SITE_DOMAIN=wildheaven.ma
ADMIN_DOMAIN=admin.wildheaven.ma
SITE_URL=https://wildheaven.ma
ADMIN_URL=https://admin.wildheaven.ma
DB_PASSWORD=$(random_hex 24)
DB_ROOT_PASSWORD=$(random_hex 24)
JWT_SECRET=$(random_hex 32)
ADMIN_EMAIL=admin@wildheaven.ma
ADMIN_PASSWORD=$admin_password
ENV
  echo
  echo "  First dashboard login (write it down, then change it in the dashboard):"
  echo "    email:    admin@wildheaven.ma"
  echo "    password: $admin_password"
  echo "  It is also in $ENV_FILE. Edit that file now if you want another email."
  echo
}

load_env() {
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
  local name
  for name in SITE_DOMAIN ADMIN_DOMAIN SITE_URL ADMIN_URL DB_PASSWORD DB_ROOT_PASSWORD JWT_SECRET; do
    [[ -n "${!name:-}" && "${!name}" != "change-me" ]] || die "$name is not set in $ENV_FILE."
  done
}

check_dns() {
  local domain ip
  # www.<site> only redirects to the site (deploy/Caddyfile) but needs its own certificate.
  for domain in "$SITE_DOMAIN" "www.$SITE_DOMAIN" "$ADMIN_DOMAIN"; do
    ip="$(getent ahostsv4 "$domain" 2>/dev/null | awk 'NR==1 {print $1}')" || true
    if [[ -z "$ip" ]]; then
      warn "$domain does not resolve yet. HTTPS will start once its A record points to $SERVER_IP."
    elif [[ "$ip" != "$SERVER_IP" ]]; then
      warn "$domain points to $ip, not $SERVER_IP. HTTPS certificates will fail until DNS is fixed."
    fi
  done
}

container_health() {
  local id
  id="$(compose ps -q "$1" 2>/dev/null || true)"
  [[ -n "$id" ]] || { echo "missing"; return; }
  docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id"
}

wait_healthy() {
  local service="$1" tries="${2:-60}" status
  printf 'Waiting for %s' "$service"
  for ((i = 0; i < tries; i++)); do
    status="$(container_health "$service")"
    if [[ "$status" == "healthy" ]]; then echo " ok"; return 0; fi
    printf '.'
    sleep 3
  done
  echo
  compose logs --tail 50 "$service" >&2 || true
  die "$service is not healthy (last status: $status)."
}

backup() {
  mkdir -p "$BACKUP_DIR"
  local stamp
  stamp="$(date +%Y%m%d-%H%M%S)"
  if [[ "$(container_health db)" == "healthy" ]]; then
    say "Backing up the database to $BACKUP_DIR/db-$stamp.sql.gz"
    compose exec -T db sh -c 'exec mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction --routines --triggers "$MARIADB_DATABASE"' \
      | gzip > "$BACKUP_DIR/db-$stamp.sql.gz"
  else
    warn "Database not running: no database backup (normal on the first deploy)."
  fi
  if [[ "$(container_health app)" == "healthy" ]]; then
    say "Backing up uploaded images to $BACKUP_DIR/uploads-$stamp.tar.gz"
    compose exec -T app tar czf - -C /app/storage uploads > "$BACKUP_DIR/uploads-$stamp.tar.gz"
  fi
  prune_backups "db-*.sql.gz"
  prune_backups "uploads-*.tar.gz"
}

# Keep the newest $KEEP_BACKUPS files matching a pattern.
prune_backups() {
  local files
  files="$(find "$BACKUP_DIR" -maxdepth 1 -name "$1" -type f | sort -r | tail -n +$((KEEP_BACKUPS + 1)))"
  [[ -z "$files" ]] || rm -f $files
}

deploy() {
  check_dns
  backup

  say "Building the images"
  compose --profile tools build app migrate

  say "Starting the database"
  compose up -d db
  wait_healthy db 40

  say "Applying database migrations (schema + trips from the old site)"
  compose --profile tools run --rm migrate
  if [[ -n "${ADMIN_EMAIL:-}" && -n "${ADMIN_PASSWORD:-}" ]]; then
    say "Creating the first admin if missing"
    compose --profile tools run --rm migrate npx prisma db seed
  fi

  say "Starting the app and HTTPS proxy"
  compose up -d --remove-orphans app caddy
  wait_healthy app 60

  docker image prune -f >/dev/null || true

  say "Done"
  echo "  Site:      $SITE_URL"
  echo "  Dashboard: $ADMIN_URL"
  echo "  The first visit can take a few seconds while Caddy gets the HTTPS certificates."
}

check_tools
create_env
load_env

case "${1:-deploy}" in
  deploy) deploy ;;
  backup) backup ;;
  status) compose ps ;;
  logs)   compose logs -f --tail 100 app caddy ;;
  *)      die "Unknown command: $1 (use deploy, backup, status or logs)" ;;
esac
