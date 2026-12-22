#!/bin/sh
# Start de dartspellen: kleine webserver, alleen bereikbaar vanaf deze computer, en opent Firefox.
cd "$(dirname "$0")" || exit 1
if ! curl -s -o /dev/null -m 1 http://localhost:4180/start.sh; then
  setsid nohup python3 -m http.server 4180 --bind 127.0.0.1 >/dev/null 2>&1 &
  sleep 1
fi
exec firefox --new-window http://localhost:4180/
