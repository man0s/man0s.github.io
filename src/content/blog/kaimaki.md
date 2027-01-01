---
title: The espresso passed every test except mine
searchTitle: "Kaimaki: dial in espresso by taste"
description: 18 grams in, 36 out, 28 seconds, and still sour. Or bitter. So I built Kaimaki, a coffee app that asks how it tastes.
date: 2026-12-31
tags: [kaimaki, coffee, android, webgl]
image: /blog/kaimaki/preview.png
imageAlt: "The espresso passed every test except mine. Next to it, the Kaimaki app pouring an espresso."
---

18 grams in. 36 grams out. 28 seconds. By every number the internet gave me, that's a good espresso.

It was sour. The next one was bitter. The numbers hadn't moved.

I'm an engineer, so my first thought was that the dashboard was fine and the users were wrong. But I was also the user, and I was the one drinking it.

## Green dashboard, bad coffee

Dose, yield and time tell you what happened to the water. They don't tell you what happened to the coffee. Two shots with the same three numbers can taste nothing alike, because the water may have gone evenly through the puck once and found a shortcut the next time.

You already own the instrument that can tell them apart. It's your tongue. What's missing is the translation: *this is sour, so what do I touch now?*

Ask that online and you get five answers. Grind finer. Pull longer. Go hotter. Change the beans. Buy a better grinder. Try all five at once and the next shot may even be better, but you'll never know why.

So I wanted something that asks one question, *how does it taste?*, and gives **one** answer.

## Kaimaki

[Kaimaki](https://man0s.github.io/kaimaki/) (καϊμάκι) is the foam on a Greek coffee. A good one means somebody paid attention. That's the whole app in one word.

<figure>
  <ol class="shots">
    <li><img src="/blog/kaimaki/pour.webp" srcset="/blog/kaimaki/pour-400.webp 400w, /blog/kaimaki/pour.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1667" alt="An espresso running from a bottomless portafilter into a double-walled glass, with a timer at 17.8 seconds."><b>Pull</b> It times the shot</li>
    <li><img src="/blog/kaimaki/taste.webp" srcset="/blog/kaimaki/taste-400.webp 400w, /blog/kaimaki/taste.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1667" alt="A map from sour to bitter and thin to strong, with a dot on the sour side."><b>Taste</b> You say what you got</li>
    <li><img src="/blog/kaimaki/advice.webp" srcset="/blog/kaimaki/advice-400.webp 400w, /blog/kaimaki/advice.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1667" alt="The advice: grind finer, from 2.25 to 2, with the reason."><b>Change</b> One thing, and why</li>
  </ol>
  <figcaption>The whole idea in three screens. This shot ran in 20 seconds and was a bit sour, so: grind finer.</figcaption>
</figure>

You put a dot on a map, from sour to bitter and from thin to strong. You get one change, the new number and the reason. After the next shot it asks whether that helped. If not, it goes back and tries something else.

A few things came along on the way:

- **Sour and bitter at once** is the case that drives people mad. It usually means the water ran unevenly, so Kaimaki leaves your recipe alone and sends you back to the puck.
- **It learns your grinder.** After a few shots it knows how many seconds one step is worth on yours.
- **It trains your tongue.** Many of us mix up sour and bitter. Ten minutes with lemon, cocoa and tea sorts that out.
- **It speaks Greek.** Twenty languages, but I mean the coffee: freddo espresso, freddo cappuccino, frappé, and Greek coffee on the stove or in hot sand. Most espresso apps have never heard of a freddo. In Greece that's not a missing feature, that's a diplomatic incident.

And it isn't only espresso.

<figure>
  <ul class="trio">
    <li><img src="/blog/kaimaki/freddo.webp" srcset="/blog/kaimaki/freddo-400.webp 400w, /blog/kaimaki/freddo.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1667" loading="lazy" alt="A freddo espresso over ice in a tall double-walled glass, with its recipe below."><b>Freddo</b> Espresso, cappuccino and frappé, with timers for the frother and a dose you set in grams</li>
    <li><img src="/blog/kaimaki/greek.webp" srcset="/blog/kaimaki/greek-400.webp 400w, /blog/kaimaki/greek.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1667" loading="lazy" alt="Greek coffee rising in a copper briki over a blue flame."><b>Greek</b> On the stove or in hot sand, one to four cups, from sketos (no sugar) to glykos (sweet), with a warning before the foam rises</li>
    <li><img src="/blog/kaimaki/progress.webp" srcset="/blog/kaimaki/progress-400.webp 400w, /blog/kaimaki/progress.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1667" loading="lazy" alt="A chart of recent shots settling between sour and bitter, with the beans and shots left."><b>Progress</b> Your shots settling between sour and bitter, bag by bag, and how many are left in it</li>
  </ul>
  <figcaption>The same idea, warmed up or iced. Every drink remembers what you settled on, so you can go back to it with one tap.</figcaption>
</figure>

Two more things stop the guessing. When a shot comes out **sour and bitter at the same time** - the case that makes people change five things at once - Kaimaki reads it as uneven flow, leaves the recipe alone and walks you through the puck instead. And if a change makes the next shot worse, it remembers, and won't send you down that road again.

It's free and open source, there's no account, and your shots stay on your device.

## What's inside

There are two apps: one for the web, and a native one for Android. The easy way to get two apps is to wrap the first one and call it native. The other easy way is to write everything twice and watch them drift apart.

I wanted neither. So they share the things that must never disagree, and nothing else.

<figure>
  <div class="twins">
    <div class="shared">
      <p>Shared</p>
      <ul><li><b>The advice</b> 17 example shots, each with the one right answer</li><li><b>The pictures</b> the same shaders, drawn by the graphics chip</li><li><b>The words</b> 20 languages, one source</li><li><b>The journal</b> one backup file that both can read</li></ul>
    </div>
    <div>
      <p>Web</p>
      <ul><li><b>Screens</b> Svelte 5</li><li><b>Logic</b> plain TypeScript</li><li><b>Graphics</b> WebGL2</li><li><b>Offline</b> service worker, IndexedDB</li></ul>
    </div>
    <div>
      <p>Android</p>
      <ul><li><b>Screens</b> Kotlin and Jetpack Compose</li><li><b>Logic</b> plain Kotlin</li><li><b>Graphics</b> OpenGL ES 3</li><li><b>Offline</b> no internet permission at all</li></ul>
    </div>
  </div>
  <figcaption>Two apps with one opinion about coffee.</figcaption>
</figure>

**The advice is a list of rules, not an AI.** Uneven first, then time, then ratio, then heat. The first rule that fits wins, and changes that made things worse lately are skipped. It fits on a page and you can [read it](https://github.com/man0s/kaimaki/blob/main/src/core/diagnose.ts) and disagree with it. The logic exists twice, in TypeScript and in Kotlin, so both have to pass the same file of example shots. If one of them changes its mind about a sour espresso, the build fails.

**The coffee is maths.** There's no 3D model and not a single photo in there. The glass, the crema, the ice and the copper briki all come from shaders: small programs that work out, for every pixel, what a ray of light would hit. The web runs it in WebGL2 and Android in OpenGL ES 3, from the same files. The Android app is about 3 MB, coffee included.

**There's no server.** Sharing a recipe makes a link or a QR code with the whole recipe inside it. Nothing to run, nothing to pay for, nothing to wake me up at night. I do that for a living, I don't need it from my coffee.

## Taste is the hard part

I built it over the holidays, again with an AI, and again it was very fast. It can write a shader for a glass of espresso in minutes. It has also never had one.

The first pour came out as two neat streams, from a machine that should have had one. The portafilter was a sealed lump, when the whole joy of a bottomless one is looking inside. The first machine sound was horrible. None of that is a bug a test would catch. You only notice if you've stood in front of the machine, waiting.

Which is the point of the app, really. Numbers get you close. Then somebody has to taste it.

## It started with a cup in Patras

My favourite coffee shop is [Origami](https://www.instagram.com/origami.coffeeshop/), in Patras, Greece. I live in Germany. That's about 1,500 km for a coffee, one way, and the ice doesn't survive the trip.

So I started experimenting at home, trying to get close to that cup. This is what I use:

- **Machine:** De'Longhi Dedica EC685, with a portafilter and a tamper
- **Grinder:** Fellow Opus, with conical burrs
- **Scale:** MHW-3BOMBER ES6029, with an auto timer and real-time flow

It's a small setup, and it's enough to make a very good espresso. It's also enough to make a very confusing one, which is how this post began.

<figure>
  <ul class="photos">
    <li><img src="/blog/kaimaki/origami.webp" srcset="/blog/kaimaki/origami-600.webp 600w, /blog/kaimaki/origami.webp 1000w" sizes="(max-width: 46rem) 45vw, (max-width: 74rem) 21rem, 31vw" width="1000" height="1250" loading="lazy" alt="A white takeaway cup that says Origami, follow the dino, held up in a car in front of a sunny street in Patras."><b>The reason</b> El Salvador Pacamara from Origami in Patras, my favourite coffee shop. This cup is why I started making coffee at home</li>
    <li><img src="/blog/kaimaki/my-freddo.webp" srcset="/blog/kaimaki/my-freddo-600.webp 600w, /blog/kaimaki/my-freddo.webp 1000w" sizes="(max-width: 46rem) 45vw, (max-width: 74rem) 21rem, 31vw" width="1000" height="1250" loading="lazy" alt="A freddo espresso with a thick layer of foam in a double-walled glass."><b>The result</b> My own freddo espresso, at home in Germany</li>
  </ul>
  <figcaption>The example beans in Kaimaki are called El Salvador Pacamara. Now you know why.</figcaption>
</figure>

## Your turn

The [web app](https://man0s.github.io/kaimaki/) works on any phone or computer. The Android app is finished and [its source is on GitHub](https://github.com/man0s/kaimaki). If the advice is wrong, [tell me](mailto:e.katefidis@outlook.com), and tell me what it tasted like.

Better espresso, less depresso.

<div class="pass promo">
  <div class="trip">
    <img src="/blog/kaimaki/logo.svg" width="72" height="72" alt="">
    <h2><a href="https://man0s.github.io/kaimaki/">How does yours taste?</a></h2>
    <p>Open Kaimaki. No ads, no account, nothing to install.</p>
  </div>
  <dl>
    <div><dt>From</dt><dd>Sour</dd></div>
    <div><dt>To</dt><dd>Sweet</dd></div>
    <div><dt>Fare</dt><dd>18 g of coffee</dd></div>
  </dl>
</div>
