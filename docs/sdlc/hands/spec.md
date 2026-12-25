# First-person hands closer to reality: spec

status: draft 2026-12-25, waits for the owner's review · [intent](intent.md) · measures and sources:
`reports/hands/findings.md` · bead irontide-4vr · the points marked **[assumed]** are the drafter's

## The chosen way, and why

Today's rigged hand stays; glove, cuff, sleeve and arm are modelled again in code on it. Fingers get their
place on each weapon from the weapon's own surface, worked out once at start, not in every frame. The arm
gets a forearm of fixed length and an elbow. Shade where a hand meets the weapon is part of the hand on
every setting; today's screen pass stays on the strong settings.

Why: weapons and kit are modelled in code here; the hand's 25 joints, nine finger poses and every clip keep
working; a crew can still paint it; nothing more is downloaded; no free model of a gloved arm with a CC0 or
MIT licence was found. Fallback for creases and folds, if code does not pass: a build step with a modelling
program (its script in the repository, its result shipped), on the owner's word.

## Words

- **Hold**, **sights up**: the weapon carried ready; raised to the eye. **Firing hand**, **support hand**:
  on the grip; on the fore-end, or bringing a magazine.
- **Pad**: the palm side of a finger's last segment. **Gap**: from the glove's surface to the nearest
  surface of the weapon, in mm; minus is that far inside it.
- **Moment**: a named instant of a reload at which a hand holds a part (Acceptance 9).
- **Zone**: a named part of glove or sleeve that takes one colour; a crew paints by zone.
- **Plain make**, **fine make**: the hand on the office settings (`uhd770`, `low`), and on the stronger ones.
- **The check**: `node scripts/hand-lab.mjs`, on the bench (`npx vite --port 5177`). **The page**: one page
  of pictures, today's hand beside the new one. **A round**: one page and the owner's word on it.

## Behaviour

1. **The glove has a cut**: a back of stretch cloth, a palm of leather, strips along the sides of each
   finger, a thumb piece, fingertips, a knuckle panel, a cuff, a strap. Each is a zone; two zones meet in a
   seam. Across each finger joint lies a crease that deepens as it bends. Nothing is stuck on.
2. **The cuff closes on the wrist**; its strap goes round and ends in a tab. The sleeve's hem sits behind
   it, gathered. The sleeve folds: in rings where cloth is pushed together at the wrist and inside the
   elbow, in long folds along the forearm. It keeps its length whatever the arm does.
3. **The arm** is a forearm and an upper arm that meet in an elbow. The weapon puts the wrist, the shoulder
   sits beside the eye, the elbow follows from the two. An arm's open end is never in the picture.
4. **Hold and sights up**: the palm and every pad that grips lie on the weapon. The trigger finger lies
   straight along the weapon's side above the trigger, outside the guard. No hand shows through a sight.
5. **In a reload** a hand that holds a part goes where the part goes, from taking it to letting go.
6. **A change of setting** in a match swaps plain and fine make in one frame. **A crew's colours** go on
   by zone; a crew this build does not know gets the default colours.
7. **If the hand model does not load**, or a hand cannot be made, the match starts with the weapon alone
   and the console says so once. If only the fine make fails, the plain one is drawn on every setting.

## Limits

- **Plain make**, one hand with its arm: at most 11,110 triangles, 1 draw call, 3 texture reads of its own
  maps, one material for both hands (all as today), 27 bones (today 26). Each frame: two elbows placed; no
  search, no ray, no extra pass. **Fine make**: at most 60,000 triangles, 6 texture reads **[assumed]**.
- A first visit downloads at most 1 MB more; making the hands at start takes at most 150 ms more on the
  owner's machine **[assumed]**. No shader program is compiled after the first frame.

## Acceptance

The check prints each number beside its limit and exits 1 when one is broken.

1. **Twice the same.** `hand-lab.mjs numbers a.json`, then `b.json`: the same bytes, pixel counts included.
2. **Hand**, flat, glove on: wrist to middle fingertip 185 to 208 mm; across the knuckles 86 to 98 mm; the
   palm, wrist to the web beside the middle finger, 0.57 to 0.62 of the length. (Today 205 bare, 93, 0.57.)
3. **Fingers.** The glove adds at most 1.5 mm a side at a finger's middle joint (today 1.7 to 2.5, and
   pads). No point of a panel on hand or finger is more than 1 mm off the glove's skin, flat or gripping.
4. **Wrist and cuff.** 165 to 190 mm round the wrist (today 160). The cuff is nowhere more than 3 mm off
   it, and at most 20 mm more round (today 7 mm and 47 mm).
5. **Sleeve.** Its hem 1.15 to 1.45 times round the wrist (today 1.56); 300 to 380 mm round the thickest of
   the forearm. Its length is the same in every frame of every clip (today up to 1.9 times).
6. **Arm.** Wrist to elbow 250 to 295 mm in every frame of every clip (today 316 to 795 mm, no elbow);
   elbow to shoulder 305 to 365 mm whenever any of the upper arm is in the picture.
7. **Grip**, hold and sights up, six weapons, each hand on the weapon: the palm's median gap -1.0 to +2.0
   mm; each gripping pad and the thumb's -1.5 to +2.0 mm; no point of the glove deeper than 3 mm inside the
   weapon, of cuff or sleeve 2 mm **[assumed]**. The trigger finger's pad within 2 mm of the weapon's side,
   outside the guard's opening. (Today: pads to +20, trigger finger +28, deepest -21, cuff and sleeve -11.)
8. **Sights up**, at 1710x992, pixel ratio 2: no pixel of a hand in a sight's window (today: the carbine).
9. **Moments.** The hand that holds the part: its thumb's pad and two more pads within -1.5 to +2.5 mm of
   the part, no point deeper than 4 mm inside any part **[assumed]**. Time is the share of the reload done.

   | Weapon | Moment 1 | Moment 2 |
   | --- | --- | --- |
   | carbine, smg | magazine seated (0.565) | cocking handle back (0.795) |
   | lmg | box seated (0.49) | cover shut (0.79) |
   | shotgun | shell at the port (0.265) | shell pushed in (0.29) |
   | marksman | magazine seated (0.56) | bolt lifted (0.725) |
   | pistol | magazine on its way (0.5) | magazine seated (0.6) |

   Over a whole reload, 60 samples a second: no point deeper than 6 mm **[assumed]**.
10. **Readable.** No seam or crease is thinner than 1.2 mm, which is 2 pixels on `uhd770` at the carbine's
    distance. The check lists the zones; every two zones that meet have a seam.
11. **Cost.** The check counts triangles, draw calls, texture reads and bones on each setting against
    Limits. `load-test` passes. On the machine with built-in graphics `node scripts/cost.mjs <url>
    runs=uhd770,uhd770-floor level=all bar=1` passes, its frame rates within 3 % of the build before.
12. **Failure.** The hand model's file taken away: a quick match is played with the weapon alone, one line
    in the console. The fine make made to fail: the plain one is drawn. A setting changed: the other make.
13. **The rest.** `play-test` on every level and the range: errors 0, every picture opened. `vm-lab.mjs
    trace` as before. The nine finger poses and every clip are there by name and length as before.

**By the owner's eye**, on the page, at most three rounds a stage: hold and sights up for the six weapons at
1710x992, ratio 2; each hand close from six sides; the arm from the side; the moments close; in the light of
a dry level and of a wet one, beside today's. Good is: seams and creases are seen without looking for them;
the hand has a light and a dark side; nothing floats, nothing sinks; the sleeve reads as cloth on an arm.
**Out of scope**: as in the intent.

## Stages

1. **The check and today's page**: `hand-lab.mjs` in the repository, today's numbers beside the limits.
2. **Fingers on the gun**: Acceptance 7 and 8 on today's glove. It can go to players by itself.
3. **The proof: the pistol's hand and arm on the page** (Acceptance 2 to 6, 10). At most three rounds. No
   pass: the look stops here and the owner decides on the fallback.
4. **Both hands, six weapons, both makes, crew zones, shade**, in a match on the preview (Acceptance 11 to
   13). The cost is told to the owner before the word to merge.
5. **Reloads**: Acceptance 9, weapon by weapon, the carbine first.
