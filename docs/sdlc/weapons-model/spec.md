# Weapons model: spec

status: draft 2026-12-14 · both rounds of the grill answered (D-196, D-198); the points marked **[assumed]** are the
builder's and stand unless the owner overturns them (D-199) · numbers: [research.md](research.md) · bead
irontide-ugr.8

## Words

- **Character**: what is written of a weapon: what it is for, good at, bad at, its weight, its effective range.
- **Position**: how a weapon is fired: *standing*, *kneeling* (the crouch key; the manuals' word), *supported*
  (rested on a top; a weapon with a bipod gains more).
- **Sway**: the drift of the sights while they are up. A round goes where the sights point in that frame.
- **Scatter**: what weapon and round add on their own, a cone, small.
- **Flight**: the time a round takes and how far it drops. **Zero**: the distance the sights are set for.
- **Measured / derived**: a number taken from a trial or a manual, or scaled from the carbine's by weight and
  recoil energy. Every number in a sheet says which. 1 mil is 10 cm at 100 m.

## As built

*(Read from the code on 2026-12-14.)* A round leaves the screen's centre inside a cone (`spreadOf`): the carbine's
is 2.1 mil with the sights up and still, whatever the position; a crouch takes a quarter off for every weapon but
the machine gun. The sights never move by themselves. Two weapons rest. Weight is in no number; every weapon
walks and turns alike. A round arrives in the frame it is fired. A bot's error goes by its skill alone, bar the
bolt rifle. The submachine gun has a row and no key.

## What changes, in three stages

Each stage goes to the preview alone, is judged by the owner, and can be taken back without the others.

**Stage 1: character, positions, sway.**
1. **A sheet for each of six weapons** in `shared/weapons.js`, beside its numbers: the five in play and the
   submachine gun, back as the sixth on key 6 (Q10). The menu shows them as cards, and the training range shows the
   card of the weapon in hand at its lane (Q12).
2. **Sway replaces the cone with the sights up** (Q5). Its size is the shooter's measured error for the position:
   for the carbine 1.5 mil supported, 2.0 kneeling, 4.2 standing (research, rows 4, 9, 7). The other weapons scale
   from that by weight and recoil energy, then are checked against what Call of Duty publishes (Q7). The cone that
   stays is the scatter: carbine 0.25 mil, machine gun 0.65, bolt rifle 0.15 (measured), the rest derived.
   What the makers and the armies state for the two weapons the owner named is in the research, 4.8.
3. **No key to hold the breath** [assumed]: the drift is what the position and the weapon give.
4. **Every long weapon is supported on a top** by today's rule (Q6); the pistol is not. A bipod gains about twice.
5. **Without the sights a cone stays**, as today: there is nothing to show a drift on. Its size is the weapon's.
6. **Automatic fire**: the first round goes where the sights point; kick and climb per round follow recoil energy
   (carbine 5.9 J, submachine gun 2.7, machine gun 1.9 to 2.8, pistol 5.0, shotgun 35, bolt rifle 37).
7. **Bots** take the same ratios on their error (Q11): by weapon, and supported when one stands still behind a top.

**Stage 2: weight** (Q9, all four). Time to raise and to draw; sway that grows while the sights stay up; walking
and running speed; and the weapon trailing a quick turn. The view itself follows the mouse as today: it is the
sights, and with them the round, that come after.

**Stage 3: flight** (Q8). Real speed and drop for each round, sights zeroed at 25 m (pistol, submachine gun,
shotgun) or 100 m (the rifles) [assumed]. How a hit is decided when a round takes time is the draft
`docs/sdlc/flight-time/`, which this stage takes over.

## Said beforehand: where real numbers change play

- **Standing gets harder for every weapon**: 4.2 mil of drift where a 2.1 mil cone was. Up close, where most rounds
  already miss by the aim (D-193), this does not help.
- **The shotgun's pattern is far tighter**: 10 to 25 cm wide at 20 m, where today's is 1.5 m with the sights up.
- **The machine gun kicks under half the carbine's**, and from a bipod becomes the steadiest automatic weapon;
  standing it is the worst, and trailing a turn makes it worse still.
- **Flight is not felt with rifles** inside 80 m (0.06 s and 1.6 cm at 50 m). It is with the slow rounds.

## Acceptance

1. **The table.** `node scripts/ballistics.mjs` prints, for each weapon, position and range (10, 25, 50, 100, 200 m),
   the share of single aimed rounds and of rounds in a burst of five that land on a plate of 0.5 × 1.0 m, the
   manuals' target, with the aim left alone. It exits 1 unless:
   - carbine, supported: 0.79 to 0.90 at 100 m, the measured span from recruits to trained soldiers. A drift of
     one size cannot meet the measured hits at every range, since real shooters aim finer at a far target (2.0 mil
     at 50 m, 1.1 at 300 m): the table prints what it gives at 50 and 200 m beside the measured 0.90 and 0.67;
   - carbine, kneeling: 0.85 to 0.92 of supported at 100 m; standing: at least 0.90 at 25 m, at most 0.50 at 100 m;
   - every weapon, every range: supported ≥ kneeling ≥ standing;
   - machine gun on its bipod, bursts of five: 0.55 to 0.70 a round at 100 m, 0.30 to 0.45 at 200 m; standing it
     lands less than the carbine at every range;
   - shotgun: its pellets 10 to 25 cm apart at 20 m; bolt rifle, supported: at least 0.85 at 200 m;
   - kick per round: shotgun and bolt rifle over pistol and carbine, these over submachine gun and machine gun.
   Written first, and red on today's table. Run twice, it prints the same.
2. **The sheets.** A check fails when a number in a sheet has no mark *measured* or *derived*, or a card shows a
   weight or range the table does not hold.
3. **Sway, in the browser** (`node scripts/aim-lab.mjs sway`): for each weapon and position the drift measured over
   10 s is within a tenth of the sheet's; a round fired at any frame lands where the sight's mark was, to 0.05 mil
   (`lag` stays 0). *Half-way states*: sights coming up, a crouch begun, a rest setting or lost: the drift changes
   over 0.3 s and never jumps. *Twice*: raising the sights again starts a new drift, not the same one.
4. **Support.** `rest-test` passes for carbine, submachine gun and shotgun as for the two bipod weapons; the pistol
   does not rest. Lost by a step or a turn past the arc, as today.
5. **The sixth weapon.** `keys ok`; `play-test … smg` prints `errors: 0`; bots carry it [assumed].
6. **Bots.** In seeded duels at 30 m a bot lands fewer rounds standing with the machine gun than with the carbine,
   and more supported than standing. `floor-test` passes. Kills a match on each level stay within a fifth of
   today's, or the difference is said and decided.
7. **Cards.** `node scripts/ui-shot.mjs … weapons`: six cards in the menu, one at the range's lane; they fit
   1280 × 720; a card's text goes in as text.
8. **Stage 2.** Times and speeds equal the sheet's, each derived from the weight, in the order Call of Duty
   publishes (submachine gun, carbine, machine gun, bolt rifle; research, 6b) or the difference is said; a turn
   of 180° a second leaves the machine gun's sights behind by more than the carbine's, both back within 0.4 s;
   the view answers the mouse in the same frame.
9. **Stage 3.** Time and drop at 25, 50, 100 and 200 m within a twentieth of the research's tables; a round fired
   at the zero lands on the mark; the checks of the flight-time draft.
10. **Play.** After each stage the shot report (bead irontide-f3j) of the owner's match stands beside the table.
11. **The owner**: each stage on the training range and in a match with each weapon. Good is: the weapons feel
    different in the way their cards say.

## Not in this slice

A knife, which the owner asked for with Q10: a slice of its own (bead irontide-woa) [assumed]. Lying down. Rounds
through cover. A key to hold the breath. New weapons beyond the six.
