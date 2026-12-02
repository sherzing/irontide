# Lying down and resting a weapon: what the proposed numbers do

Computed 2026-12-02 with the game's own firing maths (`spreadOf`, `kick` and `recoilStep` in `shared/weapons.js`,
`hitCharacter` in `shared/collision.js`), before anything is built. The target is a standing soldier who does not
move. The shooter stands still with the sights up and nobody corrects the aim: a player who pulls down does
better. Lying and rested are the spec's factors put in the place of a crouch's. Each number is the mean of 500
tries. The build's `ballistics.mjs` will print the same table (spec, Acceptance 1).

## Rounds that land on the chest

| Of 30 rounds | Standing | Crouched | Lying | Rested |
| --- | --- | --- | --- | --- |
| Carbine, single shots, 40 m or 80 m | 30 | 30 | 30 | no bipod |
| Carbine, bursts of three, 80 m | 10.2 | 11.3 | 15.9 | |
| Carbine, bursts of five, 40 m | 10.8 | 13.1 | 18.7 | |
| Carbine, bursts of five, 80 m | 5.4 | 6.5 | 8.9 | |
| Carbine, one pull, 40 m | 2.2 | 2.6 | 3.5 | |
| Machine gun, bursts of five, 40 m | 11.2 | 14.0 (today 25.5) | 24.9 | 29.8 |
| Machine gun, bursts of five, 80 m | 5.8 | 6.8 (today 9.1) | 9.0 | 15.7 |
| Machine gun, one pull, 40 m | 4.7 | 6.2 (today 13.8) | 13.0 | 22.6 |

| Of a belt of 200 in one pull | Standing | Crouched | Lying | Rested |
| --- | --- | --- | --- | --- |
| Machine gun, 40 m | 24 | 33 (today 68) | 64 | 122 |
| Machine gun, 80 m | 8 | 9 (today 16) | 17 | 36 |

"Crouched" is what a crouch gives every weapon: spread times 0.75, kick times 0.85. "Today" is the machine gun's
own crouch, 0.5 and 0.6, which stands in for its bipod.

## Single shots at the head, of 100

| | Standing | Crouched | Lying | Rested |
| --- | --- | --- | --- | --- |
| Carbine, 40 m | 93 | 100 | 100 | no bipod |
| Carbine, 80 m | 55 | 81 | 90 | |
| Carbine, 120 m | 25 | 43 | 79 | |
| Machine gun, 80 m | 35 | 62 | 83 | 93 |
| Marksman's rifle, 40 m to 120 m | 100 | 100 | 100 | 100 |

## What this says

- **One aimed shot at a body lands from any stance**, at every distance the levels have. The game has no swaying
  hands: what a stance changes is the cone the rounds scatter in and the push of each round.
- **Lying pays at the head and in automatic fire.** A carbine round at a head 80 m away lands 55 times of 100
  standing and 90 lying. Bursts land about one and a half times what they land standing.
- **Rested is the large step, and only the machine gun takes it.** A held belt at 40 m lands 122 of 200 rested,
  against 68 from today's crouch and 33 from a crouch without the stand-in.
- **The marksman's rifle gains nothing from lying or from a rest**: it is exact already. Its carrier gains a
  small body.

## The other numbers of the spec

- **Eye at 0.32 m, a body 0.45 m high.** Seen from the front a lying soldier is about a fifth of a standing one
  and under a third of a crouched one (0.27 m², against 1.37 and 0.95). From the side he is 1.8 m long, a
  little less to hit than a crouched one. From above nothing hides him.
- **A crawl of 0.9 m/s** is a fifth of a walk (4.6 m/s) and under half of a crouched walk (2.3): ten metres
  take eleven seconds.
- **0.7 s down and 1.0 s up, no shot in either.** In 0.7 s a carbine fires eight rounds: about 190 damage up
  close, nearly twice what a soldier has.
- **The view turns freely 45° to each side**; a half turn takes 1.5 s. Rested, the arc is 30° to each side: at
  40 m that is a strip 46 m wide.
