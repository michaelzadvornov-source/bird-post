#!/bin/zsh
set -eu
cd -- "${0:A:h}"
for runner in "${commands[node]:-}" /opt/homebrew/bin/node /usr/local/bin/node "/Applications/ChatGPT.app/Contents/Resources/node"; do
  if [[ -x "$runner" ]] && "$runner" -e 'process.exit(parseInt(process.versions.node) >= 24 ? 0 : 1)' ; then
    echo 'Локальная игра без списаний. Для остановки нажмите Ctrl+C.'
    exec env DEMO=1 PORT=8787 "$runner" server/index.js --open-demo
  fi
done
echo 'Нужен Node.js 24 или новее. Установите его с https://nodejs.org/'
read -r '?Нажмите Enter для выхода.'
