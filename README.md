# Sophia X — interface web custom pro MitraStar DSL-2401HN2-E1C

Firmware modificado pro roteador **MitraStar DSL-2401HN2-E1C** (o modem que a
Vivo deixa na casa da gente, firmware `BR_SA_g003_114WUQ0b19`, skin "Sophia").
Troca a interface web por uma repaginada e adiciona um **terminal Linux root
direto no navegador**, além de liberar os atalhos pras páginas do modo avançado.

Fiz isso no meu próprio aparelho, que ficou comigo depois que acabou o contrato.
É projeto de aprendizado / engenharia reversa. Se você tem o mesmo modem e quer
mexer, aqui está tudo que precisa pra montar a imagem você mesmo.

> **Aviso:** mexer em firmware tem risco de brick. No meu caso deu certo e o
> bootloader não é tocado (dá pra recuperar por serial), mas assuma o risco.
> Leia [docs/flashing.md](docs/flashing.md) antes.

## Baixar

Tem uma imagem pronta em **[Releases](../../releases/latest)**
(`sophiax-DSL-2401HN2-E1C-b19.bin`), montada a partir do stock da
`BR_SA_g003_114WUQ0b19` com os scripts deste repo. Se preferir não confiar num
binário meu — e eu recomendo não confiar —, [monte o seu](#montando-a-sua-imagem),
dá no mesmo. A imagem derivada carrega os componentes padrão de fábrica do stock
(as mesmas chaves que já vêm na imagem pública do fabricante).

## O que tem

- Interface **Sophia X** (dark, responsiva) servida em
  `/cgi-bin/html_sophia/sophiax/index.html`, com a UI original intacta como
  fallback.
- **Terminal web** (`sophiax_term.cgi`): roda comandos como root via o próprio
  `mini_httpd`, protegido por senha. É um script shell, sem nada compilado.
- **Painel ao vivo** (`sophiax_info.cgi`): uptime, memória, load, kernel, IP WAN,
  lido direto do aparelho.
- Atalhos diretos pras páginas do configurador avançado (`login_advance`).

## Telas

O painel, com uptime, memória e mapa de rede lidos ao vivo do aparelho:

![Painel da Sophia X](docs/sophiax-home.png)

O terminal, rodando como root no próprio roteador (kernel 2.6.36 MIPS):

![Terminal da Sophia X](docs/sophiax-terminal.png)

## Como funciona (resumo)

O firmware é um `.bin` com um cabeçalho de 512 bytes, o kernel, um squashfs 4.0
LZMA (o rootfs) e um footer. **Não tem assinatura** — a integridade é só CRC32.
Então dá pra:

1. Extrair o squashfs do firmware stock.
2. Jogar os arquivos do Sophia X dentro (`src/`).
3. Remontar o squashfs (LZMA, sem padding).
4. Recalcular tamanho + os CRCs + umas cópias de campo no cabeçalho.
5. Subir pela própria página de upgrade.

O mapa completo do formato, com todos os offsets e checksums que precisam ser
recalculados, está em [docs/firmware-format.md](docs/firmware-format.md). Foi a
parte que mais deu trabalho: são **dois** CRC32 separados (kernel e rootfs) além
do CRC do payload, mais duas cópias de tamanho — esquecer qualquer um faz a
página rejeitar com "firmware incorreto".

## Montando a sua imagem

Precisa de `python3`, `fakeroot` e o `mksquashfs`/`unsquashfs` com LZMA do
[firmware-mod-kit](https://github.com/rampageX/firmware-mod-kit). Passo a passo
em [build/README.md](build/README.md). Resumido:

```sh
export SQFSTOOLS=.../firmware-mod-kit/src/others/squashfs-4.0-realtek
cd build
./build_rootfs.sh  stock.bin  rootfs-sophiax.sqfs
python3 build_image.py  stock.bin  rootfs-sophiax.sqfs  sophiax.bin
```

Se terminar com "todas as invariantes OK", a imagem está pronta.

**Por que você monta em vez de baixar um .bin pronto:** a imagem do firmware
carrega chaves privadas SSH/TLS e código proprietário da operadora. Não faz
sentido (nem é certo) redistribuir isso. Montando a partir do seu próprio stock
você chega exatamente no mesmo resultado, sem espalhar o que não deve.

## Estrutura

```
src/                 arquivos injetados no rootfs (CGIs + UI Sophia X)
build/               scripts pra extrair, injetar e remontar a imagem
docs/firmware-format.md   o formato do .bin, offsets e checksums
docs/flashing.md          como flashar e recuperar
```

## Limitações conhecidas

- A senha do terminal fica em `/tmp` e some no reboot (nessa unidade não há
  filesystem gravável persistente). Detalhes no final de
  [docs/flashing.md](docs/flashing.md).
- O IP WAN aparece vazio se a WAN DSL não estiver conectada (meu uplink é por
  outra operadora).

## Licença

Código em `src/` e `build/` sob MIT (veja [LICENSE](LICENSE)). O firmware do
aparelho é propriedade da MitraStar/operadora e **não** é redistribuído aqui.
