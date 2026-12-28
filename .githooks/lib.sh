# Shared setup for the Git hooks in this folder (sourced, not run directly).

# Use the Node version from .nvmrc, also when committing from an editor
# whose PATH doesn't have it.
# (nvm doesn't work under `set -e`, so it is switched off while nvm loads.)
if [ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
  set +e
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" --no-use
  nvm use --silent >/dev/null 2>&1
  set -e
fi

need=$(cut -d. -f1 .nvmrc)
have=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
if [ "$have" -lt "$need" ]; then
  echo "✘ Git hook needs Node $need (from .nvmrc), found $(node -v 2>/dev/null || echo none). Run: nvm install" >&2
  exit 1
fi

# run "<description>" <command...>: prints a short status line, full output only on failure.
run() {
  label=$1
  shift
  printf '• %s... ' "$label"
  log=$(mktemp)
  if "$@" >"$log" 2>&1; then
    echo "ok"
    rm -f "$log"
  else
    echo "FAILED"
    cat "$log"
    rm -f "$log"
    echo "" >&2
    echo "✘ $label failed. Fix it and try again (or skip the check once with --no-verify)." >&2
    exit 1
  fi
}
