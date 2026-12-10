# Soldiers hold the rifle as they use it: spec

status: done 2026-12-10 (D-185); what is open below went into `GAP:` beads · intent: [intent.md](intent.md) · bead irontide-9xq

## Words

- **Hold**: where the rifle is and how it is turned, in the soldier's own frame. Three: **aim**, **ready**, **run**.
- **Sights up**: bit 16 of a soldier's state flags. A player sets it with the sights; a bot while it has someone
  in sight.

## What changes

1. **The rifle is placed, the arms follow.** The rifle no longer hangs in the right hand. It lies before the right
   shoulder in one of three holds, blended, and both arms are bent to reach it: the right hand as it always held
   it, the left on the fore-end, or as far along the rifle as the arm reaches (`HOLD` in
   `client/src/characters.js`). The legs, the spine and the head are the animation's, as before.
2. **Which hold.**
   - *Aim*: he has fired in the last 1.2 s, has his sights up, or slides. The butt at the shoulder, the rifle
     along his view, up and down with it. It comes up in about 0.1 s and goes down in about 0.4 s.
   - *Run*: 3.4 m/s and more, and not aiming. Carried low across the body, muzzle down to his left.
   - *Ready*: otherwise. Before him, muzzle down.
3. **A bot shows its sights.** A bot sets "sights up" while it has someone in sight (`shared/bots.js`): the rifle
   comes up before the first round, not with it. Nothing reads the bit but the picture.
4. **The shot leaves the muzzle.** Another soldier's flash and tracer start where his rifle's muzzle is at aim:
   0.10 m to the right of his eye, 0.21 m under it (0.02 m crouched), 0.83 m ahead.
5. **A shot through an arm into the body is a body shot.** With the rifle up, the forearms are before the chest,
   and arms count as legs. A shot is tested against every volume of the soldier: if it goes through the body, it
   is a body shot, whichever arm it meets first (as it already is for the head). From the front a soldier is hit
   as before; from the side, a round through the upper arm into the chest now counts as the chest.
6. **A kick.** Each of his shots pushes the rifle 3 cm back and tips it up, and it comes back.

## Acceptance

1. `node scripts/aim-lab.mjs rifle out.jpg` exits 0: in each of nine stances, from three sides, the rifle is at
   most 3° off the view of a soldier with his sights up (standing, looking 20° up and down, walking with his view
   50° to his left, crouched, leaning), and each wrist is at most 3 cm (right) and 4 cm (left) short of its hold.
2. `aim-lab.mjs lean` and `slide` exit 0: the head of a leaning or sliding soldier is where that player's view is.
3. `aim-lab.mjs volumes`: of the soldier drawn, a shot hits at least 85 % from each side in each stance, and
   every head drawn counts as a head shot.
4. `node scripts/death-strip.mjs - trials=40`: 0 odd deaths, now and then 1. The rifle falls from where it was held.
5. `sim-test` and `ballistics` exit 0; `play-test` prints `errors: 0` on Drydock, Crosswind and the range.
6. By hand, the owner: enemies in a match raise the rifle before they fire and carry it low when they run; nothing
   about hitting them feels different.

## Open

- **Q1: one rifle for all.** A soldier with a pistol or a machine gun is seen with the same rifle. Is that enough?
- **Q2: a reload the others see.** Today nothing shows it.
- **Q3: the left hand's grip.** The hand lies along the fore-end and does not close round it; at fighting distance
  it is not seen.

## Not in this slice

New animations for the legs, weapons of their own for the others' hands, bots that crouch (irontide-9tj).
