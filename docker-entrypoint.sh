#!/bin/sh
set -e

APP_PORT="${PORT:-8080}"
sed -ri "s/Listen 80/Listen ${APP_PORT}/" /etc/apache2/ports.conf
sed -ri "s/:80>/:${APP_PORT}>/" /etc/apache2/sites-available/000-default.conf

if [ -z "${APP_KEY:-}" ]; then
  APP_KEY="base64:$(head -c 32 /dev/urandom | base64 | tr -d '\n')"
  export APP_KEY
  echo "WARNING: APP_KEY was not set; generated an ephemeral key for this container."
fi

php artisan config:clear >/dev/null 2>&1 || true

attempt=1
until php artisan migrate --force --no-interaction; do
  if [ "$attempt" -ge 10 ]; then
    echo "ERROR: database unreachable after 10 attempts" >&2
    exit 1
  fi
  echo "Waiting for database (attempt ${attempt})..."
  attempt=$((attempt + 1))
  sleep 3
done

if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
  echo "Seeding demo data (SEED_ON_BOOT=true)..."
  php artisan db:seed --force --no-interaction
fi

php artisan config:cache >/dev/null 2>&1 || true

chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
