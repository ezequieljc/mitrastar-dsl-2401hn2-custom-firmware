
### ---- Sophia X persistent extension (begin) ---- ###
# /app is writable flash (yaffs2) mounted earlier and survives reboots.
/bin/mkdir -p /app/web /app/log 2>/dev/null
# Live-editable Sophia X UI: when /app/web/.enable exists, overlay it on the baked UI.
if [ -f /app/web/.enable ] ; then
    /bin/mount -o bind /app/web /usr/shared/web/cgi-bin/html_sophia/sophiax 2>/dev/null
fi
# Optional full-shell telnet (off by default): touch /app/telnet.enable to turn on.
if [ -f /app/telnet.enable ] ; then
    ( telnetd -l /bin/sh 2>/dev/null & ) 2>/dev/null
fi
# User autostart: anything in /app/autostart.sh runs at boot. Edit it live via the web terminal.
if [ -x /app/autostart.sh ] ; then
    /app/autostart.sh > /app/log/autostart.log 2>&1 &
fi
### ---- Sophia X persistent extension (end) ---- ###
