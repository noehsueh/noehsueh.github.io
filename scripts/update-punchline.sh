#!/usr/bin/env bash
# Copy the latest Punchline data story into static/punchline and publish it.
#
#   scripts/update-punchline.sh             copy, commit and push (goes live)
#   scripts/update-punchline.sh --no-push   copy only, to look at it first
#
# Copies the working folder as it is now, including uncommitted edits.
# Set PUNCHLINE_SRC if the story moves.
set -euo pipefail

site="$(cd "$(dirname "$0")/.." && pwd)"
src="${PUNCHLINE_SRC:-$site/../../Courses/ADA/ADA-Project/ada-2026-project-1PracticeMakes1000Perfect/data_story/web}"
dst="$site/static/punchline"
push=1
case "${1:-}" in
  "") ;;
  --no-push) push=0 ;;
  *) echo "Usage: $0 [--no-push]" >&2; exit 2 ;;
esac

[[ -f "$src/index.html" && -f "$src/js/content.js" ]] || { echo "Story not found in $src" >&2; exit 1; }
if (( push )) && [[ "$(git -C "$site" branch --show-current)" != main ]]; then
  echo "Switch the website repo to main first." >&2; exit 1
fi

mkdir -p "$dst/data" "$dst/sources"
for dir in css js assets data/notebook; do
  rsync -a --delete --exclude .DS_Store "$src/$dir/" "$dst/$dir/"
done
cp "$src/index.html" "$dst/index.html"

# Finish the copy: only the linked downloads, fresh file versions, and noindex.
python3 - "$src" "$dst" <<'PY'
import hashlib, pathlib, re, shutil, sys
src, dst = map(pathlib.Path, sys.argv[1:])

linked = set(re.findall(r'sources/([\w.-]+\.\w+)', (dst / 'js/content.js').read_text('utf-8')))
for old in (dst / 'sources').iterdir():
    if old.name not in linked:
        old.unlink()
for name in linked:
    shutil.copy2(src / 'sources' / name, dst / 'sources' / name)

page = (dst / 'index.html').read_text('utf-8')
page = re.sub(
    r'(href|src)="((?:css|js)/[\w-]+\.(?:css|js))(?:\?v=\w+)?"',
    lambda m: '%s="%s?v=%s"' % (m[1], m[2], hashlib.md5((dst / m[2]).read_bytes()).hexdigest()[:8]),
    page)
if 'name="robots"' not in page:
    page, n = re.subn(r'(<meta name="viewport"[^>]*>\n)', r'\1<meta name="robots" content="noindex">\n', page, count=1)
    if n != 1:
        sys.exit('Could not add the noindex tag to index.html')
(dst / 'index.html').write_text(page, 'utf-8')
PY

if (( ! push )); then
  echo "Copied, not published. Changes:"
  git -C "$site" status --short -- static/punchline
  exit 0
fi

git -C "$site" add -- static/punchline
if git -C "$site" diff --cached --quiet -- static/punchline; then
  echo "No changes to the story."
else
  git -C "$site" commit -q -m "Update Punchline data story" -- static/punchline
fi
git -C "$site" push origin main
echo "Pushed. Live in a minute or two at https://noehsueh.github.io/punchline/"
