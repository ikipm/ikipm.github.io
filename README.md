# ikipm.github.io

Web personal i blog: https://ikipm.github.io

## Disseny: "warm tech"

Paper i tinta càlids i un sol color d'accent, el groc calèndula, en tres tonalitats. Tots els valors són tokens a l'inici de [`assets/css/site.css`](assets/css/site.css).

- **Color**: `--paper` `#F8F4EC`, `--ink` `#221E1A`, `--accent-tint` `#FFB020` (el groc protagonista: retolador, fons actius, barres, selecció, banda de contacte), `--accent` `#7A4F00` (ambre fosc per a text i enllaços sobre el paper, 6,5:1) i `--on-accent-tint` `#221E1A` (tinta sobre el groc, 9:1). En mode fosc el groc també fa de text (`--accent` `#FFB020`). Mode fosc càlid (`#1C1916`) que segueix el sistema. Bandes: `--inv-*` (projectes, invertida; en fosc passa a paper) i `--acc-*` (contacte). Codi sempre fosc (`--code-*`). Totes les parelles superen AA.
- **Tipografia**: Bricolage Grotesque variable per al display i la interfície (eixos `wdth`, `wght`, `opsz`: tokens `--display-*` i `--title-*`), Newsreader per a la lectura i les notes, i Martian Mono com a veu tècnica (etiquetes `01 / projectes`, dates, metadades, codi, hexdump). Mides: `--fs-display`, `--fs-title` i la resta de `--fs-*`. Allotjades a `assets/fonts/`, subset llatí, `font-display: swap`, preload de Bricolage i Newsreader.
- **Composició**: graella de 12 columnes, seccions amb etiqueta mono numerada, banda invertida i banda d'accent, línies d'1 px i textura de punts de paper d'enginyeria (`.texture`).
- **Hero**: la presentació (`_data/cv.yml` → `hexdump`) es mostra partida 50/50: a l'esquerra els bytes en hex amb offsets, a la dreta el mateix text en tipografia de lectura ([`assets/js/hexdump.js`](assets/js/hexdump.js)). Es descodifica un cop en carregar, ressalta caràcter i bytes alhora (tots els bytes d'un caràcter UTF-8), es pot explorar amb les fletxes i en mòbil passa a una columna (text a dalt, 8 bytes per fila a sota). El text real queda disponible per a lectors de pantalla.
- **Paleta de comandes**: Ctrl/⌘ K ([`assets/js/palette.js`](assets/js/palette.js), `_includes/palette.html`). Navegació, cerca d'articles, idioma, tema i accions. Les ordres són a `palette.html` i els textos a `i18n.yml`.
- **Moviment**: View Transitions entre pàgines (la capçalera es queda fixa), subratllats i el retolador groc als hovers, i una sola animació en carregar (el hexdump). Tot es desactiva amb `prefers-reduced-motion`.

## Estructura

| On | Què |
|----|-----|
| `_data/cv.yml` | **Tot el contingut de la landing**: presentació, "Ara mateix", experiència, projectes, formació, competències i foto. Cada text té versió `en` i `ca`. |
| `_data/i18n.yml` | Textos de la interfície en tots dos idiomes. |
| `_data/topics.yml` | Temes del blog, amb nom en cada idioma. |
| `_posts/en/`, `_posts/ca/` | Articles en anglès i en català. |
| `_templates/post.md` | Plantilla d'article amb tots els components d'exemple. |
| `_layouts/`, `_includes/` | Plantilles HTML. |
| `assets/js/` | `site.js` (tema, idioma, copiar), `hexdump.js` (hero), `palette.js` (Ctrl/⌘ K), `blog.js` (cerca i filtres), `post.js` (notes al marge, índex, codi, quiz, demos, fórmules, diagrames). |

## Idiomes

- Anglès a `/` i `/blog/`, català a `/ca/` i `/ca/blog/`.
- La primera visita a `/` amb el navegador en català redirigeix a `/ca/`. Si l'usuari tria un idioma al selector, es recorda.
- Dues pàgines o articles són traduccions l'un de l'altre si tenen el mateix `ref:` al front matter.

## Publicar un article

1. Copia `_templates/post.md` a `_posts/en/AAAA-MM-DD-slug.md` i/o `_posts/ca/AAAA-MM-DD-slug.md`.
2. Omple el front matter (títol, entradeta, `ref`, `tags`…). Les claus de `tags` han d'existir a `_data/topics.yml`; també decideixen els articles relacionats.
3. Escriu en Markdown. Components disponibles (tots a la plantilla):
   - **Notes al marge**: les notes al peu normals (`[^1]`) es mostren al marge en escriptori i es despleguen en mòbil. Anotació sense número: paràgraf seguit de `{: .margin-note}`.
   - **Codi** amb botó de copiar; nom de fitxer amb `{: data-file="exploit.py"}` just després del bloc. Amb ` ```console ` només es copien les ordres.
   - **Avisos**: `> text` + `{: .callout .note}` (també `.tip`, `.warning`, `.danger`).
   - **Solucions de CTF**: `<details markdown="1"><summary>…</summary> … </details>`.
   - **Cites** amb `<cite>`, **figures** amb `<figcaption>` (afegeix `class="wide"` perquè ocupin el marge), **taules**.
   - **Demos interactives**: qualsevol HTML i JS dins de `<figure class="demo">`.
   - **Quiz**: `<div class="quiz" data-answer="N">`.
   - **Glossari**: `*[XSS]: Cross-site scripting`.
   - **Fórmules** (`math: true`) i **diagrames Mermaid** (`mermaid: true`), que només es carreguen si l'article els fa servir.
4. Les imatges, a `assets/img/posts/<slug>/`.
5. `git push`.

### Esborranys

Un article amb `published: false` al front matter és un esborrany:

- **No es publica mai a GitHub Pages**: no apareix al blog, ni al cercador, ni al RSS, ni al sitemap, encara que facis `push`.
- **No es veu en local** si arrenques Jekyll de la manera habitual (`jekyll serve` o `jekyll build`).
- **Sí que es veu en local** si afegeixes l'opció `--unpublished`, per exemple `bundle exec jekyll serve --unpublished`. És la manera de revisar-lo abans de publicar-lo.

Per publicar-lo, treu `published: false` (o posa `published: true`) i fes `push`.

Amb `status: wip` l'article mostra l'etiqueta "en curs" a la fitxa i al llistat del blog, tant si és un esborrany com si ja està publicat. Les llistes de tasques (`- [ ]` / `- [x]`) es veuen com a caselles.

## Opcions de `_config.yml`

- `cv_pdf`: ruta a un PDF del CV. Si està buit, l'enllaç no es mostra.
- `giscus`: comentaris amb GitHub Discussions (omple `repo_id` i `category_id` des de https://giscus.app).

## Previsualitzar en local

```bash
bundle install
bundle exec jekyll serve
```

Obre http://localhost:4000. Afegeix `--unpublished` a l'ordre per veure també els esborranys.

En local (entorn `development`) es veu un requadre on anirà la foto i no es carreguen les analítiques de GoatCounter; a GitHub Pages (entorn `production`) no surt el requadre fins que poses la foto, i les analítiques sí que s'hi carreguen.
