# First-person hands closer to reality: intent

status: draft 2026-12-25, the wrist added 2026-12-26 (D-248), waits for the owner's review · written from the
owner's words and two answers of 2026-12-25 (D-245), a comment of the day after, and the bench measures of
both days (`reports/hands/findings.md`) · the [spec](spec.md) · bead irontide-4vr

## Problem

The hands a player sees on their own weapon do not hold up beside a current shooter's. The owner, 2026-12-25,
of another browser shooter: its first-person hand "looks way better". They asked for "a spec how to make the
hand better and closer to reality", ticked the first four faults below and kept the hands gloved: "Gloves,
done properly" (D-245). The fifth they added the day after: "the wrist and the angle is also what makes it
look super odd" (D-248).

- **Shape and size.** A hand longer than 88 men in 100 have (205 mm) on a wrist thinner than 96 in 100 have
  (160 mm round), in a cuff that stands 7 mm off it all round. Glove and pads make the fingers read thick.
- **Surface.** One cloth whose colour fades from the back to the palm: no panels, seams or creases. The pads
  are boxes that stand off when a finger bends. A thread of the weave is 1 to 4 pixels wide in play.
- **The grip.** On every long gun the firing hand's fingers stand 13 to 20 mm off the grip and the trigger
  finger points into the air. Support hands sink up to 21 mm into a fore-end. In a reload fingers float 17 to
  30 mm round a magazine, or pass 16 to 29 mm through a part.
- **Sleeve and arm.** A smooth cone with no forearm in it and no elbow, stretched on a long gun's support arm
  to 1.3 to 1.5 times its length: 0.56 to 0.64 m from wrist to "elbow", where a man has 0.27 m.
- **The wrist's angle.** Nothing sets it: a hand is put on the weapon, the arm is aimed from it at a fixed
  point below the eye. The pistol's hand is bent 72 degrees at the wrist in the hold and 80 with sights up,
  where a wrist goes 60 to 70 back and 30 to 40 sideways. Support hands: 33 to 49. Reloads: up to 71.

## Outcome

1. **A glove that reads as a real one** at the size it is played at: a work or tactical glove with panels,
   seams, a knuckle panel, creases where a finger bends, and a cuff whose strap closes on the wrist.
2. **A grown man's measures** for hand, fingers, wrist, cuff, sleeve and forearm. The sleeve is cloth: it
   folds where the arm bends, gathers at the wrist and never stretches.
3. **Fingers lie on what they hold**, on every weapon, sights down and up, and in a reload. Nothing sinks in.
   The wrist is bent as a gripping hand's is, and the hand goes on from the arm.
4. **Nobody pays for it.** An office PC with built-in graphics keeps its frame rate; a level's download and
   the wait before a match stay as they are. Finer detail goes to the settings a strong machine uses.
5. **Everything else is as today**: the six weapons, their clips and timings, a crew's colours on its arms.

## For whom

Every player, in every match: the game is measured against a current big-budget shooter "above all" by "the
gun, arms and hands" (docs/product/overview.md). Players on office PCs, who must lose nothing.

## Not in this slice

Bare skin. A cut per crew. The soldier the others see. New weapons, reload motions or timings. A pistol held
in two hands (today: one). A left-handed view. The finger moving onto the trigger; movement between shots.

## How we will know

- A script measures hand, arm and every grip, fails outside the spec's ranges, and run twice writes the same.
- The owner has seen one page with today's hand beside the new one, in a match's light, and said it holds up.
- On the office machine the setting made for it passes its frame-rate check as before.

## Open questions for the owner (the recommended answer first)

1. **If a glove modelled in code does not pass the page in three rounds?** Stop the look, keep the grip work,
   decide then on a build step with a modelling program. No downloaded model: none is free and clearly so.
2. **What first?** Fingers on the gun (a script judges it), then the look (the risk). Or the look first.
3. **Who measures the office frame rate?** The machine with built-in graphics, before anything goes to main.
   The dev machine draws in software and cannot.
4. **Hand size.** Keep today's large hand, thicken the wrist, thin the glove on the fingers. Or a hand of
   middle size (193 mm), which moves every grip.
5. **An elbow.** Yes: a forearm of real length, one more bone an arm; the elbow may show in a reload.
6. **Crew colours.** One cut for all crews, painted by zone as on the crew branch; built on main.
