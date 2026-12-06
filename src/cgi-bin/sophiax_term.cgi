#!/bin/sh
# Sophia X web terminal CGI (busybox ash). Password stored in /tmp (writable).
# QUERY_STRING: a=status | a=init | a=exec (default exec)
# POST body: line1=password, line2=cwd, rest=command
PW_FILE=/tmp/sophiax_term.pw
printf 'Content-Type: text/plain\r\n'
printf 'Cache-Control: no-store\r\n'
printf 'X-Content-Type-Options: nosniff\r\n'
printf '\r\n'

act=exec
case "$QUERY_STRING" in
  *a=status*) act=status ;;
  *a=init*)   act=init ;;
  *a=exec*)   act=exec ;;
esac

# status needs no request body -> handle before reading stdin (fixes GET)
if [ "$act" = status ]; then
  if [ -f "$PW_FILE" ]; then echo "SET"; else echo "UNSET"; fi
  exit 0
fi

# read body (init/exec)
IFS= read -r PW
IFS= read -r REQCWD
CMD=`cat`
PW=`printf '%s' "$PW" | tr -d '\r'`
REQCWD=`printf '%s' "$REQCWD" | tr -d '\r'`

if [ "$act" = init ]; then
  if [ -f "$PW_FILE" ]; then echo "ERR already-set"; exit 0; fi
  if [ -z "$PW" ]; then echo "ERR empty"; exit 0; fi
  if printf '%s' "$PW" > "$PW_FILE" 2>/dev/null; then
    chmod 600 "$PW_FILE" 2>/dev/null; echo "OK"
  else
    echo "ERR write-failed"
  fi
  exit 0
fi

# exec
if [ ! -f "$PW_FILE" ]; then echo "ERR no-password-set"; exit 0; fi
GOOD=`cat "$PW_FILE" 2>/dev/null`
if [ "$PW" != "$GOOD" ] || [ -z "$PW" ]; then printf 'AUTHFAIL'; exit 0; fi

[ -z "$REQCWD" ] && REQCWD=/
cd "$REQCWD" 2>/dev/null || cd /
TMP=/tmp/sx.$$.out
eval "$CMD" > "$TMP" 2>&1
RC=$?
NEWCWD=`pwd`
cat "$TMP"
rm -f "$TMP"
printf '\n__SXEND__%s__%s__\n' "$RC" "$NEWCWD"
exit 0
