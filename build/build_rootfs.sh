#!/bin/sh
# Remonta o rootfs (squashfs v4.0 LZMA) com os arquivos do Sophia X injetados.
#
# Faz extracao + modificacao + repack numa UNICA sessao do fakeroot, senao os
# 68 device nodes (/dev) se perdem (usuario normal nao cria no de dispositivo).
#
# Uso:
#   ./build_rootfs.sh <stock.bin> <saida_rootfs.sqfs>
#
# Variaveis de ambiente:
#   SQFSTOOLS  diretorio com mksquashfs/unsquashfs que suportam LZMA (comp id 2).
#              Use o firmware-mod-kit: src/others/squashfs-4.0-realtek
#              (veja build/README.md)
#   SRC        diretorio com os arquivos do Sophia X (default: ../src)
#
# Requisitos: fakeroot, e o mksquashfs/unsquashfs LZMA do firmware-mod-kit.
set -e

STOCK="$1"
OUT="$2"
[ -n "$STOCK" ] && [ -n "$OUT" ] || { echo "uso: build_rootfs.sh <stock.bin> <saida.sqfs>"; exit 1; }

HERE=$(cd "$(dirname "$0")" && pwd)
SRC="${SRC:-$HERE/../src}"
SQFSTOOLS="${SQFSTOOLS:?defina SQFSTOOLS apontando p/ o dir do mksquashfs LZMA (firmware-mod-kit/src/others/squashfs-4.0-realtek)}"
MKSQ="$SQFSTOOLS/mksquashfs"
UNSQ="$SQFSTOOLS/unsquashfs"
[ -x "$MKSQ" ] && [ -x "$UNSQ" ] || { echo "erro: mksquashfs/unsquashfs nao encontrados em $SQFSTOOLS"; exit 1; }

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

# 1) localiza o squashfs no stock (offset = 512 + off48) e extrai so a regiao
python3 - "$STOCK" "$WORK/rootfs.sqfs" <<'PY'
import struct, sys
d = open(sys.argv[1], "rb").read()
off48 = struct.unpack(">I", d[48:52])[0]
off264 = struct.unpack(">I", d[264:268])[0]
start = 512 + off48
end = 256 + off264            # fim do squashfs (antes do footer)
assert d[start:start+4] == b"hsqs", "squashfs nao encontrado"
open(sys.argv[2], "wb").write(d[start:end])
PY

# 2) tudo abaixo roda sob UM fakeroot (preserva device nodes e dono root)
fakeroot sh -c '
  set -e
  "'"$UNSQ"'" -d "'"$WORK"'/root" "'"$WORK"'/rootfs.sqfs" >/dev/null

  CGI="'"$WORK"'/root/usr/shared/web/cgi-bin"
  UI="$CGI/html_sophia/sophiax"
  mkdir -p "$UI"
  cp "'"$SRC"'/cgi-bin/sophiax_term.cgi" "$CGI/"
  cp "'"$SRC"'/cgi-bin/sophiax_info.cgi" "$CGI/"
  cp "'"$SRC"'/cgi-bin/html_sophia/sophiax/index.html" "$UI/"
  cp "'"$SRC"'/cgi-bin/html_sophia/sophiax/sophiax.css" "$UI/"
  cp "'"$SRC"'/cgi-bin/html_sophia/sophiax/sophiax.js" "$UI/"

  # (opcional) gancho de boot em /dev/mtdblock* fica a cargo de quem quiser
  # persistencia; no DSL-2401HN2 testado NAO ha /app gravavel. Veja o README.

  # Remove binarios de debug/estatistica sem uso na UI, pra a imagem caber na
  # particao rootfs (0x00aa7eb0 = ~10.66 MB). Sao opcionais e nada do sistema
  # base os referencia. Sem isso o squashfs estoura a particao por ~67 KB.
  rm -f "'"$WORK"'/root/usr/sbin/strace" \
        "'"$WORK"'/root/usr/sbin/mpstat" \
        "'"$WORK"'/root/usr/sbin/sftp" \
        "'"$WORK"'/root/usr/sbin/sftp-server"

  chmod 755 "$CGI/sophiax_term.cgi" "$CGI/sophiax_info.cgi"
  chmod 644 "$UI/index.html" "$UI/sophiax.css" "$UI/sophiax.js"
  chown -R 0:0 "$CGI/sophiax_term.cgi" "$CGI/sophiax_info.cgi" "$UI"

  # -nopad e OBRIGATORIO (o tamanho do arquivo tem que bater com bytes_used)
  "'"$MKSQ"'" "'"$WORK"'/root" "'"$OUT"'" -comp lzma -b 131072 -noappend -nopad >/dev/null
'

echo "rootfs remontado: $OUT"
"$UNSQ" -s "$OUT" | grep -iE 'valid|Compression|Block|inodes'
