#!/usr/bin/env python3
"""
Remonta uma imagem de firmware do MitraStar DSL-2401HN2-E1C trocando o
squashfs (rootfs) por um novo e recalculando TODOS os campos do cabecalho
que dependem do payload.

Uso:
    python3 build_image.py <stock.bin> <novo_rootfs.sqfs> <saida.bin>

<stock.bin>        imagem de firmware original do seu aparelho (referencia)
<novo_rootfs.sqfs> squashfs v4.0 LZMA remontado (ver build_rootfs.sh)
<saida.bin>        imagem resultante, pronta pra subir no upgrade web

Layout da imagem (offsets absolutos, campos u32 big-endian):
    [0:256]      cabecalho externo
    [256:512]    cabecalho "2RDH"
    [512:SQ]     kernel (nao mexemos)        SQ = 512 + off48
    [SQ:SQfim]   squashfs (rootfs)           <- substituido
    [SQfim:EOF]  footer (ROMFILE, reaproveitado byte a byte)

Campos recalculados (todos validados contra 3 versoes de firmware oficiais):
    off32  = tamanho total do arquivo
    off40  = squashfs bytes_used
    off52  = off36 + off40
    off128 = ~crc32(squashfs)     (complementado)
    off132 = ~crc32(kernel)       (complementado)
    off264 = off48 + off40 + 256  (comprimento do payload no 2RDH)
    off268 = ~crc32(payload[512:256+off264])
    off336 = off48                (copia no 2RDH)
    off340 = off40                (copia no 2RDH)
Constantes mantidas do stock: off28, off36, off44, off48, off56, off60,
magic "2RDH", off260, string de versao. O footer (23526 bytes) e reaproveitado.
O squashfs TEM que ser gerado sem padding (-nopad), senao sqfile != off40.
"""
import struct
import sys
import zlib

FOOTER_LEN = 23526   # off56, tamanho do footer ROMFILE


def be(v):
    return struct.pack(">I", v & 0xFFFFFFFF)


def ncrc(b):
    """CRC32 complementado, como o fabricante guarda."""
    return (zlib.crc32(bytes(b)) ^ 0xFFFFFFFF) & 0xFFFFFFFF


def main():
    if len(sys.argv) != 4:
        sys.exit("uso: build_image.py <stock.bin> <novo_rootfs.sqfs> <saida.bin>")
    stock_path, sqfs_path, out_path = sys.argv[1:4]

    stock = open(stock_path, "rb").read()
    newsq = open(sqfs_path, "rb").read()

    off48 = struct.unpack(">I", stock[48:52])[0]   # offset do squashfs no payload
    off36 = struct.unpack(">I", stock[36:40])[0]   # "tamanho" do kernel
    sq_abs = 512 + off48                            # inicio absoluto do squashfs

    if stock[sq_abs:sq_abs + 4] != b"hsqs":
        sys.exit("erro: nao achei o squashfs no offset esperado do stock")
    if newsq[:4] != b"hsqs":
        sys.exit("erro: o arquivo rootfs nao e um squashfs")

    head_kernel = stock[:sq_abs]        # cabecalhos + kernel (intactos)
    footer = stock[-FOOTER_LEN:]        # footer reaproveitado

    img = bytearray(head_kernel + newsq + footer)
    filesize = len(img)
    sq_used = struct.unpack("<Q", newsq[40:48])[0]  # bytes_used (little-endian no squashfs)
    off264 = filesize - (256 + FOOTER_LEN)

    kstart, kend = 512, 512 + off48       # regiao do kernel
    sqstart, sqend = kend, 256 + off264   # regiao do squashfs

    img[32:36] = be(filesize)
    img[40:44] = be(sq_used)
    img[52:56] = be(off36 + sq_used)
    img[128:132] = be(ncrc(img[sqstart:sqend]))
    img[132:136] = be(ncrc(img[kstart:kend]))
    img[264:268] = be(off264)
    img[268:272] = be(ncrc(img[512:256 + off264]))
    img[336:340] = be(off48)
    img[340:344] = be(sq_used)

    open(out_path, "wb").write(img)

    # conferencia das invariantes (as mesmas que o stock respeita)
    g = lambda o: struct.unpack(">I", img[o:o + 4])[0]
    checks = {
        "off32 == filesize":        g(32) == filesize,
        "off52 == off36+off40":     g(52) == off36 + sq_used,
        "off264 == off48+off40+256": g(264) == off48 + sq_used + 256,
        "off268 == ~crc(payload)":  g(268) == ncrc(img[512:256 + off264]),
        "off128 == ~crc(squashfs)": g(128) == ncrc(img[sqstart:sqend]),
        "off132 == ~crc(kernel)":   g(132) == ncrc(img[kstart:kend]),
        "off336 == off48":          g(336) == off48,
        "off340 == off40":          g(340) == sq_used,
        "sqfile == off40 (nopad)":  (filesize - 512 - off48 - FOOTER_LEN) == sq_used,
    }
    print("imagem:", out_path, "(%d bytes)" % filesize)
    for name, ok in checks.items():
        print("  [%s] %s" % ("OK" if ok else "FALHOU", name))
    if not all(checks.values()):
        sys.exit("erro: alguma invariante falhou, NAO use esta imagem")
    print("todas as invariantes OK")


if __name__ == "__main__":
    main()
