# Uso: bash test/run.sh <cartella per log e immagini>. Ogni parte gira in un Chrome temporaneo.
C="/c/Program Files/Google/Chrome/Application/chrome.exe"; T=(filtri ai registro pannello nuovi vero griglia blocco rotella cento altrove righe menu iscrizioni)
# La parte "griglia" usa una copia puntata sulla pagina di un canale: la homepage senza accesso è vuota.
G="$1/ext-griglia"; rm -rf "$G"; cp -r better-youtube "$G"
sed -i "s/page-subtype=\"home\"/page-subtype=\"channels\"/g; s#=== '/'#=== '/@MrBeast/videos'#g; s#!== '/'#!== '/@MrBeast/videos'#g" "$G/content.js" "$G/home.css"
# Misura quanto dura ogni passaggio, per la parte "rotella".
sed -i 's/^  function applica() {/  function applica() { const t0 = performance.now(); applica0(); performance.measure("by", { start: t0 }); }\n  function applica0() {/' "$G/content.js"
# Sette alla volta: con più Chrome insieme il computer rallenta e le prove con tempi stretti falliscono a caso.
for ((g = 0; g < ${#T[@]}; g += 7)); do
  pids=()
  for t in "${T[@]:g:7}"; do timeout 90 node test/e2e.mjs "$C" "$([[ $t =~ griglia|blocco|rotella|cento ]] && echo "$G" || echo better-youtube)" $t "$1/$t.png" > "$1/$t.log" 2>&1 & pids+=($!); done
  for i in "${!pids[@]}"; do t=${T[g + i]}; wait ${pids[$i]}; echo "== $t exit $?"; cat "$1/$t.log"; done
done
