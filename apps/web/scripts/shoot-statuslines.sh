#!/usr/bin/env bash
# Makes the share pictures of the status line gallery from the HTML of the built page.
# Needs a build in out/. Build again afterwards, so the site gets the pictures.
set -euo pipefail
cd "$(dirname "$0")/.."
dest=public/images/tools/agent-terminal-statuslines
port=8772
export ZENBOOK_SHOT_DIR=$(mktemp -d)
cleanup() {
  ssh zenbook "pid=\$(ss -ltnp 'sport = :$port' | grep -oP 'pid=\K[0-9]+' | head -1); [ -n \"\$pid\" ] && kill \$pid; rm -rf /tmp/statuslines-site" || true
  rm -rf "$ZENBOOK_SHOT_DIR"
}
trap cleanup EXIT
ssh zenbook 'mkdir -p /tmp/statuslines-site'
rsync -a --delete out/ zenbook:/tmp/statuslines-site/
ssh zenbook "cd /tmp/statuslines-site; (setsid nohup python3 -m http.server $port --bind 127.0.0.1 >/dev/null 2>&1 </dev/null &); sleep 1"
# shoot <page> <width> <height> <output> <slugs of the terminals, or 0 for the only one>
shoot() {
  local js="(async()=>{await document.fonts.ready;const all=[...document.querySelectorAll('[role=img][aria-label*=\"status line\"]')];const pick='$5'==='0'?[all[0]]:'$5'.split(',').map(n=>all.find(e=>e.getAttribute('aria-label').startsWith(n)));const box=document.createElement('div');box.style.cssText='position:absolute;left:0;top:0;width:max-content;display:grid;gap:14px';for(const e of pick){const n=e.cloneNode(true);n.style.minWidth='0';box.append(n)}document.documentElement.style.cssText='background:#0d0d0f;overflow:hidden';document.body.replaceChildren(box);document.body.style.cssText='background:#0d0d0f;margin:0';await Promise.all([...box.querySelectorAll('img')].map(i=>i.decode().catch(()=>0)));const r=box.getBoundingClientRect();const z=Math.min(($2-60)/r.width,($3-40)/r.height);box.style.transformOrigin='0 0';box.style.transform='translate('+($2-r.width*z)/2+'px,'+($3-r.height*z)/2+'px) scale('+z+')';return pick.length+' at '+z.toFixed(2)})()"
  vx-zenbook-shot "http://127.0.0.1:$port/tools/agent-terminal-statuslines$1.html" "$2" "$3" --js "$js" --name share >"$ZENBOOK_SHOT_DIR/log" 2>&1 </dev/null
  grep -qE '"result": "[0-9]+ at ' "$ZENBOOK_SHOT_DIR/log" || { cat "$ZENBOOK_SHOT_DIR/log"; echo "$4: not drawn"; exit 1; }
  mkdir -p "$(dirname "$dest/$4")"
  mv "$ZENBOOK_SHOT_DIR"/*-share.png "$dest/$4"
}
for slug in $(node -p "require('./data/statuslines.json').looks.map((l) => l.slug).join(' ')"); do
  shoot "/$slug" 1200 630 "$slug/share.png" 0
done
shoot "" 1200 630 share.png "Grok Night,Gruvbox,Moonlit"
shoot "" 1280 720 card.png "Grok Night,Gruvbox,Moonlit"
