---
title: "SafeClick: cybersecurity basics in three languages"
description: "How my high school research project became an open-source platform for learning cybersecurity, in Catalan, Spanish and English."
date: 2023-12-09
last_modified_at: 2026-12-19
ref: safeclick
tags: [cybersecurity, projects, teaching]
summary:
  - "SafeClick is a free, open-source platform with introductory cybersecurity courses in Catalan, Spanish and English."
  - "It started as my batxillerat research project and is built with PHP (Laravel) and MySQL."
  - "In 2024 it won 2nd place in the Igualada Research Award (Science and Technology), awarded by the University of Lleida."
---
> At present, this project is **deprecated**.
{: .callout .warning}

Most people only think about cybersecurity once something has gone wrong: a reused password leaks, a fake delivery text looks convincing, an account stops being theirs. Good introductory material exists, but a lot of it is only in English, or assumes you already speak the vocabulary.

I wanted something a curious person could start in their own language, for free, without feeling lost on the first page. That idea became SafeClick, and my *treball de recerca*, the research project every batxillerat student in Catalonia completes.

## What's inside

SafeClick is organised as short courses on everyday security topics. Each course combines:

- **Lessons** that explain one idea at a time, with real examples instead of definitions.
- **Practical exercises** to apply what you just read, because recognising a phishing email in theory and in your inbox are different skills.
- **Progress tracking**, so you can leave a course and pick it up where you stopped.

Every course is available in Catalan, Spanish and English.

## A taste of the exercises

This is the kind of question SafeClick asks after a lesson on phishing.

<div class="quiz" data-answer="3">
  <p class="quiz__q">You get a text from a delivery company asking you to pay €1.99 in customs fees through a link. What's the safest thing to do?</p>
  <ol>
    <li>Pay it. It's a small amount and the parcel might be real.</li>
    <li>Open the link to check whether the website looks legitimate.</li>
    <li>Ignore the link and check the order in the company's official app or website.</li>
  </ol>
  <p class="quiz__explain">Small amounts and a sense of urgency are classic phishing tricks: they lower your guard. A convincing website proves nothing. Go to the source yourself instead of trusting the link you were sent.</p>
</div>

## How it's built

SafeClick is a PHP application built with Laravel, backed by a MySQL database. Laravel handles routing, user accounts and the course structure; MySQL stores the courses, lessons and each learner's progress. The project is open source.

Building it meant learning the MVC pattern properly, designing a database for content that exists in three languages, and thinking about security from the other side: a platform that teaches security had better not be the easiest target on the internet.

## Recognition

In 2024 SafeClick won **2nd place in the Science and Technology category of the Igualada Research Award**, awarded by the University of Lleida (UdL). It was a nice confirmation that accessible security education is worth the effort.

*[MVC]: Model–view–controller, a way of splitting an application into data, presentation and logic
*[UdL]: Universitat de Lleida
