# 59: product and pass marks

Written 24 Dec 2026, **before any model was run**. Marks are never loosened after results.

## Product
Someone with an old tablet, laptop or TV near a window opens a page. When a real bird sings outside, that bird flies into
a 3D paper theatre, perches, and its beak follows the sound the microphone hears. A postcard and short replay at day's end.

## Test 1: hearing
**Model** BirdNET+ V3.0 Global 12K, pruned FP16 ONNX, with BirdNET Geomodel 4.1 for place and week.
**Data** Tune only on the *tune* set. The *held-out* set is run once with frozen settings.

| Set | Europe | North America |
|---|---|---|
| Tune | WABAD BIAL (Poland) | Powdermill recordings 1 and 2 (Pennsylvania) |
| Held out | WABAD SCHG (Germany), KAR (Sweden), SLOB (Ukraine) | Powdermill recordings 3 and 4; WABAD MABI (USA) |

The app does the same as in the test: rolling windows, the same rule for letting a bird on stage, a coarse location and the
real date. Unit of scoring: one species in one minute of recording.

- **Shown bird is right:** an expert marked that species within 3 s of the sound that brought it on stage.
- **Clearly audible bird:** in that minute the expert's boxes for the species add up to 2 s or more, and the loudest box is at
  least 10 dB above the usual level of the same frequency band in that recording. Computed from sound and expert boxes only,
  before the model runs. Minutes with fewer than that do not count for or against finding.

| Mark | Pass |
|---|---|
| Shown birds that are really there | 95% or more overall, 90% or more in each region, at least 100 shown birds per region |
| Clearly audible birds found | 60% or more overall, 50% or more in each region |
| False birds with no birds present | at most 1 per 24 h, over at least 24 different hours of speech, music, household and traffic sound |

Also reported, no mark: the same speech and music through a simulated phone speaker in a room (extra hours, counted apart);
birds missed because the filter excluded them. A *bird* recording played on a phone is still a bird to any microphone; the
page says so rather than claiming to tell the difference.
One well-reasoned fix is allowed if a mark is missed, tuned on the tune set. A second look at held-out data is reported as such.

## Test 2: browser
| Mark | Pass |
|---|---|
| Same answers | In Chrome and Safari vs the full FP32 model in Python on 100 held-out clips: same top bird in 95% or more of clips where the full model is 0.5 or more sure; and browser vs Python on the *same* pruned file, biggest score difference 0.02 |
| Keeps up | 95th percentile time per window under half the step between windows, in both |
| Download | 120 MB or less in total; theatre moves and plays the sample before the model has arrived |
| One hour | No crash, no growing backlog; memory in the last 10 min within 10% of minutes 10 to 20 |

Speed on a real old tablet is **unproven** until tried on one.

## Test 3: delight
One bird flies in, perches and sings to a real recording. Judged from a recording of the screen, each yes or no:
1. The flight reads as a bird, not a sliding picture. 2. The beak clearly belongs to the sound (measured lag 100 ms or less).
3. It still feels alive when silent. 4. It looks like a made object with depth, from three camera angles. 5. A stranger would
show it to a friend. **All five must be yes.** It is my judgement, so the user's eyes stay the final check.

## Payer
To settle before the build finishes. Evidence so far: Art of Birding asks $29 to $39 a month for a slower version; Haikubox+ $59 a
year (from the brief). Working idea: free for everyone, about $24 a year for the yearbook, extra theatres and more than one screen.
No checkout is built.

## Kill line
Any missed mark after the one fix, or in month 6 fewer than 1 in 5 first-time visitors who allow the microphone come back another day.

## Results log
**24 Dec 2026, rule frozen on the tune sets, before any held-out file was scored.** A bird comes on stage when, within 5 windows (1 s apart),
4 score 0.5 or more and the best scores 0.7 or more, and the place filter gives it 0.1 or more. On the tune sets: Pennsylvania 203 shown, 97.5% right,
83% of clear birds found; Poland 54 shown, 96.3% right, 74% found. To reach 100 shown birds in Europe the held-out download was moved from MABI to
SCHG and KAR (sizes only; same random order).
**Browser, same answers and speed.** Shipped file `THREE_Q4` (the first file missed the 95% mark at 94.6%; this is the one allowed fix):
Chrome 90 of 92 clips (97.8%), p95 281 ms on 4 threads, 466 ms on 1; Safari 27 90 of 92, p95 124 ms on 4 threads, 512 ms on 1. Biggest score gap 0.0027.
Mark: under 500 ms. So Safari needs the 4-thread build, which needs two hosting headers (COOP and COEP). 1-thread Safari misses by 12 ms.

**25 Dec 2026, held-out birds, first look, frozen rule: MISSED.** 450 shown, 92.0% right (mark 95%). Europe 221 shown, 88.7% right (mark 90%):
Germany 84.4%, Sweden 98.2%, Ukraine 89.5%. North America 229 shown, 95.2% right. Clearly audible birds found: 82.0% (Europe 79.8%, North America 83.7%),
well over the 60% mark. The one fix for hearing is chosen next, on tune data only; the held-out numbers after it are a **second look**.
**One-hour run: pass.** 3,722 windows, no crash, no error, 14 windows skipped, nothing queued up; memory 302 MB in minutes 10 to 20, 328 MB in the last ten (+8.5%).
**The one hearing fix, fixed before the second look.** All 50 Pennsylvania tune files (757 clear birds) and the 17 Polish ones (19) now count. Finding had 22 points to
spare, so the bar goes up, and further up for birds the place filter thinks unlikely. Picked as the highest share right among options that find 65% or more on the tune sets:
score adjusted as logit(p) + 0.6 ln(place score), then 4 of 5 windows at 0.5 or more and the best at 0.8 or more. Tune: 98.4% right, 68% found
(Pennsylvania 98.4% and 69%; Poland 22 of 22 and 47%, on only 19 clear birds).
**25 Dec 2026, held-out birds, SECOND look, after the one fix: meets every bird mark.** 298 shown, 95.6% right (285 of 298; the plausible range is roughly 93 to 98%, so the
margin over 95% is thin). Europe 149 shown, 92.6% right (Germany 90.1%, Sweden 97.6%, Ukraine 92.6%). North America 149 shown, 98.7% right.
Clearly audible birds found: 66.5% (Europe 66.4%, North America 66.7%). None were lost to the place filter. Because the same recordings were seen twice, this is weaker
evidence than a first look.

**25 Dec 2026, conditions added by the factory session.** Light build work may start before the false-bird mark is complete; no mark changes. The product is not called ready until
(1) the full 24 h of bird-free sound is scored, and (2) one FRESH bird check on recordings never scored or tuned on meets the same marks, scored once with the rule above. That number
becomes the headline. No accuracy claim in the page copy before then. The page must have an easy "not this bird" control.

**25 Dec 2026, FRESH bird check, written down before any of its files was scored.** Rule: exactly the frozen one above
(`T 0.5, strong 0.8, need 4 of 5, place 0.1, prior 0.6`), shipped model file, same scoring code, same marks: 95% right overall, 90% in each region, 60% of clearly audible
birds found overall and 50% in each region, at least 100 shown birds per region. Judged once, all files together. A miss stops the project; no more tuning.
Files, North America: Powdermill `Recording_4_Segment_` 01, 03, 05, 07, 09, 11, 13, 15, 17, 19, 21, 23, 25 (on disk, never scored). Then the files of WABAD MABI not taken before, in the same
random order (`random.Random(59)`), for as many megabytes as the user allows. The 15 MABI files already on disk were scored in the held-out set, so they are not fresh.
Files, Europe: none on disk. The files of WABAD SCHG, KAR and SLOB not taken before, continuing the same random order, for as many megabytes as the user allows.
These are new recordings, partly from places already seen, so this is a test of new mornings, not of new countries.
Exact list, fixed before judging: `fresh-files.txt` (125 files: Powdermill 13, MABI 32, SCHG 22, KAR 36, SLOB 22). 430 MB fetched.

**25 Dec 2026, bird-free sound, full count: PASS.** 0 false birds in 24.6 h at each of four places (Berlin, Birmingham, Pittsburgh, Seattle); the mark was at most 1 per 24 h. Phone-speaker version skipped, not scored.

**25 Dec 2026, FRESH bird check, judged once: MISS. Project stopped.** No tuning after this.

| | Mark | Fresh check (headline) | Second look, held-out set |
|---|---|---|---|
| Right, overall | 95% | **94.5%** (274 of 290), MISS | 95.6% of 298 |
| Right, Europe | 90% | 91.1% of 112 | 92.6% |
| Right, North America | 90% | 96.6% of 178 | 98.7% |
| Clear birds found, overall | 60% | 64.2% of 215 | 66.5% |
| Clear birds found, Europe / North America | 50% | 59.3% / 67.4% | |

16 of 290 birds shown were wrong; 14 would have met the mark. Weakest place: SCHG, 87.8% of 41. Raw output: work folder, `log/fresh-verdict.txt`.

**25 Dec 2026, decision made AFTER seeing the result.** The 95% mark was missed and the verdict above stays MISS. The mark and the rule are unchanged, and nothing was tuned or scored again on
these recordings. The user was shown the miss and the advice to shelve, and chose to finish and publish with the result and the missed target stated on the page and in the README.

**25 Dec 2026, final build, Chrome.** All pass: keyboard, contrast (lowest 7.7:1), reduced motion, no 3D, six sizes from 320 to 1920 px, microphone blocked, missing or busy, broken download and retry, and
listening with a recording as the microphone (birds, "Not this bird", undo, picture, offline). The video was saved on the build just before the last style changes. Safari ran the model and the sample earlier
the same day, before the results sheet was added.
**First-time review, by us and not by a stranger.** Found and fixed: on a phone held sideways the start card pushed the bird behind the curtain; two sentences ran together on the start card; a zero that
read as a letter. Left as is: common American birds such as the Wood Thrush have no portrait, and the first listen needs a 90 MB download. Untested: a real microphone at a window, an old tablet, an iPhone,
Firefox, and a run of several hours on the finished page.

## Payer
**First payer: an adult child setting up an old tablet on a parent's windowsill**, or as a present. The theatre itself is free. **$24 a year** buys the yearbook (every playbill and the year's birds as a
print-ready file), extra theatres (seaside, desert, city roof) and one programme shared by two windows. Evidence: people already pay $59 a year for Haikubox+ on top of its device and Art of Birding asks
$29 to $39 a month for a slower version; commenters on the Fugleramme thread wanted one for their mum and found the panel expensive. That is evidence that people pay nearby, **not** that they will pay for this.
Nobody has been asked yet. Not built, and nothing on the page sells it. Care homes and schools come second: they need one licence for many screens and someone to answer the phone.
