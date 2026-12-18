FROM searxng/searxng@sha256:2c7656ab9a5f6d50783c9345174d126c070de859ac784045b603b90db7effcd0

# The upstream curl browser profiles time out on this host. Use the standard
# TLS client for all engines, including those that select their own profile.
# Fail the build on an incompatible upstream change. Keep verification on.
RUN .venv/bin/python - <<'PY'
from pathlib import Path
import compileall
client = Path("searx/network/client.py")
source = client.read_text()
setting = 'use_impersonate = impersonate not in ("", NO_IMPERSONATE)'
if source.count(setting) != 1:
    raise SystemExit("Check the upstream SearXNG transport before upgrading")
client.write_text(source.replace(setting, 'use_impersonate = False'))
if not compileall.compile_file(str(client), force=True, quiet=1):
    raise SystemExit("SearXNG client compilation failed")
PY
