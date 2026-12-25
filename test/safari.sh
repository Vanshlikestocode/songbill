#!/bin/zsh
# run the bench page in real Safari and wait for its report: safari.sh "n=20&threads=1" name [front]
cd "$(dirname $0)/.."; rm -f review/report.json
[ -n "$3" ] && F=(-a) || F=(-g -a); open $F Safari "http://localhost:5959/bench.html?$1"
for i in {1..45}; do [ -f review/report.json ] && break; sleep 1; done
[ -f review/report.json ] && cp review/report.json review/$2.json && echo reported in $i s || { echo no report; osascript -e 'tell application "Safari" to get text of current tab of front window'; }
