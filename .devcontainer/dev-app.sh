#!/usr/bin/env bash

set -euo pipefail

readonly PRODUCT="${1:-}"
readonly REPOSITORY_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

case "${PRODUCT}" in
  portfolio | studio | admin | auth) ;;
  *)
    printf 'Usage: %s <portfolio|studio|admin|auth>\n' "$0" >&2
    exit 2
    ;;
esac

forwarded_url() {
  local port="$1"
  if [[ "${CODESPACES:-}" == 'true' ]]; then
    printf 'https://%s-%s.%s' \
      "${CODESPACE_NAME:?CODESPACE_NAME is required in Codespaces}" \
      "${port}" \
      "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:?Codespaces forwarding domain is required}"
    return
  fi

  printf 'http://localhost:%s' "${port}"
}

map_secret() {
  local source_name="$1"
  local target_name="$2"
  local value="${!source_name:-}"

  if [[ -n "${value}" ]]; then
    export "${target_name}=${value}"
  fi
}

readonly portfolio_url="$(forwarded_url 3000)"
readonly studio_url="$(forwarded_url 3001)"
readonly admin_url="$(forwarded_url 3002)"
readonly auth_url="$(forwarded_url 3003)"

export NEXT_PUBLIC_AUTH_SESSION_MODE='platform'
export NEXT_PUBLIC_PORTFOLIO_URL="${portfolio_url}"
export NEXT_PUBLIC_STUDIO_URL="${studio_url}"
export NEXT_PUBLIC_ADMIN_URL="${admin_url}"
export NEXT_PUBLIC_AUTH_URL="${auth_url}"
export NEXT_PUBLIC_AUTH_RETURN_ORIGINS="${portfolio_url},${studio_url},${admin_url}"
unset NEXT_PUBLIC_AUTH_COOKIE_DOMAIN

case "${PRODUCT}" in
  portfolio)
    export NEXT_PUBLIC_SITE_URL="${portfolio_url}"
    map_secret CODESPACES_APP_GITHUB_TOKEN GITHUB_TOKEN
    map_secret CODESPACES_CONTACT_RATE_LIMIT_SECRET CONTACT_RATE_LIMIT_SECRET
    map_secret CODESPACES_GOOGLE_RESUME_DOCUMENT_ID GOOGLE_RESUME_DOCUMENT_ID
    map_secret CODESPACES_GOOGLE_SERVICE_ACCOUNT_EMAIL GOOGLE_SERVICE_ACCOUNT_EMAIL
    map_secret CODESPACES_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
    map_secret CODESPACES_RESEND_API_KEY RESEND_API_KEY
    map_secret CODESPACES_RESEND_FROM_EMAIL RESEND_FROM_EMAIL
    map_secret CODESPACES_CLOUDFLARE_API_TOKEN CLOUDFLARE_API_TOKEN
    map_secret CODESPACES_CLOUDFLARE_ZONE_ID CLOUDFLARE_ZONE_ID
    map_secret CODESPACES_CLOUDFLARE_ACCOUNT_API_TOKEN CLOUDFLARE_ACCOUNT_API_TOKEN
    map_secret CODESPACES_CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_ACCOUNT_ID
    map_secret CODESPACES_CLOUDFLARE_WEB_ANALYTICS_SITE_TAG CLOUDFLARE_WEB_ANALYTICS_SITE_TAG
    ;;
  studio)
    export NEXT_PUBLIC_SITE_URL="${studio_url}"
    map_secret CODESPACES_SUPABASE_SERVICE_ROLE_KEY SUPABASE_SERVICE_ROLE_KEY
    map_secret CODESPACES_WORDLE_SEED_SECRET WORDLE_SEED_SECRET
    map_secret CODESPACES_OPENWEATHER_API_KEY NEXT_PUBLIC_OPENWEATHER_API_KEY
    map_secret CODESPACES_APP_GITHUB_TOKEN GITHUB_TOKEN
    ;;
  admin)
    export NEXT_PUBLIC_SITE_URL="${admin_url}"
    map_secret CODESPACES_SUPABASE_SERVICE_ROLE_KEY SUPABASE_SERVICE_ROLE_KEY
    map_secret CODESPACES_VERCEL_TOKEN VERCEL_TOKEN
    map_secret CODESPACES_VERCEL_TEAM_ID VERCEL_TEAM_ID
    map_secret CODESPACES_VERCEL_PROJECT_ID_STUDIO VERCEL_PROJECT_ID_STUDIO
    map_secret CODESPACES_VERCEL_PROJECT_ID_ADMIN VERCEL_PROJECT_ID_ADMIN
    ;;
  auth)
    export NEXT_PUBLIC_SITE_URL="${auth_url}"
    ;;
esac

while IFS='=' read -r variable_name _; do
  unset "${variable_name}"
done < <(env | sed -n 's/^\(CODESPACES_[A-Z0-9_]*\)=.*/\1=/p')

unset TEST_USER_EMAIL TEST_USER_PASSWORD
unset LINKEDIN_CLIENT_ID LINKEDIN_CLIENT_SECRET LINKEDIN_REDIRECT_URI

cd "${REPOSITORY_ROOT}"
exec pnpm --filter "@jayantgoyal/${PRODUCT}-web" dev
