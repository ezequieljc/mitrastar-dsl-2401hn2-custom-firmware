# Formato do firmware (.bin) do DSL-2401HN2-E1C

Isso aqui é o que eu descobri abrindo e comparando três versões do firmware
(b16, b18, b19). Não achei documentação nenhuma, então mapeei na base de
comparar bytes que mudavam entre versões e cruzar com os tamanhos/CRCs.

**Não há assinatura RSA.** A integridade é só checksum (CRC32). Por isso dá pra
remontar a imagem sem nenhuma chave.

## Layout geral

```
[0:256]      cabecalho externo
[256:512]    cabecalho "2RDH"
[512:SQ]     kernel (comprimido)          SQ = 512 + off48
[SQ:SQfim]   squashfs 4.0 LZMA (rootfs)   SQfim = 256 + off264
[SQfim:EOF]  footer = template ROMFILE (23526 bytes, igual em todas as versoes)
```

Todos os campos numéricos abaixo são `u32` **big-endian**, no offset indicado.

## Cabeçalho externo (0–255)

| off | conteúdo |
|----:|----------|
| 0   | magic `04 d0 fc 9c` |
| 4   | `"7510"` (SoC EcoNet EN7510) |
| 28  | constante `0x5a596014` (igual em todas as versões, não é checksum) |
| 32  | **tamanho total do arquivo** |
| 36  | "tamanho" do kernel (`off36 + off40 == off52`) |
| 40  | **squashfs bytes_used** |
| 44  | constante `0x00040200` |
| 48  | **offset do squashfs dentro do payload** (= tamanho da região do kernel) |
| 52  | `off36 + off40` |
| 56  | `23526` (tamanho do footer) |
| 60  | constante `0x01000001` |
| 64  | string de versão, ex. `1.14(WUQ.0)b19_1` |
| 96  | nome/modelo, ex. `BR_SA_g003_114WUQ0b19` (a página de upgrade compara isso) |
| 128 | **~crc32(squashfs)** |
| 132 | **~crc32(kernel)** |

## Cabeçalho 2RDH (256–511)

| off | conteúdo |
|----:|----------|
| 256 | magic `"2RDH"` |
| 260 | `256` (tamanho do cabeçalho; payload começa em 512) |
| 264 | **comprimento do payload** = `off48 + off40 + 256` |
| 268 | **~crc32(payload[512 : 256+off264])** — o checksum principal |
| 272 | `"7.0.1.0"` |
| 336 | cópia de `off48` |
| 340 | cópia de `off40` |

`~crc32` = CRC32 padrão (poly 0xEDB88320) com o complemento final, igual ao
`zlib.crc32(x) ^ 0xFFFFFFFF`.

## As invariantes que a imagem precisa respeitar

Foram estas nove, verificadas tanto no firmware oficial quanto na imagem
modificada. Se **todas** batem, a imagem passa na validação:

```
off32  == tamanho do arquivo
off52  == off36 + off40
off264 == off48 + off40 + 256
off268 == ~crc32(payload[512:256+off264])
off128 == ~crc32(squashfs)
off132 == ~crc32(kernel)
off336 == off48
off340 == off40
tamanho_do_squashfs_no_arquivo == off40     (ou seja: squashfs SEM padding)
```

## Pegadinhas

- São **dois** CRC32 separados (kernel e squashfs) em off128/off132, **além** do
  CRC do payload inteiro em off268. Esquecer o de off128 faz a imagem ser
  rejeitada mesmo com o off268 certo.
- off336/off340 são **cópias** do offset e do tamanho do squashfs dentro do
  2RDH. Se o squashfs muda de tamanho e você não atualiza off340, rejeita.
- O squashfs tem que sair do `mksquashfs` **sem padding** (`-nopad`), senão o
  tamanho no arquivo não bate com `off40` e a invariante quebra.
- O footer (ROMFILE) é idêntico entre versões — dá pra reaproveitar byte a byte.
- O bootloader (partição `bootloader`) **não** é tocado pelo upgrade, só a
  partição de firmware. Isso é o que garante recuperação por serial se algo der
  errado.
