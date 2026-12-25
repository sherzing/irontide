# Weapons model: spec

status: accepted 2026-12-14 ("the spec is ok, please build stage 1", D-202) · stage 1 is built and, on the owner's
word of 2026-12-24 (D-241), on main and in the live game as the Real way of shooting; what its build settled or restated is marked *(built)* below and logged (D-203, D-204) · the
points marked **[assumed]** are the builder's and stand unless the owner overturns them (D-199) · numbers:
[research.md](research.md) · bead irontide-ugr.8

## Words

- **Character**: what is written of a weapon: what it is for, good at, bad at, its weight, its effective range.
- **Position**: how a weapon is fired: *standing*, *kneeling* (the crouch key; the manuals' word), *supported*
  (rested on a top; a weapon with a bipod gains more). The screen says "rested", the word the game has already.
- **Sway**: the drift of the sights while they are up, from the shooter's body, whether he fires or not. A round
  goes where the sights point in that frame.
- **Kick**: what one round does to the sights: it throws them up and a little aside. **Climb**: how far a held
  trigger lifts them. Both come back when the trigger rests. The game has them today; sway it has not.
- **Fire mode**: what one pull of the trigger fires: one round, three, or rounds until it is let go.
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
   submachine gun, back as the sixth (Q10). Keys: carbine 1, machine gun 2, shotgun 3, bolt rifle 4, submachine
   gun 5, pistol 6 (D-201). The menu shows them as cards, and the training range shows the card of the weapon in
   hand at its lane (Q12).
2. **Sway replaces the cone with the sights up** (Q5). Its size is the shooter's measured error for the position:
   for the carbine 1.5 mil supported, 2.0 kneeling, 4.2 standing (research, rows 4, 9, 7). The other weapons scale
   from that by weight and recoil energy, then are checked against what Call of Duty publishes (Q7). The cone that
   stays is the scatter: carbine 0.25 mil, machine gun 0.65, bolt rifle 0.15 (measured), the rest derived.
   What the makers and the armies state for the two weapons the owner named is in the research, 4.8.
3. **No key to hold the breath** [assumed]: the drift is what the position and the weapon give.
4. **Every long weapon is supported on a top** by today's rule (Q6); the pistol is not. A bipod gains about twice.
5. **Without the sights a cone stays**, as today: there is nothing to show a drift on. Its size is the weapon's.
6. **Automatic fire**: the first round goes where the sights point; kick and climb per round follow recoil energy
   (carbine 5.9 J, submachine gun 2.7, machine gun 1.9 to 2.8, pistol 5.0, shotgun 35, bolt rifle 37). With the
   sights up nothing grows unseen under a held trigger: what it does is the sights jumping and climbing.
7. **Fire modes** **[assumed]**, from the owner's question (D-201): the carbine fires one round, three, or
   automatic; the submachine gun one round or automatic; the machine gun automatic only. One key changes the mode,
   and the HUD names it where it says "Auto" today. Measured: single shots win on one target, and a burst of three
   spreads 10 mil lying and 15 mil standing (research, row 14).
8. **Bots** take the same ratios on their error (Q11): by weapon, and supported when one stands still behind a top.
   *(built)* The ratio is taken against the mean of what bots carry, so that bots as a whole stay as good as they
   were; a supported bot is no steadier than the bolt rifle's bots were (0.45). Bots stand: they do not kneel.
9. **A head shot from the bolt rifle kills** (the owner, 2026-12-18, D-224), at every distance it reaches and in
   both ways of shooting. A hit on the body or a limb stays as the table has it: 88 and 70 of a soldier's 100
   up to 80 m, so two to kill. *(As the numbers stand it is so already: 194 close by, 165 at 250 m; the rule and
   its check keep it so when numbers move.)*

10. **The rifles reach as far as the real ones** (the owner, 2026-12-21, D-236, to the page that answered
   D-231; kept after two Real matches on the preview, 2026-12-24, D-239). A round ends where the manuals put the weapon's reach at one man: carbine 500 m, machine gun 600 m,
   bolt rifle 1,100 m (research, 2). Its force is whole as far as before (25, 30, 80 m) and falls in a line to
   what the round keeps of its speed at the end: half, 42 in 100, and for the bolt rifle 55 in 100, which is up
   to 8 above its round's so that point 9 holds to the end. A carbine kills with 5 hits on the body to 200 m,
   6 at 300 m, 9 at 500 m; the bolt rifle with 2 to about 1,070 m. Before: 120, 120 and 250 m, with nothing
   left beyond. Shotgun, submachine gun and pistol keep their numbers, which have no source. In a Real
   and in an Easy match alike (the owner, 2026-12-24, D-241; until then in a Real match only):
   [the shooting choice](../shooting-choice/spec.md), point 2. Bots see 70 m as before.
   What ends a far shot is now what ends a real one: the drift of the sights and, from stage 3, the drop.

**Stage 2: weight** (Q9, all four). Time to raise and to draw; sway that grows while the sights stay up; walking
and running speed; and the weapon trailing a quick turn. The view itself follows the mouse as today: it is the
sights, and with them the round, that come after.

**Stage 3: flight** (Q8). Real speed and drop for each round, sights zeroed at 25 m (pistol, submachine gun,
shotgun) or 100 m (the rifles) [assumed]. How a hit is decided when a round takes time is the draft
`docs/sdlc/flight-time/`, which this stage takes over. **Marks for the drop** **[assumed]**, from the owner's
question (D-201): the bolt rifle's scope gets a mark for 200 m and one for 300 m, placed by the game's own flight
table. A sight that does not magnify gets none, as real ones have none; its card says how low the round lands at
twice the zero.

## Said beforehand: where real numbers change play

- **Standing gets harder for every weapon**: 4.2 mil of drift where a 2.1 mil cone was. Up close, where most rounds
  already miss by the aim (D-193), this does not help.
- **The shotgun's pattern is far tighter**: 10 to 25 cm wide at 20 m, where today's is 1.5 m with the sights up.
- *(built)* **Bots with the bolt rifle or the machine gun land few rounds**: they stand, and standing these two
  wander most. Kills a bot who carries it, before and after: bolt rifle 8.3 and 1.7, machine gun 5.2 and 2.5,
  carbine 5.3 and 7.8, shotgun 10.0 and 12.6. A side of two or four bots that draws them loses its rounds.
- *(built)* **A held trigger, standing, kills less often**: ten carbine rounds at 20 m kill 70 in 100 times (93
  before), kneeling 99. The drift takes the rounds that used to find the head on the way up.
- **The machine gun kicks under half the carbine's**: the same round moves a gun of 10.9 kg less than one of
  3.4 kg, so its sights stay nearer the target under a held trigger, most of all on the bipod. Today the table has
  it the other way round (0.56° a round against 0.50°). It does not put a round nearer the mark: its scatter is
  two to three times the carbine's, and standing it sways the most of all.
- **Flight is not felt with rifles** inside 80 m (0.06 s and 1.6 cm at 50 m), and a rifle zeroed at 100 m lands
  about 9 cm low at 200 m and 20 cm at 250 m, Crosswind's longest line. The slow rounds are felt: the submachine
  gun lands about 40 cm low at 100 m.

## Acceptance

1. **The table.** `node scripts/ballistics.mjs` prints, for each weapon, position and range (10, 25, 50, 100, 200 m),
   the share of single aimed rounds and of rounds in a burst of five that land on a plate of 0.5 × 1.0 m, the
   manuals' target, with the aim left alone. It exits 1 unless:
   - carbine, supported: 0.79 to 0.90 at 100 m, the measured span from recruits to trained soldiers. A drift of
     one size cannot meet the measured hits at every range, since real shooters aim finer at a far target (2.0 mil
     at 50 m, 1.1 at 300 m): the table prints what it gives at 50 and 200 m beside the measured 0.90 and 0.67;
   - carbine, kneeling: 0.85 to 0.92 of supported at 100 m; standing: at least 0.90 at 25 m, at most 0.50 at 100 m;
   - every weapon, every range: supported ≥ kneeling ≥ standing;
   - machine gun on its bipod, bursts of five: 0.55 to 0.70 a round at 100 m, 0.30 to 0.45 at 200 m; standing,
     its aimed rounds land less than the carbine's wherever the carbine's are under 1, and a burst of five at most
     0.03 more *(built: at 10 m both land every round, and its burst climbs less than the carbine's)*;
   - shotgun: its pellets 10 to 25 cm apart at 20 m; bolt rifle, supported: at least 0.85 at 200 m;
   - kick per round: shotgun and bolt rifle over pistol and carbine, these over submachine gun and machine gun.
   Written first, and red on today's table. Run twice, it prints the same.
   It fails when a head shot from the bolt rifle would leave a soldier alive at any distance up to its reach,
   in either way of shooting, and when a body hit from it kills in one.
   It fails when a rifle's reach is not point 10's, when the carbine's force is more than 4 in 100 off the speed
   its round keeps at 100, 200, 300 or 500 m, or when the hits to kill of point 10 change.
2. **The sheets.** A check fails when a number in a sheet has no mark *measured* or *derived*, or a card shows a
   weight or range the table does not hold.
3. **Sway, in the browser** (`node scripts/aim-lab.mjs sway`): for each weapon and position the drift measured over
   10 s is within a tenth of the sheet's; a round fired at any frame leaves inside the weapon's scatter of where
   the sight's mark was (`lag` stays 0). *Half-way states*: a crouch begun, a rest setting or lost: the drift
   changes over 0.3 s and never jumps. *(built)* Sights coming up: the drift is whole the moment they are up, or a
   round snapped off would be steadier than an aimed one. *Twice*: raising the sights again starts a new drift.
4. **Support.** `rest-test` passes for carbine, submachine gun and shotgun as for the two bipod weapons; the pistol
   does not rest. Lost by a step or a turn past the arc, as today.
5. **The sixth weapon, keys and modes.** `keys ok` with the six on keys 1 to 6 in the order above; a player
   who saved keys of their own keeps them, and no key draws two weapons; `play-test … smg` prints `errors: 0`;
   bots carry it [assumed]. One press in "three" fires three rounds, or what the magazine holds; the mode is kept
   per weapon through a switch and a death; the table of check 1 has a row for each mode.
6. **Bots.** In seeded duels at 30 m a bot lands fewer rounds standing with the machine gun than with the carbine,
   and more supported than standing. `floor-test` passes. Kills a match on each level stay within a fifth of
   today's, or the difference is said and decided. *(built: Drydock -8 in 100, Breakers +4, Crosswind +17,
   Ropewalk +8, Highrise +4, Topside -3, the range +12; sim-test holds the new numbers.)*
7. **Cards.** `node scripts/ui-shot.mjs … weapons`: six cards in the menu, one at the range's lane; they fit
   1280 × 720; a card's text goes in as text.
8. **Stage 2.** Times and speeds equal the sheet's, each derived from the weight, in the order Call of Duty
   publishes (submachine gun, carbine, machine gun, bolt rifle; research, 6b) or the difference is said; a turn
   of 180° a second leaves the machine gun's sights behind by more than the carbine's, both back within 0.4 s;
   the view answers the mouse in the same frame.
9. **Stage 3.** Time and drop at 25, 50, 100 and 200 m within a twentieth of the research's tables; a round fired
   at the zero lands on the mark, and one aimed with the scope's 200 m mark at 200 m lands within 3 cm of it
   (`aim-lab sights`); the checks of the flight-time draft.
10. **Play.** After each stage the shot report (bead irontide-f3j) of the owner's match stands beside the table.
11. **The owner**: each stage on the training range and in a match with each weapon. Good is: the weapons feel
    different in the way their cards say.

## Not in this slice

A knife and a tomahawk, on keys 7 and 8: a slice of its own (`docs/sdlc/melee/`, bead irontide-woa). Lying down.
Rounds through cover. A key to hold the breath. New weapons beyond the six. New sights: a scope with marks for the
carbine would be a part fitted to a weapon.
