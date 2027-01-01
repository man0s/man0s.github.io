---
title: The PC that never really shut down
searchTitle: "amdppm.sys blue screens and Fast Startup"
description: My friend's PC kept blue-screening with 0xD1 and 0x1E. The event log blamed amdppm.sys, and every crash came after a Fast Startup.
date: 2027-01-01
tags: [windows, bsod, amdppm, troubleshooting]
image: /blog/bsod/preview.png
imageAlt: "The PC that never really shut down. Next to a blue screen blaming amdppm.sys."
---

A close friend asked me to look at his PC. It kept showing the Windows blue screen, *Your device ran into a problem and needs to restart*, and then it did restart. It happened while he was gaming, he said, or whenever the machine was working hard. It had been going on for a couple of weeks.

I know this PC. It's my old desktop tower. I've moved to a MacBook Pro and the tower was just standing there, so I gave it away for better endeavours. Blue screens were not the endeavours I had in mind, and when your gift starts crashing, you do feel a little responsible.

The patient:

- **Processor:** AMD Ryzen 5 2600, 6 cores and 12 threads
- **Graphics card:** Palit GeForce GTX 1060 StormX 6GB
- **Board:** MSI X370 Gaming Pro Carbon (MS-7A32)
- **Memory:** G.Skill 16GB DDR4-3000
- **Power supply:** Corsair CX550, 550 W
- **BIOS:** `1.L0`, from 21 January 2019
- **Windows:** 11 26H2, kernel `26100.10248`

Games, load, crash: you think of the graphics card, the power supply, the temperatures. Before anyone bought anything, I asked for the System event log, exported as a file. It had 37,504 events covering a year.

## Five crashes, one name

Each blue screen leaves a small trail in that log: the stop code, the path of the memory dump, and, if Windows has a theory, the driver it suspects.

<figure>
  <div class="screens">
    <picture><source media="(max-width: 40rem)" srcset="/blog/bsod/events-phone.webp" width="840" height="920"><img src="/blog/bsod/events.webp" srcset="/blog/bsod/events-1000.webp 1000w, /blog/bsod/events.webp 2000w" sizes="(max-width: 45rem) 92vw, 690px" width="2000" height="1040" loading="lazy" decoding="async" alt="A table of five crashes. 18 December 23:51, 0x1E, address ending in a13. 23 December 22:24, 0xD1, a13. 29 December 15:22, 0xD1, 10b. 31 December 00:43, 0x1E, a13. 1 January 14:12, 0xD1, 10b. Windows suspected amdppm.sys every time."></picture>
  </div>
  <figcaption>The five crashes, redrawn from the exported log. Times are local, from when the PC came back up.</figcaption>
</figure>

Five crashes in two weeks. Two different stop codes, and the same suspect every time: `amdppm.sys`. That isn't the graphics driver. It's the driver Windows uses to manage power on AMD processors, including putting idle cores to sleep.

The last column is my favourite. Windows loads its code at a different address on every boot, but the last three digits stay the same. Three crashes end in `a13` and two in `10b`, which suggests the same two spots in the code, over and over. Failing hardware is usually messier than that. There wasn't a single hardware error (WHEA) in the log either.

That doesn't clear the hardware, but it was enough for me to leave the graphics card alone.

## It looked like sleep

Next I checked what the PC had been doing before each crash. Every time, the log said it had recently come back from a low-power state. That looks a lot like sleep: the PC wakes up, something in the power management is left in a bad state, and sooner or later it falls over.

It's a nice theory. But the PC had never been asleep.

Just before each of those "sleeps", the log has my friend signing out, and then Windows itself asking for the power-down. The next start is recorded as boot type 1. That's not sleep. That's somebody clicking **Shut down** with [Fast Startup](https://learn.microsoft.com/en-us/troubleshoot/windows-client/setup-upgrade-and-drivers/fast-startup-causes-system-hibernation-shutdown-fail) switched on.

<figure>
  <div class="lit versus">
    <div class="claim">
      <p>Shut down, with Fast Startup</p>
      <span>Signs you out, then saves the kernel and drivers to disk. The next start <b>loads them back</b>.</span>
    </div>
    <div class="arrow" aria-hidden="true">≠</div>
    <div class="proof">
      <p>Restart</p>
      <span>Throws everything away. The next start <b>begins from zero</b>.</span>
    </div>
  </div>
  <figcaption>Yes, the button called Restart gives you the cleaner start. “Have you tried turning it off and on again” has a footnote now.</figcaption>
</figure>

All 385 low-power events in that log are shutdowns like this. Not one is real sleep.

## Seventeen and ten

Every crash came after one of those fast starts, somewhere between 19 minutes and 4 hours in.

<figure>
  <div class="lit nights">
    <div class="night" style="--d: 8%"><b>18 Dec</b><span class="at">23:32</span><span class="bar" aria-hidden="true"><i></i></span><span class="gap">19 min</span><span class="at crash">23:51 <em>0x1E</em></span></div>
    <div class="night" style="--d: 8%"><b>23 Dec</b><span class="at">22:03</span><span class="bar" aria-hidden="true"><i></i></span><span class="gap">20 min</span><span class="at crash">22:24 <em>0xD1</em></span></div>
    <div class="night" style="--d: 100%"><b>29 Dec</b><span class="at">11:24</span><span class="bar" aria-hidden="true"><i></i></span><span class="gap">3 h 58</span><span class="at crash">15:22 <em>0xD1</em></span></div>
    <div class="night" style="--d: 48%"><b>30 Dec</b><span class="at">22:47</span><span class="bar" aria-hidden="true"><i></i></span><span class="gap">1 h 55</span><span class="at crash">00:43 <em>0x1E</em></span></div>
    <div class="night" style="--d: 47%"><b>1 Jan</b><span class="at">12:21</span><span class="bar" aria-hidden="true"><i></i></span><span class="gap">1 h 51</span><span class="at crash">14:12 <em>0xD1</em></span></div>
  </div>
  <figcaption>From pressing the power button to the blue screen. The 30 December evening ended after midnight.</figcaption>
</figure>

The last one deserves a mention. He shut the PC down on 31 December and turned it on again on New Year's Day, and Windows loaded back the kernel it had saved the year before. New year, same kernel. It lasted 1 hour and 51 minutes, which is still better than most resolutions.

Five out of five sounds damning until you remember that he shuts his PC down like everybody else, so most starts are fast starts. The fair question is what happened on the other ones.

<figure>
  <div class="lit starts">
    <p>After Shut down <span>17 starts, 5 crashes</span></p>
    <div class="row" aria-hidden="true"><i class="hit"></i><i class="hit"></i><i class="hit"></i><i class="hit"></i><i class="hit"></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <p>From zero <span>10 starts, no crashes</span></p>
    <div class="row" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  </div>
  <figcaption>Every start from the December update to the day of the export, leaving out two quick restarts during the update. Filled means it ended in a blue screen.</figcaption>
</figure>

Five out of seventeen against zero out of ten. If the type of start made no difference, you'd still see a split like this about one time in thirteen. That's a good lead. It isn't proof.

The other lead is the calendar. Windows 11 26H2 arrived on 6 December and the December update, KB5143579, a week later. The first of these crashes came five days after that.

And the games? My friend may well be right that he was playing. The System log doesn't record what was on the screen. But you turn the PC on, you start a game, and whatever goes wrong in the next few hours goes wrong during the game.

## Somebody else has it too

Searching for the driver and the stop code led me to [an open GitHub issue](https://github.com/microsoft/Windows-driver-samples/issues/1443) from 13 December. A Ryzen laptop, the same `0xD1`, the same kernel, `26100.10248`. Its author opened the full dump and found the crash in `amdppm.sys`, at the moment Windows puts an idle core to sleep.

It's a close relative, but I can't call it the same bug. On that laptop the crash goes through Hyper-V, and nothing in my friend's log shows Hyper-V running. The way to find out is to open his dumps, and I haven't done that yet.

## The hidden switch

The issue also has a workaround: tell Windows to never put idle cores to sleep. The setting is called **Processor idle disable**, and it's hidden. From PowerShell as administrator, unhide it, set it for mains and battery, and apply the plan:

```powershell
powercfg /attributes SUB_PROCESSOR 5d76a2ca-e8c0-402f-a133-2158492d58ad -ATTRIB_HIDE
powercfg /setacvalueindex SCHEME_CURRENT SUB_PROCESSOR 5d76a2ca-e8c0-402f-a133-2158492d58ad 1
powercfg /setdcvalueindex SCHEME_CURRENT SUB_PROCESSOR 5d76a2ca-e8c0-402f-a133-2158492d58ad 1
powercfg /setactive SCHEME_CURRENT
```

<figure>
  <div class="screens">
    <img src="/blog/bsod/terminal.webp" srcset="/blog/bsod/terminal-1000.webp 1000w, /blog/bsod/terminal.webp 2000w" sizes="(max-width: 45rem) 92vw, 690px" width="2000" height="1240" loading="lazy" decoding="async" alt="PowerShell output. Before: the AC and DC values of Processor idle disable are 0x00000000. After: both are 0x00000001.">
  </div>
  <figcaption>Before and after on my friend's PC, redrawn and shortened. 1 means idle is disabled.</figcaption>
</figure>

To undo it, run the same commands with `0` instead of `1`. You will want to, eventually. The processor never rests, so it uses more power, runs warmer, and Task Manager can show it as busy when it's doing nothing. The setting also belongs to one power plan, so switching plans switches it off.

The last crash was today, so I can't tell you yet whether it worked. The longest gap between two crashes was six days. One quiet evening means nothing. A few quiet weeks would.

## What comes next

One change at a time, or we'll never know which one helped:

1. **Wait.** If it crashes with idle disabled, this theory is wrong.
2. **Swap the workaround.** If it stays quiet, turn idle back on and Fast Startup off: Control Panel, Power Options, *Choose what the power buttons do*. If that holds too, it's the better deal. It costs a few seconds at startup instead of a processor that never rests.
3. **Read the dumps.** They're in `C:\Windows\Minidump`. WinDbg and `!analyze -v` should show whether this is the crash from the GitHub issue.
4. **Update the BIOS and the chipset driver.** The BIOS is almost eight years old. [MSI's page](https://www.msi.com/Motherboard/X370-GAMING-PRO-CARBON/support) and [AMD's](https://www.amd.com/en/support) have the current ones. Long overdue, and given whose tower it used to be, I can't really blame him for that. Still, not in the same week as the rest.

The log also has two things I can't explain. There's an older blue screen from 27 October, with a different stop code (`0x154`), no suspect and a dump that failed to save. And 66 times in that year the PC went down without a clean shutdown and without a stop code. That can be a power cut, a held power button or a tired power supply, and it started long before December. I'm not going to squeeze either into this story just because they're in the same file.

If yours does this too, you can check your own last start:

```powershell
Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName='Microsoft-Windows-Kernel-Boot'; Id=27} -MaxEvents 1 | Format-List TimeCreated, Message
```

`0x0` is a start from zero, `0x1` is Fast Startup. If your PC misbehaves after every `0x1`, try Restart before you buy a graphics card.

<div class="pass promo">
  <div class="trip">
    <img src="/blog/bsod/logo.svg" width="72" height="72" alt="">
    <h2><a href="https://github.com/microsoft/Windows-driver-samples/issues/1443">Same crash? Add yours</a></h2>
    <p>The open issue about amdppm.sys and 0xD1. Bring your stop code and, if you can, a dump.</p>
  </div>
  <dl>
    <div><dt>From</dt><dd>Shut down</dd></div>
    <div><dt>To</dt><dd>Actually off</dd></div>
    <div><dt>Fare</dt><dd>One memory dump</dd></div>
  </dl>
</div>
