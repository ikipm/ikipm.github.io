---
# ESBORRANY: `published: false` fa que no surti a GitHub Pages. En local es veu (serve.sh fa servir --unpublished).
# Quan el tinguis acabat: treu `published: false` i `status: wip`, i posa la data real.
published: false
status: wip
title: "Un honeypot a internet: què arriba a un servidor Linux qualsevol"
description: "Obro un servidor amb una pàgina PHP estàtica, el vigilo amb Wazuh i hi afegeixo regles YARA i respostes actives per detectar web shells, força bruta i altres TTPs."
date: 2026-12-21
ref: honeypot-wazuh
tags: [cybersecurity, research, detection, systems]
keywords: "wazuh yara siem honeypot active response firewall-drop webshell php mitre att&ck"
mermaid: true
summary:
  - "TODO: un servidor Linux amb una pàgina PHP estàtica, obert a internet, sense res de valor a dins."
  - "TODO: Wazuh recull els logs i vigila els fitxers; YARA analitza tot el que apareix a la web."
  - "TODO: regles pròpies agrupen els indicis d'un mateix atac i activen respostes com un firewall-drop."
---

> **Esborrany en curs.** Aquest article és el quadern d'un experiment que encara està en marxa. Els resultats i les xifres hi aniran a mesura que les tingui.
{: .callout .note}

<!-- TODO: reescriu aquesta introducció amb les teves paraules. -->
Qualsevol servidor que obres a internet rep visites al cap de pocs minuts. Gairebé cap és d'una persona: són escàners automàtics que proven contrasenyes per SSH, busquen panells d'administració oblidats i intenten pujar fitxers PHP per aconseguir una shell.

Vull veure-ho amb els meus ulls. La idea és muntar un servidor senzill, un Linux amb una pàgina PHP estàtica i res de valor a dins, deixar-lo obert, i observar què hi arriba amb Wazuh[^wazuh]. A partir d'aquí, la part interessant: escriure regles que reconeguin els atacs, agrupar els indicis que pertanyen a un mateix atac i respondre de manera automàtica.

> **Abans de començar.** Un honeypot és una màquina que esperes que ataquin. Ha d'estar aïllada de la resta de la teva xarxa, no pot contenir cap credencial ni dada real i, si algú en pren el control, l'has de poder destruir i tornar a crear en minuts. El servidor de Wazuh no ha d'estar mai exposat a internet.
{: .callout .danger}

## L'objectiu

<!-- TODO: concreta les preguntes que vols respondre. -->
- Quins tipus d'atacs rep un servidor que no té res d'especial, i amb quina freqüència.
- Si les regles que venen per defecte amb Wazuh els detecten, i què se'ls escapa.
- Com escriure regles pròpies i regles YARA per als atacs més habituals, sobretot els que busquen una shell a través de PHP (web shells, execució remota de codi).
- Com agrupar diversos indicis en una sola alerta, i quan té sentit bloquejar una IP automàticament.

## L'arquitectura

```mermaid
flowchart LR
    I[Internet] -->|80/443, 22| H
    subgraph H[Honeypot: VPS Linux]
        A[Apache + PHP<br/>pàgina estàtica]
        S[SSH]
        AG[Agent de Wazuh<br/>logs + FIM + YARA]
    end
    AG -->|1514/TCP, xifrat| M
    subgraph M[Xarxa privada]
        W[Servidor de Wazuh<br/>regles + dashboard]
    end
    W -->|resposta activa| AG
```

| Peça | Què fa | Notes |
|------|--------|-------|
| Honeypot | Servidor exposat amb Apache, PHP i SSH | TODO: proveïdor, distribució, mida |
| Agent de Wazuh | Envia logs, vigila fitxers (FIM) i executa YARA i les respostes actives | S'instal·la al honeypot |
| Servidor de Wazuh | Decodifica, aplica regles, genera alertes i ordena respostes | Mai exposat a internet |

<!-- TODO: explica com connectes l'agent amb el servidor (VPN, túnel, xarxa privada del proveïdor...). -->

## Muntar el honeypot

<!-- TODO: passos reals. Deixa-hi les ordres que facis servir. -->

```console
$ sudo apt update && sudo apt install -y apache2 php libapache2-mod-php
$ echo '<?php echo "Hola"; ?>' | sudo tee /var/www/html/index.php
```

El que l'agent ha de llegir i vigilar, a la configuració de l'agent:

```xml
<!-- Logs d'Apache -->
<localfile>
  <log_format>apache</log_format>
  <location>/var/log/apache2/access.log</location>
</localfile>
<localfile>
  <log_format>apache</log_format>
  <location>/var/log/apache2/error.log</location>
</localfile>

<!-- Integritat de fitxers en temps real a la carpeta web -->
<syscheck>
  <directories realtime="yes" check_all="yes" report_changes="yes">/var/www/html</directories>
</syscheck>
```
{: data-file="/var/ossec/etc/ossec.conf (agent)"}

## Detectar web shells amb YARA

Si algú aconsegueix pujar un fitxer PHP, el monitor d'integritat (FIM) de Wazuh ho veurà a l'instant. El que no sap és si el fitxer és maliciós. Aquí entra YARA: cada cop que apareix o canvia un fitxer a `/var/www/html`, una resposta activa l'analitza amb les meves regles[^yara].

Una primera regla, deliberadament genèrica:

```yara
rule php_webshell_generic
{
    meta:
        description = "Patrons habituals de web shells PHP"
        author = "Iker Pérez"
        reference = "TODO"
    strings:
        $eval   = /eval\s*\(\s*(base64_decode|gzinflate|str_rot13|gzuncompress)/ nocase
        $exec   = /(system|shell_exec|passthru|exec|popen|proc_open)\s*\(\s*\$_(GET|POST|REQUEST|COOKIE)/ nocase
        $assert = /assert\s*\(\s*\$_(GET|POST|REQUEST)/ nocase
        $input  = "php://input" nocase
    condition:
        any of them
}
```
{: data-file="/var/ossec/etc/yara/rules/php_webshell.yar"}

<!-- TODO: afegeix regles per a les mostres reals que t'arribin. Comenta per què cada string. -->

> **Compte amb els falsos positius.** Moltes aplicacions legítimes fan servir `eval` o `base64_decode`. En un honeypot amb una sola pàgina estàtica no és un problema, però en un servidor real caldria afinar molt més.
{: .callout .warning}

L'script que llança YARA, executat per l'agent quan salten les regles de FIM 550 (fitxer modificat) i 554 (fitxer nou):

```bash
#!/bin/bash
# TODO: completa a partir de la guia oficial de Wazuh (integració amb YARA).
# Llegeix l'alerta en JSON per stdin, n'extreu el camí del fitxer i el passa a YARA.
read -r INPUT_JSON
FILENAME=$(echo "$INPUT_JSON" | jq -r .parameters.alert.syscheck.path)
YARA_RULES="/var/ossec/etc/yara/rules/"
yara -w -r "$YARA_RULES" "$FILENAME" | while read -r line; do
  echo "wazuh-yara: INFO - Scan result: $line" >> /var/ossec/logs/active-responses.log
done
```
{: data-file="/var/ossec/active-response/bin/yara.sh"}

## Regles pròpies: agrupar els indicis

Una sola petició sospitosa no vol dir gaire: els escàners en fan milers. El que m'interessa és quan diversos indicis apunten al mateix atac. Wazuh ho permet amb regles que depenen d'altres regles (`if_matched_sid`), comptadors (`frequency` i `timeframe`) i condicions com `same_source_ip`.

```xml
<group name="honeypot,web,">

  <!-- 1. Petició amb patrons típics de web shell o execució de codi -->
  <rule id="100200" level="8">
    <if_sid>31100</if_sid>
    <url type="pcre2">(?i)(cmd|exec|shell|passthru|system)=|base64_decode|php://input|allow_url_include</url>
    <description>Honeypot: petició amb patrons de web shell ($(url))</description>
    <mitre><id>T1505.003</id></mitre>
  </rule>

  <!-- 2. La mateixa IP insisteix: 5 peticions sospitoses en 2 minuts -->
  <rule id="100201" level="12" frequency="5" timeframe="120">
    <if_matched_sid>100200</if_matched_sid>
    <same_source_ip />
    <description>Honeypot: la mateixa IP repeteix intents de web shell</description>
    <mitre><id>T1190</id></mitre>
  </rule>

  <!-- 3. TODO: correlació forta. Fitxer PHP nou a la web + YARA positiu = compromís probable -->
  <!-- <rule id="100210" level="15"> ... </rule> -->

</group>
```
{: data-file="/var/ossec/etc/rules/local_rules.xml (servidor)"}

<details markdown="1">
<summary>Com provar una regla sense esperar un atac real</summary>

`wazuh-logtest` permet enganxar una línia de log i veure quines regles salten:

```console
$ sudo /var/ossec/bin/wazuh-logtest
```

Després hi enganxes una línia d'accés d'Apache amb, per exemple, `?cmd=id` a la URL. TODO: posa aquí una sortida real.

</details>

## Respostes actives: tallar la força bruta

Wazuh porta respostes actives ja fetes. `firewall-drop` afegeix la IP atacant al tallafoc durant un temps. La faig servir per a la força bruta per SSH i per a la regla de correlació de web shells:

```xml
<active-response>
  <command>firewall-drop</command>
  <location>local</location>
  <!-- 5712 i 5763: força bruta per SSH (comprova els IDs a la teva versió de Wazuh) -->
  <rules_id>5712,5763,100201</rules_id>
  <timeout>3600</timeout>
</active-response>

<!-- YARA quan es crea o es modifica un fitxer vigilat -->
<command>
  <name>yara_linux</name>
  <executable>yara.sh</executable>
  <timeout_allowed>no</timeout_allowed>
</command>
<active-response>
  <command>yara_linux</command>
  <location>local</location>
  <rules_id>550,554</rules_id>
</active-response>
```
{: data-file="/var/ossec/etc/ossec.conf (servidor)"}

> **Una decisió de disseny.** En un honeypot, bloquejar massa aviat vol dir deixar de veure què faria l'atacant després. Una opció és bloquejar només la força bruta i deixar passar la resta per estudiar-la. TODO: explica què has decidit i per què.
{: .callout .tip}

## Atacs i TTPs que espero veure

| Tècnica (MITRE ATT&CK) | Com es veu al honeypot | Detecció |
|------------------------|------------------------|----------|
| T1595 Active Scanning | Peticions a rutes que no existeixen (`/wp-login.php`, `/.env`...) | Regles d'accés web per defecte |
| T1110 Brute Force | Intents d'inici de sessió per SSH | 5712, 5763 + `firewall-drop` |
| T1190 Exploit Public-Facing Application | Peticions amb càrregues per executar codi via PHP | 100200, 100201 |
| T1505.003 Web Shell | Fitxer PHP nou a `/var/www/html` | FIM 554 + YARA |

<!-- TODO: completa amb el que trobis de debò. -->

## Resultats

<!-- TODO: aquesta secció és el cor de l'article. Idees: -->
<!-- - Quant temps passa fins a la primera visita i fins al primer intent de força bruta. -->
<!-- - Les IPs, països o ASN més freqüents (sense publicar res que no hagis de publicar). -->
<!-- - Les rutes i càrregues més provades. -->
<!-- - Captures del dashboard de Wazuh. -->

TODO.

## Pla de treball

- [ ] Triar proveïdor i crear el VPS del honeypot
- [ ] Instal·lar el servidor de Wazuh en una xarxa privada
- [ ] Connectar l'agent i comprovar que arriben els logs d'Apache i SSH
- [ ] Activar FIM a `/var/www/html`
- [ ] Integrar YARA i provar-lo amb una web shell de prova
- [ ] Escriure i provar les regles 100200 i 100201 amb `wazuh-logtest`
- [ ] Activar `firewall-drop` per a la força bruta
- [ ] Deixar-lo obert una setmana i recollir dades
- [ ] Escriure els resultats

## Què n'he après

TODO.

[^wazuh]: Wazuh és una plataforma de seguretat de codi obert (SIEM i XDR). Documentació: <https://documentation.wazuh.com>
[^yara]: Wazuh té una guia oficial per integrar YARA amb el FIM i les respostes actives. Documentació de YARA: <https://yara.readthedocs.io>

*[FIM]: File Integrity Monitoring, vigilància de canvis als fitxers
*[TTPs]: Tàctiques, tècniques i procediments
*[SIEM]: Security Information and Event Management
*[VPS]: Servidor privat virtual
