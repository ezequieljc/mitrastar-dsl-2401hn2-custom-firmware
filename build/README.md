# Como montar a imagem

A ideia é: você pega o firmware **stock do seu próprio aparelho**, troca o
rootfs pelos arquivos do Sophia X e recalcula os checksums do cabeçalho. O
resultado é uma imagem que passa na validação da própria página de upgrade.

## O que você precisa

- `python3`
- `fakeroot`
- Um `mksquashfs`/`unsquashfs` que gere **squashfs v4.0 com LZMA (comp id 2)**.
  O `squashfs-tools` normal da distro **não serve** (ele faz xz/gzip/zstd, não o
  LZMA antigo que esse kernel 2.6.36 espera). Use o do
  [firmware-mod-kit](https://github.com/rampageX/firmware-mod-kit):

  ```sh
  git clone --depth 1 https://github.com/rampageX/firmware-mod-kit
  cd firmware-mod-kit/src/others/squashfs-4.0-realtek
  make
  ```

  Isso gera `mksquashfs` e `unsquashfs` nessa pasta. Dá pra confirmar que o
  formato bate rodando `./unsquashfs -s` no seu firmware stock — tem que
  aparecer `Compression lzma` e `SQUASHFS 4:0`.

## O firmware stock

Tire da partição do próprio aparelho, ou procure a versão da sua operadora
(ex.: os firmwares da Vivo estão arquivados em archive.org). Esse repo foi
feito/testado com a `BR_SA_g003_114WUQ0b19`. Cabeçalhos e checksums são
recalculados a partir do arquivo que você passar, então outras versões
provavelmente funcionam, mas **confira as invariantes** no final do build.

## Montando

```sh
export SQFSTOOLS=/caminho/firmware-mod-kit/src/others/squashfs-4.0-realtek

# 1) remonta o rootfs com o Sophia X injetado
./build_rootfs.sh  stock.bin  rootfs-sophiax.sqfs

# 2) remonta a imagem final (recalcula tamanho + os dois CRCs + copias)
python3 build_image.py  stock.bin  rootfs-sophiax.sqfs  sophiax.bin
```

Se o `build_image.py` terminar com **"todas as invariantes OK"**, a imagem está
estruturalmente idêntica a uma oficial (mesmos campos, mesmos checksums) e deve
passar no upgrade. Se qualquer invariante falhar, ele aborta — não flasheie.

## Detalhe que custou caro

O `mksquashfs` por padrão dá **padding de 4K** no squashfs. Isso quebra a
invariante `off264 == off48 + off40 + 256` (o tamanho declarado tem que bater
com o `bytes_used` real) e a página de upgrade rejeita com "firmware incorreto".
Por isso o `-nopad` no `build_rootfs.sh` é obrigatório.
