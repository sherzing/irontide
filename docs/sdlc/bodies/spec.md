# A body of its own for each crew: spec

status: accepted by the owner 2026-12-18 (D-220), as written: the points marked **[assumed]** were mine and
stand with it · written 2026-12-17 from the owner's four answers of that day (D-217) · bead irontide-t2u ·
intent: [intent.md](intent.md)

## Words

- **Body**: what is drawn of a soldier below the neck (torso, arms, hips, legs, feet) with its paint. With his
  **head** and his **kit** it makes the soldier the others see.
- **Today's body**: the armoured soldier every crew wears now, repainted (`Soldier.glb`).
- **The skeleton**: the 49 bones a soldier moves by and the clips that move them. It comes with today's body.
- **Far-off form**: a plainer make of a body or a head, drawn while the soldier is small on the screen.
- **The sheet**: one page of pictures a body is judged on. **A round**: one sheet and the owner's word on it.

## What is found today

Measured 2026-12-17. A Watch soldier is 11,376 triangles, close by and far off. A Freight soldier is about
23,000 close by (today's body without its helmet 9,422, his own head 12,900, kit) and about 11,800 far off,
where the head is drawn in its plain form. A crew has one body material and one texture of 1024 px. The clips
are Idle, Walk and Run; aiming, crouching, leaning and falling are made in code on the bones. A frame on
Drydock draws about 2.2 million triangles, of which ten soldiers are a twentieth. The server never loads a
soldier: it knows a standing shape and a position (`hitCharacter` in `shared/collision.js`). A player's own
shots are tested in the browser against capsules on the bones (`HIT` in `client/src/characters.js`).

## What it costs

| Where | What a new body changes | Bound |
| --- | --- | --- |
| Server | Nothing. It loads no body, and a soldier's size, eyes and shapes to hit stay. | No file in `server/` changes, in `shared/` only `crews.js`; a snapshot has the bytes it had |
| Client, each frame | A soldier costs by his triangles (drawn for the picture and again for each shadow), his materials and his bones. Four different bodies cost what four soldiers in one body cost: soldiers are drawn one by one already. | Close by at most 22,800 triangles, head and kit included; far off at most 11,400; no more materials than that crew has today; the same 49 bones |
| Client, at load | A body is made in code while the level loads: time and memory. | All four are made before a match's first frame, in under 1 s together on the dev machine **[assumed]**; one texture of 1024 px a crew, as today |
| Download | None for the bodies: they are code. `Soldier.glb` (2.2 MB) stays for the skeleton. | The built client grows by under 100 KB **[assumed]** |

Twice today's Watch soldier is what a Freight soldier already costs since his head (D-214), so the Freight's
new bodies have no more room than today's body gave them; the Watch's have.

## What is built

1. **A body is modelled in code**, part by part, and bound to the skeleton: every point of it follows the
   bones near it, as today's does. Clothes are pieces that overlap as clothes do: a sleeve goes into an
   armhole, a trouser leg under a jacket's hem.
2. **Each crew gets its own** **[assumed: the looks follow each crew's words in the Crew drawer]**:
   - Boarding Team: fatigues in one dark grey-green, a plate carrier, the helmet with its headset.
   - Clearance Divers: a close graphite suit with quiet teal flashes, the same helmet with dark glass.
   - Hill Men: a loose olive jacket under a khaki rig, loose tan trousers, boots, the bedroll.
   - Runners: a light canvas jacket with its sleeves, a pale shirt showing at the belt, pale washed jeans,
     brown gloves: the look the owner chose on 2026-12-21 (D-235). Before that: a pale short-sleeved top under
     a dark vest, bare forearms, washed jeans.
3. **Heads.** The Freight keep the heads they have. The Watch get a helmet modelled as a head of its own,
   one shape for both crews **[assumed]**: today's helmet is part of today's body.
4. **Hands are today's**, cut from today's body as its head is cut away now, gloved for the Watch and
   skin for the Freight **[assumed]**; the Runners' are gloved in brown, as their chosen look has them (D-235).
   Fingers are the costliest part to model and the least seen.
5. **Paint.** A body carries a texture painted in code: cloth, seams, pockets, wear.
6. **A far-off form** of every body, switched as the head's is, by how large the soldier is on the screen.
7. **The rules of dress hold** and `scripts/crew-check.mjs` reads them off the new bodies.
8. **Everything that hangs on the skeleton stays**: clips, poses, what a shot hits, the ragdoll, kit on
   bones, the weapon in the hands, crew ids, the Crew drawer. Today's body stays in the game as the body of a
   crew whose own is not accepted yet, and for good as the carrier of the skeleton.
9. **This replaces "one body every soldier has; the rest is paint"** of the factions intent (D-208), crew by
   crew, as a body is accepted.

## Stages

1. **The proof: one body on the sheet.** The Hill Men first **[assumed]**: loose clothes forgive most where a
   body bends, and it is where today's plates show most. The sheet puts the new body beside today's: front,
   side and back; in the middle of a running stride; crouched and aiming; leaning; lying after a fall; close
   by and at 40 m; with its triangles. At most three rounds. No pass, and the slice stops.
   **Passed in round 1, 2026-12-21 (D-233).**
2. **The other three**, one at a time: Runners, Boarding Team, Clearance Divers **[assumed]**.
   **The Runners' passed in round 1, 2026-12-24 (D-237).** The same
   sheet, at most three rounds each. A crew whose body does not pass keeps today's.
3. **Into a match, on the preview**: the accepted bodies with their far-off forms. The cost is measured and
   told to the owner before the word to merge.
   The Hill Men's goes in first and alone, on the owner's word (D-233), while the other three are still to be
   judged; its branch is pushed, main keeps the eight crews. The Runners' follows it into the preview's matches
   on its pass (D-237), and stays there as an experiment (the owner, 2026-12-24, D-242); not pushed.

## Acceptance

1. The owner has said of each body that goes in: it looks at least as good as today's soldier.
2. A script counts each crew's soldier: at most 22,800 triangles close by and 11,400 far off, and no more
   materials than today.
3. The skeleton's bones and clips are the same by name and number as before.
4. `node scripts/aim-lab.mjs volumes` for each crew: what a shot hits covers the new body as it covers
   today's; loose cloth stands outside a capsule by at most 5 cm **[assumed]**. `aim-lab.mjs lean` passes.
5. `node scripts/death-strip.mjs - trials=40` gives 0 odd deaths, now and then 1, as today.
6. `sim-test` and `net-test` are green; a snapshot of the same match has the same bytes before and after.
7. All four bodies are made before a match's first frame: a quick match with `?trace=1` leaves no stall in
   the soldiers' part of the pause trace (`client/src/trace.js`) when a crew first comes into view.
8. Frame rate with `&dr=0`, a team deathmatch of 24 on Drydock, the same preset, before and after: on the
   owner's Mac and on the second machine. More than 5% lower **[assumed]** and a body is made plainer first.
9. `crew-check` passes on the new bodies.
10. A body that fails to be made draws today's body for that crew and says so once in the console; the match
    goes on. A crew without an accepted body, and a crew id this build does not know, draw as today.
11. `play-test` on every level and the range: errors 0, every picture opened.

## Said beforehand

- **The look is the risk, not the frame rate.** I model in code. The crews took several rounds on the sheet,
  and the owner called the first heads "a melon". A body bends: shoulder, elbow, hip and knee are where a
  body made in code looks worst, which is why the sheet shows it moving and why the first body is a proof.
- **Plainer close by.** Today's body is an artist's work with detail in its texture. A body in code gains
  shape and loses some of that detail.
- **One-off for these four.** After this a new crew, or a change of clothes, is modelling again, where today
  it is a row of colours.
- **Four bodies are up to twelve rounds of judging**, and the Watch's two gain least: today's body already
  reads as a uniform. I recommended the Freight first; the owner chose all four.
- **Frame rate cannot be measured on the dev machine today**: its test browser draws in software
  (irontide-gyv). Acceptance 8 needs the owner's Mac and the second machine being free.
