---
# DRAFT: `published: false` keeps it off GitHub Pages. It shows locally (serve.sh uses --unpublished).
# When it's finished: remove `published: false` and `status: wip`, and set the real date.
published: false
status: wip
title: "A honeypot on the internet: what reaches an ordinary Linux server"
description: "I open a server with a static PHP page, watch it with Wazuh, and add YARA rules and active responses to detect web shells, brute force and other TTPs."
date: 2026-12-21
ref: honeypot-wazuh
tags: [cybersecurity, research, detection, systems]
keywords: "wazuh yara siem honeypot active response firewall-drop webshell php mitre att&ck"
mermaid: true
summary:
  - "TODO: a Linux server with a static PHP page, open to the internet, with nothing of value inside."
  - "TODO: Wazuh collects the logs and watches the files; YARA scans anything that appears in the web root."
  - "TODO: custom rules group the signals from one attack and trigger responses such as a firewall drop."
---

> **Draft in progress.** This post is the notebook of an experiment that's still running. Results and numbers will be added as I get them.
{: .callout .note}

<!-- TODO: rewrite this introduction in your own words. -->
Any server you open to the internet gets visitors within minutes. Almost none of them are people: they're automated scanners trying SSH passwords, looking for forgotten admin panels and trying to upload PHP files to get a shell.

I want to see it for myself. The plan is to set up a simple server, a Linux box with a static PHP page and nothing of value on it, leave it open, and watch what arrives with Wazuh[^wazuh]. Then comes the interesting part: writing rules that recognise the attacks, grouping the signals that belong to the same attack, and responding automatically.

> **Before you start.** A honeypot is a machine you expect to be attacked. Keep it isolated from the rest of your network, put no real credentials or data on it, and make sure you can destroy and rebuild it in minutes if someone takes it over. The Wazuh server must never be exposed to the internet.
{: .callout .danger}

## The goal

<!-- TODO: make the questions you want to answer concrete. -->
- What kinds of attacks an unremarkable server receives, and how often.
- Whether Wazuh's default rules detect them, and what they miss.
- How to write custom rules and YARA rules for the most common attacks, especially those that try to get a shell through PHP (web shells, remote code execution).
- How to group several signals into a single alert, and when it makes sense to block an IP automatically.

## The setup

```mermaid
flowchart LR
    I[Internet] -->|80/443, 22| H
    subgraph H[Honeypot: Linux VPS]
        A[Apache + PHP<br/>static page]
        S[SSH]
        AG[Wazuh agent<br/>logs + FIM + YARA]
    end
    AG -->|1514/TCP, encrypted| M
    subgraph M[Private network]
        W[Wazuh server<br/>rules + dashboard]
    end
    W -->|active response| AG
```

| Piece | What it does | Notes |
|-------|--------------|-------|
| Honeypot | Exposed server with Apache, PHP and SSH | TODO: provider, distribution, size |
| Wazuh agent | Ships logs, watches files (FIM), runs YARA and the active responses | Installed on the honeypot |
| Wazuh server | Decodes, applies rules, raises alerts and orders responses | Never exposed to the internet |

<!-- TODO: explain how the agent reaches the server (VPN, tunnel, provider's private network...). -->

## Setting up the honeypot

<!-- TODO: real steps. Keep the commands you actually use. -->

```console
$ sudo apt update && sudo apt install -y apache2 php libapache2-mod-php
$ echo '<?php echo "Hello"; ?>' | sudo tee /var/www/html/index.php
```

What the agent should read and watch, in the agent's configuration:

```xml
<!-- Apache logs -->
<localfile>
  <log_format>apache</log_format>
  <location>/var/log/apache2/access.log</location>
</localfile>
<localfile>
  <log_format>apache</log_format>
  <location>/var/log/apache2/error.log</location>
</localfile>

<!-- Real-time file integrity monitoring of the web root -->
<syscheck>
  <directories realtime="yes" check_all="yes" report_changes="yes">/var/www/html</directories>
</syscheck>
```
{: data-file="/var/ossec/etc/ossec.conf (agent)"}

## Detecting web shells with YARA

If someone manages to upload a PHP file, Wazuh's file integrity monitor (FIM) sees it immediately. What it doesn't know is whether the file is malicious. That's where YARA comes in: every time a file appears or changes in `/var/www/html`, an active response scans it with my rules[^yara].

A first, deliberately generic rule:

```yara
rule php_webshell_generic
{
    meta:
        description = "Common PHP web shell patterns"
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

<!-- TODO: add rules for the real samples you receive. Comment why each string is there. -->

> **Watch out for false positives.** Plenty of legitimate applications use `eval` or `base64_decode`. On a honeypot with a single static page it isn't a problem, but a real server would need much finer rules.
{: .callout .warning}

The script that runs YARA, executed by the agent when FIM rules 550 (file modified) and 554 (file added) fire:

```bash
#!/bin/bash
# TODO: complete from Wazuh's official YARA integration guide.
# Reads the alert as JSON on stdin, extracts the file path and passes it to YARA.
read -r INPUT_JSON
FILENAME=$(echo "$INPUT_JSON" | jq -r .parameters.alert.syscheck.path)
YARA_RULES="/var/ossec/etc/yara/rules/"
yara -w -r "$YARA_RULES" "$FILENAME" | while read -r line; do
  echo "wazuh-yara: INFO - Scan result: $line" >> /var/ossec/logs/active-responses.log
done
```
{: data-file="/var/ossec/active-response/bin/yara.sh"}

## Custom rules: grouping the signals

A single suspicious request doesn't mean much: scanners send thousands. What I care about is when several signals point at the same attack. Wazuh supports this with rules that depend on other rules (`if_matched_sid`), counters (`frequency` and `timeframe`) and conditions such as `same_source_ip`.

```xml
<group name="honeypot,web,">

  <!-- 1. Request with typical web shell or code execution patterns -->
  <rule id="100200" level="8">
    <if_sid>31100</if_sid>
    <url type="pcre2">(?i)(cmd|exec|shell|passthru|system)=|base64_decode|php://input|allow_url_include</url>
    <description>Honeypot: request with web shell patterns ($(url))</description>
    <mitre><id>T1505.003</id></mitre>
  </rule>

  <!-- 2. Same IP keeps trying: 5 suspicious requests in 2 minutes -->
  <rule id="100201" level="12" frequency="5" timeframe="120">
    <if_matched_sid>100200</if_matched_sid>
    <same_source_ip />
    <description>Honeypot: same IP repeating web shell attempts</description>
    <mitre><id>T1190</id></mitre>
  </rule>

  <!-- 3. TODO: strong correlation. New PHP file in the web root + YARA match = likely compromise -->
  <!-- <rule id="100210" level="15"> ... </rule> -->

</group>
```
{: data-file="/var/ossec/etc/rules/local_rules.xml (server)"}

<details markdown="1">
<summary>How to test a rule without waiting for a real attack</summary>

`wazuh-logtest` lets you paste a log line and see which rules fire:

```console
$ sudo /var/ossec/bin/wazuh-logtest
```

Then paste an Apache access line with, for example, `?cmd=id` in the URL. TODO: put a real output here.

</details>

## Active responses: cutting off brute force

Wazuh ships with ready-made active responses. `firewall-drop` adds the attacking IP to the firewall for a while. I use it for SSH brute force and for the web shell correlation rule:

```xml
<active-response>
  <command>firewall-drop</command>
  <location>local</location>
  <!-- 5712 and 5763: SSH brute force (check the IDs in your Wazuh version) -->
  <rules_id>5712,5763,100201</rules_id>
  <timeout>3600</timeout>
</active-response>

<!-- YARA when a watched file is created or modified -->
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
{: data-file="/var/ossec/etc/ossec.conf (server)"}

> **A design decision.** On a honeypot, blocking too early means you stop seeing what the attacker would do next. One option is to block only brute force and let the rest through to study it. TODO: explain what you decided and why.
{: .callout .tip}

## Attacks and TTPs I expect to see

| Technique (MITRE ATT&CK) | How it shows up on the honeypot | Detection |
|--------------------------|---------------------------------|-----------|
| T1595 Active Scanning | Requests for paths that don't exist (`/wp-login.php`, `/.env`...) | Default web access rules |
| T1110 Brute Force | SSH login attempts | 5712, 5763 + `firewall-drop` |
| T1190 Exploit Public-Facing Application | Requests carrying payloads to run code through PHP | 100200, 100201 |
| T1505.003 Web Shell | New PHP file in `/var/www/html` | FIM 554 + YARA |

<!-- TODO: fill in with what you actually find. -->

## Results

<!-- TODO: this section is the heart of the post. Ideas: -->
<!-- - Time until the first visit and until the first brute-force attempt. -->
<!-- - Most frequent IPs, countries or ASNs (without publishing anything you shouldn't). -->
<!-- - Most tried paths and payloads. -->
<!-- - Screenshots of the Wazuh dashboard. -->

TODO.

## Work plan

- [ ] Choose a provider and create the honeypot VPS
- [ ] Install the Wazuh server on a private network
- [ ] Connect the agent and check that Apache and SSH logs arrive
- [ ] Enable FIM on `/var/www/html`
- [ ] Integrate YARA and test it with a harmless test web shell
- [ ] Write rules 100200 and 100201 and test them with `wazuh-logtest`
- [ ] Enable `firewall-drop` for brute force
- [ ] Leave it open for a week and collect data
- [ ] Write up the results

## What I learned

TODO.

[^wazuh]: Wazuh is an open-source security platform (SIEM and XDR). Documentation: <https://documentation.wazuh.com>
[^yara]: Wazuh has an official guide for integrating YARA with FIM and active responses. YARA documentation: <https://yara.readthedocs.io>

*[FIM]: File Integrity Monitoring
*[TTPs]: Tactics, techniques and procedures
*[SIEM]: Security Information and Event Management
*[VPS]: Virtual private server
