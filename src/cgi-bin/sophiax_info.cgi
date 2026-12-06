#!/bin/sh
# Sophia X device-info CGI -> clean JSON (busybox 1.26 compatible; all stderr suppressed)
printf 'Content-Type: application/json\r\n'
printf 'Cache-Control: no-store\r\n'
printf '\r\n'

esc() { printf '%s' "$1" | tr -d '\r\n' | sed 's/\\/ /g; s/"/ /g'; }

MODEL=DSL-2401HN2-E1C
FW=`cat /etc/version 2>/dev/null`
[ -z "$FW" ] && FW=`/userfs/bin/tcapi get Info_Entry SwVer 2>/dev/null | grep -v 'no attribute' 2>/dev/null`
[ -z "$FW" ] && FW=BR_SA_g003_114WUQ0b19
UN=`uname -a 2>/dev/null`
UP=`uptime 2>/dev/null`
MEMFREE=`awk '/^MemFree/{print $2; exit}' /proc/meminfo 2>/dev/null`
MEMTOTAL=`awk '/^MemTotal/{print $2; exit}' /proc/meminfo 2>/dev/null`
LOAD=`cut -d' ' -f1-3 /proc/loadavg 2>/dev/null`
WANIP=`ifconfig ppp0 2>/dev/null | sed -n 's/.*inet addr:\([0-9.]*\).*/\1/p'`
[ -z "$WANIP" ] && WANIP=`ifconfig nas0 2>/dev/null | sed -n 's/.*inet addr:\([0-9.]*\).*/\1/p'`
[ -z "$WANIP" ] && WANIP=`ifconfig nas8 2>/dev/null | sed -n 's/.*inet addr:\([0-9.]*\).*/\1/p'`
[ -z "$WANIP" ] && WANIP="-"
MAC=`ifconfig 2>/dev/null | awk '/HWaddr/{print $NF; exit}'`
[ -z "$MAC" ] && MAC=00:11:22:33:44:55

printf '{"model":"%s","fw":"%s","soc":"EcoNet EN7510","uname":"%s","uptime":"%s","memfree_kb":"%s","memtotal_kb":"%s","load":"%s","wan_ip":"%s","mac":"%s"}' \
  "`esc \"$MODEL\"`" "`esc \"$FW\"`" "`esc \"$UN\"`" "`esc \"$UP\"`" \
  "`esc \"$MEMFREE\"`" "`esc \"$MEMTOTAL\"`" "`esc \"$LOAD\"`" "`esc \"$WANIP\"`" "`esc \"$MAC\"`"
exit 0
