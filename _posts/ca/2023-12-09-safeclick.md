---
title: "SafeClick: ciberseguretat bàsica en tres idiomes"
description: "Com el meu treball de recerca de batxillerat es va convertir en una plataforma de codi obert per aprendre ciberseguretat, en català, castellà i anglès."
date: 2023-12-09
last_modified_at: 2026-12-19
ref: safeclick
tags: [cybersecurity, projects, teaching]
summary:
  - "SafeClick és una plataforma gratuïta i de codi obert amb cursos d'introducció a la ciberseguretat en català, castellà i anglès."
  - "Va començar com el meu treball de recerca de batxillerat i està feta amb PHP (Laravel) i MySQL."
  - "El 2024 va guanyar el 2n premi dels Premis de Recerca d'Igualada (Ciència i Tecnologia), atorgat per la Universitat de Lleida."
---

> Actualment aquest projecte es troba **descontinuat**.
{: .callout .warning}

La majoria de la gent només pensa en la ciberseguretat quan alguna cosa ja ha anat malament: es filtra una contrasenya reutilitzada, un SMS fals d'una empresa de missatgeria sembla convincent, un compte deixa de ser seu. Hi ha bon material introductori, però molt només és en anglès o dona per fet que ja domines el vocabulari.

Volia fer quelcom que qualsevol persona curiosa pogués començar en la seva llengua, gratis i sense perdre's a la primera pàgina. Aquesta idea es va convertir en SafeClick i en el meu treball de recerca de batxillerat.

## Què hi trobaràs

SafeClick s'organitza en cursos curts sobre temes de seguretat del dia a dia. Cada curs combina:

- **Lliçons** que expliquen una idea cada vegada, amb exemples reals en lloc de definicions.
- **Exercicis pràctics** per aplicar el que acabes de llegir, perquè reconèixer un correu de *phishing* en teoria i a la teva safata d'entrada són habilitats diferents.
- **Seguiment del progrés**, per deixar un curs i reprendre'l on el vas deixar.

Tots els cursos estan disponibles en català, castellà i anglès.

## Un tast dels exercicis

Aquest és el tipus de pregunta que fa SafeClick després d'una lliçó sobre *phishing*.

<div class="quiz" data-answer="3">
  <p class="quiz__q">Reps un SMS d'una empresa de missatgeria que et demana pagar 1,99 € de duanes a través d'un enllaç. Què és el més segur?</p>
  <ol>
    <li>Pagar-ho. És poca cosa i potser el paquet és real.</li>
    <li>Obrir l'enllaç per comprovar si la web sembla legítima.</li>
    <li>Ignorar l'enllaç i consultar la comanda a l'app o la web oficial de l'empresa.</li>
  </ol>
  <p class="quiz__explain">Els imports petits i la sensació d'urgència són trucs clàssics de <em>phishing</em>: fan que abaixis la guàrdia. Que la web sembli convincent no demostra res. Ves tu a la font en lloc de fiar-te de l'enllaç que t'han enviat.</p>
</div>

## Com està feta

SafeClick és una aplicació PHP feta amb Laravel, amb una base de dades MySQL. Laravel s'encarrega de les rutes, els comptes d'usuari i l'estructura dels cursos; MySQL desa els cursos, les lliçons i el progrés de cada persona. El projecte és de codi obert.

Fer-la em va obligar a aprendre bé el patró MVC, a dissenyar una base de dades per a continguts que existeixen en tres idiomes i a pensar la seguretat des de l'altre costat: una plataforma que ensenya seguretat no pot ser l'objectiu més fàcil d'internet.

## Reconeixement

El 2024 SafeClick va guanyar el **2n premi de la categoria de Ciència i Tecnologia dels Premis de Recerca d'Igualada**, atorgat per la Universitat de Lleida (UdL). Va ser una bona confirmació que la formació en seguretat accessible val la pena.

*[MVC]: Model–vista–controlador, una manera de separar una aplicació en dades, presentació i lògica
*[UdL]: Universitat de Lleida
