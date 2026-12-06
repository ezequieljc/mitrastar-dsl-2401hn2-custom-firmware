# Flashar e recuperar

> Risco é seu. Isso mexe no firmware do roteador. Funcionou no meu
> DSL-2401HN2-E1C (Vivo, `BR_SA_g003_114WUQ0b19`), mas eu tinha um aparelho
> reserva e sabia como recuperar por serial. Leia tudo antes.

## Flashar

1. Acesse a página de upgrade do aparelho:
   `http://192.168.15.1/cgi-bin/firewareUpgrade.cgi`
2. Envie a imagem que você montou (`sophiax.bin`).
3. **Não desligue.** Ele grava (~2 min) e reinicia sozinho.

A imagem é menor que o firmware stock, então cabe na partição. Se mesmo assim a
página reclamar de "firmware incorreto", quase sempre é alguma invariante do
cabeçalho que não bateu — rode o `build_image.py` de novo e confira a saída.

## Depois que subir

A UI nova fica em:

```
http://192.168.15.1/cgi-bin/html_sophia/sophiax/index.html
```

A UI original da operadora continua intacta como fallback.

## Detalhe de rede que me travou horas

No meu setup o Wi-Fi do roteador é bridge pra outra rede (a operadora principal
de casa), então o notebook pegava IP de outra sub-rede e **não** alcançava o
`192.168.15.1` direto — mesmo com o roteador vivo. O `192.168.15.1` só responde
pra quem está na sub-rede `192.168.15.x`.

Se acontecer com você, dê um IP dessa faixa à interface (cabo ou Wi-Fi):

```sh
sudo ip addr add 192.168.15.50/24 dev <sua_interface>
```

(ou configure fixo no NetworkManager). Aí o `192.168.15.1` responde.

## Recuperação (se não bootar)

O upgrade grava **só a partição de firmware**, nunca o bootloader. Então o
bootloader (TcBoot, da família EcoNet/EN75xx) continua intacto e dá pra
recuperar:

- **Serial/UART**: 115200 8N1. O TcBoot tem o comando `xmdm` (Xmodem) pra
  carregar um binário na RAM; algumas versões têm TFTP. Nomes aceitos:
  `tcboot.bin` (bootloader) e `tclinux.bin` (firmware).
- Tenha o **firmware stock** à mão pra re-subir (é o seu "restore").
- Um aparelho **reserva** ajuda a não ficar sem internet enquanto resolve.

## O que não dá pra fazer persistente (no meu aparelho)

Nessa unidade **não há filesystem gravável persistente** montado (só `/tmp`, que
é volátil). O mount de `/app` no `rcS` é condicional a uma flag que vem vazia, e
não existe partição "app". Resultado: a senha do terminal web é guardada em
`/tmp` e **some no reboot** (você recria em 10s). Persistência de verdade exigiria
um gancho de boot lendo de uma partição crua (ex.: `reservearea`), o que é mais
um ciclo de flash — ficou fora deste projeto.
