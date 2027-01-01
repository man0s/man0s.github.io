---
title: My thesis was haunting me
searchTitle: "Calchas: an app that predicts who you call"
description: It predicted who you would call next, then sat untouched for almost five years. This Christmas I had free time and an AI.
date: 2026-12-30
tags: [calchas, ai, android, thesis]
image: /blog/calchas/preview.png
imageAlt: "My thesis was haunting me: three generations of the Calchas app side by side."
---

Every engineer has an old project that won't leave them alone. Mine predicts phone calls.

It's called [Calchas](https://man0s.github.io/calchas/), after the seer of Greek mythology who foretold the fall of Troy. This one foretells who you're about to call. The stakes are lower, but you use it more often.

It was my [diploma thesis](https://nemertes.library.upatras.gr/items/45b703a7-d389-427f-b0b4-f1fb615611df/full). I made the first commit in April 2019, finished at the University of Patras in 2022, went off to build clouds, and never touched it again. An app that predicts who you'll contact next, and it never saw it coming that I wouldn't call.

But I knew the idea was good. That's the annoying part. A bad idea lets you sleep.

<figure>
  <ol class="shots">
    <li><img src="/blog/calchas/first.webp" srcset="/blog/calchas/first-400.webp 400w, /blog/calchas/first.webp 750w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="750" height="1176" alt="The first Calchas: a black list of people under a blue bar with a search field."><b>2013</b> The original, from before my thesis</li>
    <li><img src="/blog/calchas/thesis.webp" srcset="/blog/calchas/thesis-400.webp 400w, /blog/calchas/thesis.webp 749w" sizes="(max-width: 46rem) 30vw, (max-width: 74rem) 14rem, 20vw" width="749" height="1174" alt="The thesis version: a light grey list of people, each with the app last used to reach them."><b>2022</b> My thesis: messengers join in</li>
    <li><img src="/blog/calchas/new.webp" width="504" height="790" alt="The new Calchas: eight suggested people, some with a reason such as Missed call or Usual time."><b>2026</b> The comeback: it learns</li>
  </ol>
  <figcaption>Three generations of Calchas. Private details are covered, and the names in the new one are made up.</figcaption>
</figure>

## The bet

Then came the holidays. I had free time, and I had AI. So I made a bet: what can one kind of AI do for another? Take a machine learning app that had gathered dust for almost five years, and see how far we get.

The first new commit is from 25 December. Other people were unwrapping presents. Version 3 was out on the 26th, which is both my birthday and my name day. Some people get socks. I got my thesis back.

## I reread my thesis with an AI. We had notes.

**My test could see the future.** I had split the data at random, so the model learned from calls that came after the ones it had to predict. Fitting for a seer, less so for a scientist. Now it replays the history in order: guess, look, learn.

<figure>
  <div class="replay">
    <p>2022: split at random</p>
    <div class="dots" role="img" aria-label="Twelve calls in time order. The model has to guess the third, sixth and tenth, but has already learned from the calls that came after them."><i class="learn"></i><i class="learn"></i><i class="guess"></i><i class="future"></i><i class="future"></i><i class="guess"></i><i class="future"></i><i class="future"></i><i class="future"></i><i class="guess"></i><i class="future"></i><i class="future"></i></div>
    <p>2026: replayed in order</p>
    <div class="dots" id="replay" role="img" aria-label="Twelve calls in time order. The model learns from the first ones, guesses the next, then moves on one call at a time."><i class="learn"></i><i class="learn"></i><i class="learn"></i><i class="learn"></i><i class="learn"></i><i class="learn"></i><i class="guess"></i><i class="unseen"></i><i class="unseen"></i><i class="unseen"></i><i class="unseen"></i><i class="unseen"></i></div>
    <p class="time"><span>older</span><span>newer</span></p>
    <p class="key"><span><i class="learn"></i> learned from</span> <span><i class="future"></i> learned from the future</span> <span><i class="guess"></i> has to guess</span> <span><i class="unseen"></i> hasn’t seen yet</span></p>
  </div>
  <figcaption>Each dot is a call. At the top, the model studied with the answers from the future. At the bottom, it has to earn every guess.</figcaption>
</figure>
<script>
  // Plays the replay once whenever it scrolls into view, then rests where it started.
  (() => {
    const row = document.getElementById("replay");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const show = (now) => [...row.children].forEach((dot, i) => (dot.className = i < now ? "learn" : i > now ? "unseen" : "guess"));
    let timer;
    new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      show(6);
      if (!entry.isIntersecting) return;
      let now = 2;
      timer = setInterval(() => {
        if (now > 11) { clearInterval(timer); show(6); } else show(now++);
      }, 600);
    }, { threshold: 1 }).observe(row);
  })();
</script>

**The obvious answer was very good.** In my data, about 93% of records used the same channel as the time before. "Whatever you did last time" is an embarrassingly strong prophet, so every channel prediction now has to face it.

It's humbling to be peer reviewed at Christmas.

## What came out

The original idea still holds, and it didn't start with me. It came from my department, [Computer Engineering and Informatics (CEID)](https://www.ceid.upatras.gr/en/) at the [University of Patras](https://www.upatras.gr/en/). In 2013, my colleagues Athanasios Plessas and Vassilios Stefanis, my professor John Garofalakis, and Andreas Komninos, then a postdoc and now an assistant professor there, [showed](https://doi.org/10.4018/ijhcr.2013100104) that how often and how recently you talk to someone says a lot about who's next. The first Calchas came from their group, and my thesis built on their method. The new version builds on it again:

- **It learns.** It weighs 14 signals, such as the time of day, a missed call or a regular rhythm, and adjusts to you each time you contact someone.
- **It explains itself.** *Missed call. Usual time. Time to call.* More than the original Calchas ever offered.
- **It's a whole phone app now.** Calls, keypad, recents and contacts, rewritten from Java to Kotlin.
- **It keeps your secrets.** The thesis version sent anonymous usage data, location included, because 15 volunteers were kind enough to give me something to analyse. The new one doesn't even have internet access.

<figure>
  <div class="flows">
    <div>
      <p>2022</p>
      <ol class="flow"><li><b>Calls and messages</b> SMS, Viber, WhatsApp</li><li><b>2 signals</b> how often, how recently <span class="pips" aria-hidden="true"><i></i><i></i></span></li><li><b>Fixed weights</b> the same for everyone</li><li><b>Who</b> a list of people</li></ol>
    </div>
    <div>
      <p>2026</p>
      <ol class="flow"><li><b>Calls and messages</b> plus Signal and Telegram</li><li><b>14 signals</b> time of day, missed calls, rhythm… <span class="pips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></li><li><b>Weights that learn</b> and become yours</li><li><b>Who, how and why</b> the person, the app, the reason</li></ol>
      <p class="loop"><span>you contact someone, it learns</span></p>
    </div>
  </div>
  <figcaption>From your call log to a suggestion. In 2026 it’s a loop, and all of it stays on the phone.</figcaption>
</figure>

## It wasn't all magic

At one point, if you turned the phone sideways during a call, the button to hang up was off the screen. A phone app you can't leave. My thesis had found a new way to haunt people.

That's what I took from it: AI is very fast, and it's sometimes very fast in the wrong direction. You still have to know what good looks like, and turn the phone sideways.

## So, did I win?

Half.

**The half I won:** on simulated call logs, the first suggestion is right 36% of the time, up from 31% with the old method. The right person is among the first eight 79% of the time, up from 74%.

**The half I haven't:** those people don't exist. They're very cooperative, they have exactly the kind of habits the model looks for, and they never call their mum just because. Real people still have to prove me right.

Google Play is next. Until then, it's free and the [source is on GitHub](https://github.com/man0s/calchas). If you try it, [tell me how often it was right](mailto:e.katefidis@outlook.com).

Or just call me. It should have seen that coming.

<div class="pass promo">
  <div class="trip">
    <img src="/blog/calchas/logo.svg" width="72" height="72" alt="">
    <h2><a href="https://man0s.github.io/calchas/#install">Who will you call next?</a></h2>
    <p>Get Calchas for Android. No ads, no account, no internet permission.</p>
  </div>
  <dl>
    <div><dt>From</dt><dd>My thesis</dd></div>
    <div><dt>To</dt><dd>Your phone</dd></div>
    <div><dt>Fare</dt><dd>Free</dd></div>
  </dl>
</div>
