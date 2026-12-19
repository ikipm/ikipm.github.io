---
# ─── Plantilla d'article ───────────────────────────────────────────────
title: "Títol de l'article"
description: "Una o dues frases. Surt com a entradeta, a la llista del blog, als cercadors i en compartir l'enllaç."
date: 2026-12-19
# last_modified_at: 2027-01-10    # opcional: mostra "Actualitzat"
ref: slug-comu-entre-idiomes
tags: [cybersecurity, research]   # claus de _data/topics.yml (també serveixen per als articles relacionats)
keywords: "paraules extra per a la cerca"   # opcional, no es mostra
summary:                          # opcional: bloc "En resum" a dalt
  - "Primer punt clau."
  - "Segon punt clau."
math: true        # opcional: fórmules amb KaTeX
mermaid: true     # opcional: diagrames amb ```mermaid
# toc: false      # opcional: amaga l'índex
# comments: false # opcional: amaga els comentaris (si giscus està configurat)
# image: /assets/img/posts/slug/cover.png  # opcional: imatge per a xarxes socials
---

Paràgraf d'introducció. Es pot fer servir **negreta**, *cursiva*, `codi en línia`,
[enllaços](https://example.com) i tecles com <kbd>Ctrl</kbd> + <kbd>C</kbd>.

Les notes al peu de Markdown es converteixen en notes al marge en pantalles grans,
i en notes desplegables en mòbil.[^font] N'hi pot haver tantes com vulguis.[^dues]

Una anotació sense número, al marge, per a un comentari breu.
{: .margin-note}

Aquest paràgraf queda al costat de l'anotació anterior en escriptori. En mòbil, l'anotació surt just a sobre, amb una línia blava a l'esquerra.

## Codi

Els blocs de codi mostren el llenguatge o el nom del fitxer, i tenen botó de copiar.

```python
def xor(data: bytes, key: bytes) -> bytes:
    """Repeating-key XOR."""
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))

print(xor(b"hello", b"k").hex())
```
{: data-file="xor.py"}

Amb `console`, el botó de copiar només copia les ordres (les línies que comencen per `$`):

```console
$ nmap -sV -p 22,80,443 10.10.10.5
PORT    STATE SERVICE VERSION
22/tcp  open  ssh     OpenSSH 9.6
```

```diff
- if (strcmp(input, password) == 0)
+ if (constant_time_eq(input, password, len))
```

## Avisos

> **Nota.** Informació de context.
{: .callout .note}

> **Consell.** Una drecera útil.
{: .callout .tip}

> **Compte.** Una cosa que pot fallar.
{: .callout .warning}

> **Perill.** No ho facis en un sistema que no és teu.
{: .callout .danger}

## Solucions de CTF

<details markdown="1">
<summary>Mostra la solució</summary>

La flag és `CTF{exemple}`. Dins d'un `<details markdown="1">` pots fer servir Markdown normal.

</details>

## Cites

> Security is a process, not a product.
>
> <cite>Bruce Schneier</cite>

## Taules

| Atac | Capa | Mitigació |
|------|------|-----------|
| ARP spoofing | 2 | Dynamic ARP Inspection |
| SYN flood | 4 | SYN cookies |

## Figures

<figure>
  <img src="/assets/img/og.png" alt="Descripció de la imatge per a lectors de pantalla" width="1200" height="630">
  <figcaption>Peu de figura. Afegeix <code>class="wide"</code> a la figure perquè ocupi també el marge.</figcaption>
</figure>

## Fórmules

Inline: \\( a^{p-1} \equiv 1 \pmod p \\). En bloc:

$$
H(X) = -\sum_{i=1}^{n} p(x_i) \log_2 p(x_i)
$$

## Diagrames

```mermaid
sequenceDiagram
    Client->>Server: SYN
    Server->>Client: SYN-ACK
    Client->>Server: ACK
```

## Demos interactives

Qualsevol HTML i JavaScript dins d'una `<figure class="demo">`. L'etiqueta "Prova-ho" s'afegeix sola (o posa `data-label="…"`).

<figure class="demo">
  <label>Desplaçament <input type="range" min="0" max="25" value="3" data-caesar-shift> <output data-caesar-n>3</output></label>
  <p><input type="text" value="atac a l'alba" data-caesar-in aria-label="Text"> → <samp data-caesar-out></samp></p>
</figure>
<script>
  (function () {
    var s = document.querySelector("[data-caesar-shift]"), i = document.querySelector("[data-caesar-in]");
    function run() {
      var k = +s.value;
      document.querySelector("[data-caesar-n]").textContent = k;
      document.querySelector("[data-caesar-out]").textContent = i.value.replace(/[a-z]/gi, function (c) {
        var b = c <= "Z" ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + k) % 26 + b);
      });
    }
    s.addEventListener("input", run); i.addEventListener("input", run); run();
  })();
</script>

## Comprova-ho

<div class="quiz" data-answer="2">
  <p class="quiz__q">Pregunta. <code>data-answer</code> és el número de la resposta correcta, començant per 1.</p>
  <ol>
    <li>Opció A</li>
    <li>Opció B (correcta)</li>
    <li>Opció C</li>
  </ol>
  <p class="quiz__explain">Explicació que apareix quan s'encerta.</p>
</div>

## Glossari

Les sigles definides al final del fitxer (com XSS) mostren la definició en passar-hi el ratolí o amb el teclat.

---

Un separador (`---`) dibuixa un asterisme.

[^font]: Autor, *Títol*, any. <https://example.com>
[^dues]: Les notes poden tenir `codi` i enllaços.

*[XSS]: Cross-site scripting
