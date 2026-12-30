#!/usr/bin/env bash
# Wild Haven production deploy: wildhaven.ma + admin.wildhaven.ma on one server.
#
#   ./deploy.sh                   back up, build, migrate, (re)start everything
#   ./deploy.sh backup            back up the database and the uploaded images
#   ./deploy.sh status            show the containers and the versions kept for a rollback
#   ./deploy.sh logs              follow the app and Caddy logs
#   ./deploy.sh rollback [date]   go back to the version before; the data is not touched
#   ./deploy.sh restore <file>    put back a copy of the database or of the images (backups/…)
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
# Earlier versions of the app kept as wildheaven-app:<date> for ./deploy.sh rollback.
KEEP_VERSIONS=3
# Room for the new images and the backups. A full disk would stop the database.
MIN_FREE_GB="${MIN_FREE_GB:-4}"
# Date of this run: names the backups, and the version of the app that goes with them.
STAMP="$(date +%Y%m%d-%H%M%S)"
# What the deployment is doing, and the version in service: for on_exit, if it stops there.
STEP=""
IN_SERVICE=""

say()  { printf '\033[1;32m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[!]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[x]\033[0m %s\n' "$*" >&2; exit 1; }

compose() { docker compose --env-file "$ENV_FILE" "$@"; }

random_hex() { head -c "$1" /dev/urandom | od -An -tx1 | tr -d ' \n'; }

on_exit() {
  local code=$?
  [[ $code -ne 0 ]] || return 0
  # The images just built are not in service: `latest` is the running version again.
  if [[ "$STEP" == "prepare" || "$STEP" == "migrate" ]] && [[ -n "$IN_SERVICE" ]]; then use_version "$IN_SERVICE"; fi
  case "$STEP" in
    prepare) warn "The deployment stopped before any change: the site still runs the same version." ;;
    migrate) warn "A migration failed. The site still runs the same version, but no other one can be deployed"
             warn "until the database is put back: ./deploy.sh restore $BACKUP_DIR/db-$STAMP.sql.gz" ;;
    start)   warn "The new version does not start. Go back to the one before with: ./deploy.sh rollback" ;;
    restore) warn "The database is not complete. Run the same command again, or restore the newest"
             warn "copy, made just before this restoration: $BACKUP_DIR/db-$STAMP.sql.gz" ;;
  esac
}
trap on_exit EXIT
# A connection that is cut, a server that restarts: the same end as a failure.
trap 'exit 129' HUP
trap 'exit 143' TERM

check_tools() {
  command -v docker >/dev/null || die "Docker is not installed (https://docs.docker.com/engine/install/)."
  docker compose version >/dev/null 2>&1 || die "The Docker compose plugin is missing (docker compose v2)."
  docker info >/dev/null 2>&1 || die "Cannot talk to Docker. Run as root or add this user to the docker group."
}

create_env() {
  [[ -f "$ENV_FILE" ]] && return
  # New secrets cannot open an existing database: the file was lost, or this is another folder.
  if docker volume inspect wildheaven_db-data >/dev/null 2>&1; then
    die "$ENV_FILE is missing but the database exists. Put the file back in $PWD (copy on your computer)."
  fi
  say "Creating $ENV_FILE with new random secrets"
  local admin_password
  admin_password="$(random_hex 12)"
  cat > "$ENV_FILE" <<ENV
# Keep the single quotes: without them, some characters of a password would be read as commands.
SITE_DOMAIN='wildhaven.ma'
ADMIN_DOMAIN='admin.wildhaven.ma'
SITE_URL='https://wildhaven.ma'
ADMIN_URL='https://admin.wildhaven.ma'
DB_PASSWORD='$(random_hex 24)'
DB_ROOT_PASSWORD='$(random_hex 24)'
JWT_SECRET='$(random_hex 32)'
ADMIN_EMAIL='admin@wildhaven.ma'
ADMIN_PASSWORD='$admin_password'
ENV
  echo
  echo "  First dashboard login (write it down, then change it in the dashboard):"
  echo "    email:    admin@wildhaven.ma"
  echo "    password: $admin_password"
  echo "  It is also in $ENV_FILE. Edit that file now if you want another email."
  echo
}

load_env() {
  [[ -f "$ENV_FILE" ]] || die "No $ENV_FILE in $PWD: is it the folder of the site?"
  chmod 600 "$ENV_FILE"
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

check_space() {
  local dir free
  dir="$(docker info --format '{{.DockerRootDir}}' 2>/dev/null || true)"
  [[ -d "$dir" ]] || dir="."
  free="$(df -Pk "$dir" | awk 'NR==2 {print int($4 / 1048576)}')"
  (( free >= MIN_FREE_GB )) || die "Only $free GB free on the disk ($MIN_FREE_GB needed). See: docker system df"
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

start_db() {
  [[ "$(container_health db)" != "healthy" ]] || return 0
  say "Starting the database"
  compose up -d db
  wait_healthy db 40
}

# mariadb-dump writes this last: without it, the copy was cut short.
is_complete_dump() { gunzip -c "$1" 2>/dev/null | tail -n 1 | grep -q "Dump completed"; }

backup() {
  local file
  mkdir -p "$BACKUP_DIR"
  [[ "$(container_health db)" == "healthy" ]] || die "The database is not running: no backup was made."

  file="$BACKUP_DIR/db-$STAMP.sql.gz"
  say "Backing up the database to $file"
  # Without the rows that count each visitor once a day: they are deleted the next day, a copy must not keep them.
  compose exec -T db sh -c 'exec mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction --routines --triggers \
      --ignore-table-data="$MARIADB_DATABASE.AnalyticsSeen" --ignore-table-data="$MARIADB_DATABASE.AnalyticsSalt" "$MARIADB_DATABASE"' \
    | gzip > "$file.part"
  is_complete_dump "$file.part" || die "The database backup is not complete ($file.part)."
  mv "$file.part" "$file"

  # The images live in a volume: a one-off container reads it, whatever the state of the app.
  if docker image inspect wildheaven-app:latest >/dev/null 2>&1; then
    file="$BACKUP_DIR/uploads-$STAMP.tar.gz"
    say "Backing up uploaded images to $file"
    # tar answers 1 when a photo arrives during the copy: the archive is still good.
    compose run --rm --no-deps -T app tar czf - -C /app/storage uploads > "$file.part" || [[ $? -eq 1 ]]
    tar tzf "$file.part" >/dev/null || die "The backup of the images is not complete ($file.part)."
    mv "$file.part" "$file"
  fi
}

# Keeps the newest $KEEP_BACKUPS copies of each kind. Never during a restoration: it may be reading the oldest one.
prune_backups() {
  local pattern files
  # Copies that were cut short: they hold customers' data and are of no use.
  find "$BACKUP_DIR" -maxdepth 1 -name '*.part' -type f -mtime +0 -exec rm -f {} +
  for pattern in "db-*.sql.gz" "uploads-*.tar.gz"; do
    files="$(find "$BACKUP_DIR" -maxdepth 1 -name "$pattern" -type f | sort -r | tail -n +$((KEEP_BACKUPS + 1)))"
    [[ -z "$files" ]] || rm -f $files
  done
}

image_id() { docker image inspect --format '{{.Id}}' "$1" 2>/dev/null || true; }
running_image() { docker inspect --format '{{.Image}}' "$(compose ps -aq app)" 2>/dev/null || true; }
# Newest first.
kept_versions() { docker image ls wildheaven-app --format '{{.Tag}}' | grep -E '^[0-9]{8}-[0-9]{6}$' | sort -r || true; }

# The version in service stays on the server under the date of this run, and no longer under an earlier one:
# the newest version kept is then always the last that worked, even after one that was given up.
keep_version() {
  local id tag
  [[ "$(container_health app)" == "healthy" ]] || return 0
  id="$(running_image)"
  docker tag "$id" "wildheaven-app:$STAMP"
  docker tag wildheaven-migrate:latest "wildheaven-migrate:$STAMP" 2>/dev/null || true
  IN_SERVICE="$STAMP"
  for tag in $(kept_versions); do
    if [[ "$tag" != "$STAMP" && "$(image_id "wildheaven-app:$tag")" == "$id" ]]; then forget_version "$tag"; fi
  done
}

forget_version() { docker image rm "wildheaven-app:$1" "wildheaven-migrate:$1" >/dev/null 2>&1 || true; }

# The app and its migrations go together: `latest` is what docker compose starts.
use_version() {
  docker tag "wildheaven-app:$1" wildheaven-app:latest
  docker tag "wildheaven-migrate:$1" wildheaven-migrate:latest 2>/dev/null || true
}

prune_versions() {
  local tag
  for tag in $(kept_versions | tail -n +$((KEEP_VERSIONS + 1))); do forget_version "$tag"; done
}

# The first visitor of each page would wait for its main photo, resized on demand.
warm_up() {
  say "Preparing the pages and photos (a few minutes the first time; the site is already open)"
  compose exec -T app node --input-type=module - < deploy/warm-up.mjs || warn "Some photos will be prepared at their first visit."
}

# Caddy keeps the Caddyfile it started with: Docker mounts that one file, and git replaces it.
apply_caddyfile() {
  if compose exec -T caddy cat /etc/caddy/Caddyfile 2>/dev/null | cmp -s - deploy/Caddyfile; then return; fi
  say "Applying deploy/Caddyfile"
  compose restart caddy
}

deploy() {
  STEP="prepare"
  check_dns
  check_space
  compose --profile tools config -q
  start_db
  backup
  prune_backups
  keep_version

  say "Building the images"
  compose --profile tools build app migrate

  # Applies a change of docker-compose.yml, if any.
  compose up -d db
  wait_healthy db 40

  STEP="migrate"
  say "Applying database migrations"
  compose --profile tools run --rm migrate
  if [[ -n "${ADMIN_EMAIL:-}" && -n "${ADMIN_PASSWORD:-}" ]]; then
    say "Creating the first admin if missing"
    compose --profile tools run --rm migrate npx prisma db seed
  fi

  STEP="start"
  say "Starting the app and HTTPS proxy"
  compose up -d --remove-orphans app caddy
  wait_healthy app 60
  STEP=""

  apply_caddyfile
  prune_versions
  docker image prune -f >/dev/null || true
  docker builder prune -f --filter until=336h >/dev/null || true
  warm_up

  say "Done"
  echo "  Site:      $SITE_URL"
  echo "  Dashboard: $ADMIN_URL"
  echo "  The first visit can take a few seconds while Caddy gets the HTTPS certificates."
}

rollback() {
  local wanted="${1:-}" running tag
  running="$(running_image)"
  if [[ -z "$wanted" ]]; then
    for tag in $(kept_versions); do
      if [[ "$(image_id "wildheaven-app:$tag")" != "$running" ]]; then wanted="$tag"; break; fi
    done
  fi
  [[ -n "$wanted" && -n "$(image_id "wildheaven-app:$wanted")" ]] \
    || die "No such version on this server (./deploy.sh status lists them)."
  [[ "$(image_id "wildheaven-app:$wanted")" != "$running" ]] || die "This version is already in service."
  # So that `rollback` can also come back to the version in service now.
  keep_version

  say "Going back to the version in service until $wanted (the data is not touched)"
  use_version "$wanted"
  compose up -d --no-build --no-deps app
  wait_healthy app 60
  say "Done"
}

confirm() {
  local answer=""
  warn "$1"
  read -r -p "Type YES to continue: " answer || true
  [[ "$answer" == "YES" ]] || die "Nothing was changed."
}

restore() {
  local file="${1:-}"
  [[ -f "$file" ]] || die "Which copy? ./deploy.sh restore backups/db-<date>.sql.gz (or uploads-<date>.tar.gz)"
  case "$(basename "$file")" in
    db-*.sql.gz)
      is_complete_dump "$file" || die "$file is not a complete copy of the database."
      confirm "Everything written since this copy (bookings, messages, reviews, changes) will be lost."
      start_db
      backup
      STEP="restore"
      compose stop app
      # Into an empty database: tables added since the copy would block the next migrations.
      compose exec -T db sh -c 'exec mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" -e "DROP DATABASE \`$MARIADB_DATABASE\`; CREATE DATABASE \`$MARIADB_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"'
      gunzip -c "$file" | compose exec -T db sh -c 'exec mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" --default-character-set=utf8mb4 "$MARIADB_DATABASE"'
      STEP=""
      # Migrations of the version in service that the copy does not have yet.
      compose --profile tools run --rm migrate || warn "A migration failed on this copy."
      # A new start also empties the cache of the public pages.
      compose up -d --no-build --no-deps app
      wait_healthy app 60
      ;;
    uploads-*.tar.gz)
      tar tzf "$file" >/dev/null || die "$file is damaged."
      confirm "The images of this copy will be put back; the ones added since are kept."
      compose run --rm --no-deps -T app tar xzf - -C /app/storage < "$file"
      ;;
    *) die "Not a copy made by ./deploy.sh backup: $file" ;;
  esac
  say "Done"
}

status() {
  local running tag note
  compose ps
  echo
  echo "Versions kept for ./deploy.sh rollback (date they were replaced):"
  running="$(running_image)"
  for tag in $(kept_versions); do
    note=""
    [[ "$(image_id "wildheaven-app:$tag")" != "$running" ]] || note="  in service"
    echo "  $tag$note"
  done
}

check_tools
[[ "${1:-deploy}" != "deploy" ]] || create_env
load_env

case "${1:-deploy}" in
  deploy)   deploy ;;
  backup)   backup; prune_backups ;;
  status)   status ;;
  logs)     compose logs -f --tail 100 app caddy ;;
  rollback) rollback "${2:-}" ;;
  restore)  restore "${2:-}" ;;
  *)        die "Unknown command: $1 (use deploy, backup, status, logs, rollback or restore)" ;;
esac
