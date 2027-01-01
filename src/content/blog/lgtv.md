---
title: LG patched the patch. So did I.
searchTitle: "Rooting an LG webOS 7 TV with SlopBro"
description: LG closed the jsserver hole twice. My TV is rooted anyway, thanks to a race condition and a small patch of my own.
date: 2026-11-29
tags: [webos, lg, rooting, security]
image: /blog/lgtv/preview.png
imageAlt: "LG patched the patch. So did I. Next to a terminal confirming root."
---

A while back I watched the [Gamers Nexus video on LG smart TVs](https://www.youtube.com/watch?v=6IFVTcM28KA) and the [reporting that followed](https://arstechnica.com/gadgets/2026/09/lg-tv-shown-capable-of-tracking-user-activity-even-when-offline/): sets scanning the local network, fingerprinting what's on screen, and in the worst cases logging audio while they look switched off. LG denied the worst of it. I never looked at my television the same way again. It wasn't a television any more. It was a computer that phones home, sitting above my sofa.

Mine is an LG 55NANO756QC on webOS 7.6.0, and it plays Plex and YouTube. For a long time that was all it was willing to do.

I didn't want much. The [Homebrew Channel](https://www.webosbrew.org/): sideloaded apps, a YouTube client without ads, a terminal on the big screen. And the principle: it's my TV, in my living room, on my network.

The way in is public. [SlopBro](https://github.com/throwaway96/slopbro), by throwaway96, is a proof of concept for a hole in LG's `jsserver`. SlopBro proper had already failed on my TV, which is what a patch feels like from the outside. So on Sunday 29 November I turned up with a [fork](https://github.com/Adept22/slopbro-lgpsve-2445) that adds a race, and one question: would this one work?

I did what anyone should do with an untested exploit from the internet. I read it first. The payloads matched upstream byte for byte, the race argument lined up with the parser in my TV's `bootstrap.js`, and the README cheerfully admitted that nobody had run the whole thing end to end. Reassuring, in a way. Then I ran it.

## The hole, and the two patches

SlopBro gets a service running as root in four steps.

<figure>
  <div class="flows">
    <div>
      <p>From the sofa to uid 0</p>
      <ol class="flow"><li><b>Pair</b> SSAP on port 3001, one Accept on the TV</li><li><b>Serve</b> a WAM app opens my page over HTTP</li><li><b>Run</b> a fake jsserver package is launched</li><li><b>Root</b> main.js starts autoroot.sh</li></ol>
    </div>
  </div>
  <figcaption>SlopBro's route in. The first step is the same pairing service the ThinQ app uses. The second needs the TV to reach my laptop.</figcaption>
</figure>

LG's first fix blocked the fake service path. Upstream SlopBro already had an answer: point the fake service at an existing trusted directory instead, by default the Dev Mode service at `/usr/palm/services/com.palm.service.devmode`. The check passes because the path is real.

The second fix was the serious one. Resolve the path with `fs.realpathSync(path)` and refuse anything that lands outside trusted territory. Good idea. Then the patched code used the original `path` for `chdir()` and for loading the module.

Which is fine, as long as nothing changes between the two.

## Check, then use

The bug has a name as old as Unix: TOCTOU, time-of-check to time-of-use. The check and the use looked at the same string twice, and a string is not a file. Between the two lookups, a symlink can point somewhere else.

<figure>
  <div class="race">
    <div class="step">
      <b>1 · check</b>
      <code>fs.realpathSync(path)</code>
      <span class="where">k3u7 → /usr/palm/services/com.palm.service.devmode</span>
      <span class="said ok">allowed</span>
    </div>
    <div class="swap" aria-hidden="true"><span>flipper: symlink() + rename()</span></div>
    <div class="step">
      <b>2 · use</b>
      <code>chdir(path) · require(path)</code>
      <span class="where">k3u7 → /tmp/slopbro-race-…/race-service.js</span>
      <span class="said root">uid 0</span>
    </div>
  </div>
  <figcaption>Same name, two lookups, two different files. The swap in the middle is a symlink replaced atomically while jsserver is busy between its two operations.</figcaption>
</figure>

A `k3uN` link points at the trusted Dev Mode service when `realpathSync()` looks at it. A moment later, when `chdir()` and the module loader look at the same name, it points at my payload. The check says yes to one object. The code loads another.

<details>
<summary>The four things that fought me, and the plumbing that beat them</summary>

The details took longer than the idea. From the fork's notes:

- **Not directly in sticky `/tmp`.** Symlinks sitting straight in `/tmp` were rejected even when they resolved correctly. Inside a fresh non-sticky directory (`/tmp/slopbro-race-<run-id>/`) the same links worked. Protected-symlink behaviour, most likely.
- **A fresh name every attempt.** Reusing one pathname gave trusted responses with no payload run, which smells like pathname-based caching. So preallocate `k3u0` … `k3u999` and spend each one once.
- **The appIds must match.** A payload appId borrowed from another service triggers `SetAppid: Application Id already has been set`. The metadata takes the basename of the trusted service by default. `--race-app-id` overrides it.
- **Success is not `returnValue: true`.** The trusted service returns that too. Root is proven only when my payload's `process.getuid() === 0` branch writes `rooted.flag`, and autoroot success only when its wrapper exits `0`.

The plumbing: `--race-lgpsve2445` opens SSH as `prisoner` on port 9922 (the Dev Mode account I already had), uploads a flipper (`flipper.js`, Node, with a shell fallback using atomic `mv -fT`) and starts it. The flipper preallocates a fresh directory of links.

The TV runs `race.html`, which prechecks the trusted path and one static link, then calls jsserver with `k3uN`. Each call also writes a token `k3cN` so the flipper knows to advance. The flipper alternates the current link between trusted and payload - `symlink()`, then `rename()` - as fast as it can. When the check lands on trusted and the load lands on payload, `race-service.js` runs as uid 0 and starts autoroot.

</details>

## Two bugs between me and root

I ran the obvious thing:

```bash
python3 slopbro.py --race-lgpsve2445 --webos-version 7 <tv-ip>
```

The Dev Mode SSH key has to work without a password, which on my set meant the legacy `ssh-rsa` options and a temporary ssh-agent. Then it went further than I expected: past SSH, past SSAP, into `com.webos.app.adoverlayex`, flipper started. Then nothing. `wait_until_ready()` asked the TV whether the flipper had created its links using `[ -e ]`. `-e` follows the symlink, and `/usr/palm/services/com.palm.service.devmode` is invisible to the `prisoner` account. As far as the check could tell, every valid link was dangling. The launcher asked again. And again, three fresh SSH connections every 0.35 seconds, until dropbear on the TV had better things to do than answer me.

The fix was small. I added a `lexists()` that asks about the link itself, not what it points to:

```diff
+    def lexists(self, path):
+        proc = self.run(
+            "[ -L %s ] || [ -e %s ]"
+            % (_shq(path), _shq(path)),
+            check=False,
+        )
+        return proc.returncode == 0
...
-        first = self.ssh.exists(self.base + "/k3u0")
+        first = self.ssh.lexists(self.base + "/k3u0")
```

Then `wait_until_ready()` used it for the first and last preallocated name, `k3u0` and `k3u{attempts-1}`. The second run rooted in seconds: 22 successful launches, the root-only marker, autoroot exit code `0`.

I never sent my patch anywhere. Maybe it was on my todo list. Maybe I forgot the moment the TV was rooted and playing Plex again. Either way, the pull request that fixes this properly is not mine.

[Vnldwth](https://github.com/Vnldwth) opened it on 25 November, four days before my Sunday. I found out the way you find most things in your own repositories: I opened the page, saw a pull request waiting, read the description, and recognised my own bug staring back at me. I merged it on 6 December.

So yes, I patched the patch too. Then someone beat me to the fix that counts, and I found out by merging it. About the right ending for a bug I'd rediscovered by accident in my own repository.

It fixes both problems properly: `[ -L ]` instead of `[ -e ]`, one SSH command per 1.5-second poll instead of three every 0.35 seconds, a 120-second timeout, and it accepts `/media/cryptofs/apps/usr/palm/services/` as a trusted prefix too, where Dev Mode services live on some sets. Its author tested on a 55UQ7570PUJ running webOS 7.6.0-1902 (firmware 04.60.92, platform k8ap) and got root around attempt 19 of 1000. Mine is a 55NANO756QC on the same webOS and firmware, platform K8LP.

So if you try this, pull the current script. My clone is the interesting artefact, not the useful one.

## What root gives you

`ROOT CONFIRMED by root-only marker`. Then `rooting and autoroot completed successfully`. Then:

```json
{
  "returnValue": true,
  "root": true,
  "autorootExitCode": 0
}
```

The Homebrew Channel, version 0.7.3, is installed and persistence is in place. `autoroot.sh` warns you to remove the LG Dev Mode app before rebooting. Do that: the SSH account was the way in, and you don't need it any more. After the reboot the TV came back with root intact, and with a telnet root shell on port 23 that I switched off as soon as I found it. An unencrypted root shell with no password is a brave default. SSH stays, with a key.

Six minutes after root, [Glasshouse](https://github.com/rorygallagher2024/glasshouse) was running on the TV. It is the other half of the answer: a dashboard, remote, app manager and privacy switchboard on port 8080, served by the TV itself, with no LG account and no cloud.

Its Privacy tab is the reply to the article that started all this:

<figure>
  <div class="screens">
    <img src="/blog/lgtv/privacy.webp" srcset="/blog/lgtv/privacy-600.webp 600w, /blog/lgtv/privacy.webp 1000w" sizes="(max-width: 45rem) 92vw, 690px" width="1000" height="820" loading="lazy" decoding="async" alt="Glasshouse Privacy tab: Screen recognition, Ad tracking, Usage reports and LG ads on screen, all OFF.">
    <img src="/blog/lgtv/metrics.webp" srcset="/blog/lgtv/metrics-600.webp 600w, /blog/lgtv/metrics.webp 1000w" sizes="(max-width: 45rem) 92vw, 690px" width="1000" height="1000" loading="lazy" decoding="async" alt="Glasshouse Metrics tab: SoC temperature 79 degrees, processor at 18 percent, memory at 85 percent.">
  </div>
  <figcaption>Glasshouse on the TV at :8080, in light mode. The Privacy tab, everything switched off. The Metrics tab, where the SoC sits at 79 °C and memory at 85%.</figcaption>
</figure>

Screen recognition off. Ad tracking off. Usage reports off. LG ads on screen off. The Metrics tab also tells me a rooted 1.5 GB TV spends most of its day around 80 °C. After years of the TV watching the room, I can finally watch it back.

The rest of it makes the TV pleasant to use again. The Control tab is the remote: panel, inputs, playback, volume, power. The Home tab puts a launcher of your own in LG Home's place.

<figure>
  <div class="screens">
    <img src="/blog/lgtv/control.webp" srcset="/blog/lgtv/control-600.webp 600w, /blog/lgtv/control.webp 1000w" sizes="(max-width: 45rem) 92vw, 690px" width="1000" height="1000" loading="lazy" decoding="async" alt="Glasshouse Control tab: panel, source, playback, volume and power controls.">
    <img src="/blog/lgtv/home.webp" srcset="/blog/lgtv/home-600.webp 600w, /blog/lgtv/home.webp 1000w" sizes="(max-width: 45rem) 92vw, 690px" width="1000" height="1000" loading="lazy" decoding="async" alt="Glasshouse Home tab: Choose your launcher, with Glasshouse Home marked IN USE.">
  </div>
  <figcaption>The Control tab, and the Home tab where Glasshouse Home replaces LG's launcher.</figcaption>
</figure>

It gets you your own services, the filesystem, and apps LG's store doesn't stock. It doesn't get you a warranty, LG's blessing, or permanence. It's a race, not a hole. The next firmware can close it, and LG did close the jsserver hole on webOS 10 and 11 around 10 October 2026, as the fork's README warns. Mine is on webOS 7, where the patch was the `realpathSync()` check this race beats.

## A path is not a thing

Root cost one Dev Mode session and an evening, and the TV still plays Plex.

The part I keep thinking about is the fix the fork's notes recommend for LG: canonicalise the path once, validate the canonical result, and use only that canonical path for everything that follows - `chdir()`, appId resolution, module loading, cache keys. More `realpathSync()` calls around the original name do not remove the race.

A path is not a thing. It's a promise that something is there, made twice by two pieces of code. Check once, then use the thing you checked. Otherwise someone with a symlink and a free evening will use it for you.

<figure>
  <p><em>SlopBro is by <a href="https://github.com/throwaway96/slopbro">throwaway96</a>. The race edition I used lives in <a href="https://github.com/Adept22/slopbro-lgpsve-2445">this fork</a>. The initial public jsserver disclosure was <a href="https://github.com/raws0kil/jsbro-autoroot">jsbro-autoroot</a>, and <code>dangbei-overlay</code> comes from <a href="https://github.com/azoffshowy/dangbro">dangbro</a>. All of it is AGPL-3.0 and comes with no warranty. This post is for educational purposes: it documents a public exploit on my own TV, and it is not a licence to try it on anyone else's. Do this to a TV you own - yours is yours, the hotel's is neither.</em></p>
</figure>

<div class="pass promo">
  <div class="trip">
    <img src="/blog/lgtv/logo.svg" width="72" height="72" alt="" loading="lazy" decoding="async">
    <h2><a href="https://github.com/Adept22/slopbro-lgpsve-2445">Root the TV you already own</a></h2>
    <p>The LGPSVE-2445 race edition of SlopBro. Bring a webOS 7 TV and a Dev Mode SSH key.</p>
  </div>
  <dl>
    <div><dt>From</dt><dd>throwaway96</dd></div>
    <div><dt>To</dt><dd>Your living room</dd></div>
    <div><dt>Fare</dt><dd>Free, AGPL</dd></div>
  </dl>
</div>
