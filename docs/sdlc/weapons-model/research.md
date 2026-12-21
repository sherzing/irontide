# Weapons model: what real small arms measure

Research sheet, 14 December 2026. Six classes of weapon. Measured and stated values come first; a value is computed
only where no table was published. Nothing here is tuned for play.

**How to read it**

- Every number carries a source number `(n)` from section 7 and one tag: `[measured]` (a test or trial), `[stated]`
  (stated by a manual or maker), `[computed]` (computed here; the inputs stand beside it or in 4.7), `[secondary]`
  (press, enthusiast site, Wikipedia), `[snippet]` (secondary, and seen only in a search excerpt because the page
  would not open: check again before use), `[from memory, unverified]`.
- Angles: 1 mil ≈ 1 mrad ≈ 3.44 MOA ≈ 10 cm at 100 m. "Sigma" is one standard deviation on one axis. Mean radial
  error (MRE) = 1.25 × sigma. Extreme spread (ES) is the distance between the two widest shots of a group.
- "Aiming error" is the shooter's share, "dispersion" the share of weapon and ammunition. They add as squares.
  Ph is the probability of a hit with one shot.

## 1. In short

- The shooter sets accuracy, not the gun. A rifle on a rest scatters 0.25 mil (sigma), a trained soldier on a timed
  course 1-2 mil, soldiers in field trials 3-12 mil. In mils the error shrinks with range: 2.0 at 50 m, 1.1 at 300 m.
- Position: prone and a supported foxhole are about equal. Kneeling loses about 12 % of the hits. Standing is for
  short range: snap shots scatter 5-11 mrad, and in record fire it stops being effective past 50 m.
- Automatic fire from the shoulder: only the first round is aimed. Three-round bursts spread 10 mil prone, 15 mil
  standing. Manuals keep it to 50 m and closer. Semi-automatic wins on single targets for every rifle tested.
- Machine gun against carbine: the machine gun is less precise (bench groups 2-3 times wider) and hits less round
  for round (bipod bursts 38 % at 200 m, 18 % at 300 m; rifle single shots 67 % and 42 %). It wins on weight of fire:
  half the recoil energy, a bipod, a 200-round belt, 600-800 m reach. Fired standing it was "clearly the worst".
- Official limits agree (4.8): an M249 may scatter a burst 3.3 mrad each way from a hard mount, an M4A1 its single
  shots 1.6 mrad. The maker gives the HK416-based M27 0.7 mrad single and 1.6 mrad in bursts; no trial is public.
- Call of Duty (6b) keeps the real order: lighter is handier, lower and rested is steadier, long bursts climb. It
  departs where aimed fire is a pattern to learn. Sights come up in 0.2-0.3 s (rifle), 0.3-0.5 s (machine gun).
- .45 SMG: soft recoil, slow bullet (78 cm of drop at 100 m). Buckshot: far tighter than "1 inch per yard", 50 yd by
  the manual, the hardest kick. .338: the rifle holds 0.5 MOA, the sniper 0.5-1.2 mil. Suppressed 9 mm: 20-25 dB
  quieter, still 138-146 dB at the ear, no loss of speed. Not found: positions for SMG, pistol, shotgun; sway angles.

## 2. The six classes side by side

Recoil is free recoil, computed here by the formula in 4.7. Energy is ½mv² from the stated mass and speed.

| Class (reference) | Weight | Effective range as stated | Mechanical accuracy | Cyclic rate | Free recoil `[computed]` | Muzzle velocity, energy |
| --- | --- | --- | --- | --- | --- | --- |
| Carbine 5.56 (M4, HK416) | M4 2.94 kg empty, 3.40 kg with sling and 30 rounds `[stated]` (20); HK416 14.5 in 3.49 kg empty `[stated]` (33) | 500 m point, 600 m area `[stated]` (20); HK416 450 m "main combat range", 600 m suppressive `[stated]` (34) | sigma 0.25-0.27 mil to 300 m, M16A2 with M855 from a rest `[measured]` (1) | 700-900 rpm (20); 850 rpm (33) `[stated]` | 5.9 J; 6.3 N·s | 905 m/s `[stated]` (20); 1,646 J `[computed]` |
| SMG .45 ACP (UMP45) | 2.26 kg without magazine `[stated]` (35); 2.97 kg with 25 rounds `[computed]` | UMP45: not found. M3 200 yd, Thompson about 350 yd `[stated]` (28)(29) | not found | about 600 rpm, 700 with +P `[stated]` (35) | 2.7 J loaded; 4.0 N·s | 260 m/s `[stated]` (35); 504 J `[computed]` |
| LMG 5.56 (M249, Minimi) | gun 7.44 kg `[stated]` (22); 10.85 kg with 200-round drum `[stated]` (23); Minimi Mk3 8.0-8.1 kg `[stated]` (37) | bipod 600 m point, 800 m area; tripod 800 m, 1,000 m; suppression 1,000 m `[stated]` (22) | 5-shot ES 2.0 mrad in single shots, 2.6 mrad in bursts, bench, 300 m `[measured]` (6) | 650-850 (22), 850 (23), about 800 (37), 775 (38) `[stated]` | 2.8 J gun only, 1.9 J with drum; 6.4 N·s | 922 m/s, 1,708 J `[stated]` (24)(30) |
| Pump 12 gauge, 00 buck (870, 590A1) | 3.2-3.6 kg empty `[secondary]` (49)(50) | 50 yd effective, 250 yd maximum `[stated]` (31) | 9 pellets in 6-15 mrad with a tight-wad load, 14-25 mrad with plain loads `[secondary]` (47)(48) | worked by hand; practical rate not found | 32-35 J; 14.8 N·s (14.7 N·s `[measured]` (11)) | 404 m/s `[stated]` (30)(45); 284 J a pellet, 2,560 J a shell `[computed]` |
| Bolt .338 Lapua Magnum (AXMC, TRG 42) | AXMC 7.4 kg (39); TRG 42 5.1-5.5 kg (26)(40); no scope `[stated]` | "beyond 1100 meters" `[stated]` (26); 7.62 mm M24 800 m `[stated]` (25) | "1/2-MOA or better" `[stated]` (40); 7.62 mm bolt rifles sigma 0.12 mil at 100 m, 0.18 at 600 m `[measured]` (1) | bolt; aimed rate not found | 37 J (7.4 kg) to 50 J (5.5 kg), no muzzle brake; 23.5 N·s | 890 m/s from a 680 mm barrel, 6,416 J `[stated]` (43) |
| Pistol 9 mm, suppressed (Glock 17, M9) | loaded: Glock 17 0.92 kg (41), M9 1.15 kg (27) `[stated]`; suppressor adds 0.28-0.41 kg `[stated]` (46) | 50 m `[stated]` (27) | not found | semi-automatic | 5.0 J bare; 3.1-3.5 J with a 405 g suppressor and subsonic load; 3.0 N·s | M9 with NATO ball 375 m/s, 570 J (27); 124 gr 350 m/s; 147 gr subsonic 300 m/s (45) `[stated]` |

The AWM itself was not found on a maker page; the AXMC is its successor from the same maker.

## 3. Aiming error or hit probability by firing position

Rifles unless the row says otherwise. Targets are man-size silhouettes, about 0.5 m × 1.0 m (24).

| # | Position and condition | Who and what | Result | Source |
| --- | --- | --- | --- | --- |
| 1 | Weapon alone, machine or bench rest | M16A2, M855 | sigma 0.25 mil at 50-150 m, 0.27 at 300 m, 0.32 at 600 m | (1) `[measured]` |
| 2 | Proving-ground shooter, no time limit | M16A2 | Ph 1.00 on a crouching man to 300 m, 0.90 at 500 m, 0.43 at 800 m | (1) `[measured]`, modelled in the report |
| 3 | Zeroing, prone supported, 25 m | the standard asked of any soldier | 6 of 6 rounds inside a 4 cm circle, which is 1.6 mil across | (20) `[stated]` |
| 4 | Record fire (normally a supported foxhole and prone unsupported), targets shown 3-12 s | 1,651 recruits, 1984 | hits 0.90 at 50 m, 0.79 at 100 m, 0.67 at 200 m, 0.42 at 300 m; sigma 1.96, 1.54, 1.21, 1.06 mil | (1) `[measured]` |
| 5 | Same course, what the manual expects after unit training | weak / average / strong soldier | 50 m 0.80 / 0.95 / 0.98; 100 m 0.70 / 0.90 / 0.95; 200 m 0.45 / 0.70 / 0.90; 300 m 0.25 / 0.50 / 0.80 | (20) `[stated]` |
| 6 | Foxhole supported, body armour, target shown 5 s | 15 soldiers, M4 with red-dot sight, 2012 | MRE 2.25 mrad at 50 m, 1.37 at 100 m, 1.06 at 200 m, 0.91 at 300 m; time to the shot 2.7-3.9 s. Shots more than 56 cm off were left out, so the true error is larger | (3) `[measured]`, angles `[computed]` |
| 7 | Standing unsupported from low ready, target shown 4 s | same soldiers | MRE 11.0 mrad at 10 m, 5.3 mrad at 25 m; time to the shot 1.67 s and 1.87 s | (3) `[measured]`, angles `[computed]` |
| 8 | Prone against standing from low ready, 50-150 m, target shown 3.5 s | 26 soldiers, M16A2, M4, G36 | prone gains 0.126 in hit ratio and 4.5 cm in MRE. Range costs more: 0.163 at 100 m, 0.577 at 150 m, against 50 m | (4) `[measured]` |
| 9 | Kneeling against prone unsupported and foxhole supported | 466 soldiers, 29,005 shots, record fire | kneeling "about 12% less accurate", the gap closing by 300 m; kneeling Ph 0.51 at 100 m, 0.49 at 150 m; standing "does not look to be effective at ranges beyond 50 meters" | (5) `[measured]` |
| 10 | Order of aim scatter | rifle shooters, aim traces | prone with bipod < prone < kneeling < standing; an 8.8 m/s wind added more scatter than hard exercise | (16) `[measured]`, abstract only |
| 11 | Kneeling against standing | 32 people, simulator on a force plate | kneeling: less body sway and better scores; a heavier vest: worse | (15) `[measured]`, abstract only |
| 12 | Field experiments under pressure, the worst third | 8 Army experiments, 1951-82 | sigma 11.8 mil at 25 m, 8.0 at 50 m, 5.4 at 100 m, 3.7 at 200 m, 2.9 at 300 m; for the M16A2 that is Ph 0.34 at 50 m, 0.21 at 100 m, 0.09 at 300 m | (1) `[measured]` |
| 13 | Marksmen firing side by side in a trial | 16 soldiers, M1 rifle, 1951 | Ph 0.93 at 50 m, 0.61 at 100 m, 0.23 at 200 m, 0.11 at 300 m | (1)(2) `[measured]` |
| 14 | Three-round bursts at 25 m | 10 soldiers; M16 rebarrelled to a round with under half the 5.56 impulse | mean ES 10.2 mil prone, 14.7 mil standing | (9) `[measured]` |
| 15 | Machine gun, prone on the bipod, 5-round bursts | M249, SS109 ball | hits per round fired: 63 % at 100 m, 38 % at 200 m, 18 % at 300 m, 11 % at 400 m, 5 % at 500 m and 600 m | (6) `[measured]` |
| 16 | Machine guns and an automatic rifle by position | four candidates and the M16A1, tests of 1979-80 | Ph 45-65 % to 150 m, 20 % or less beyond; prone best, "standing was clearly the worst"; 800-1,000 m random | (6) `[measured]` |
| 17 | Sniper, prone with sling or rest, no stress | 7.62 mm rifles | the shooter's own error: 0.00-0.09 mil (master riflemen, slow fire); 0.20-0.65 mil (school-trained snipers, sandbag); 0.3-0.8 mil (working sniper, timed targets) | (1) `[measured]` |
| 18 | Sniper with a cartridge above .300 Magnum | the report's judgement | 0.5-1.2 mil: its rule is 1.5 times the error, for the kick | (1) `[stated]` |
| 19 | Standing, by level of recoil | 105 soldiers and marines, 12-gauge guns of 5-12 lb | more recoil, more error, always high: over 30 % of magnum shots aimed more than 2 mils high; sideways error under 2.2 mils throughout | (11) `[measured]` |
| 20 | Walking while aiming | 22 soldiers, three loads, three speeds | each cm of standing MRE adds 0.66 cm of walking MRE; speed and load showed no effect | (14) `[measured]`, abstract only |
| 21 | After a march | standing on a simulator after up to 4 h with 45 kg (12); 12 soldiers after 11.8 km (13) | groups significantly wider (12); a higher heart rate while firing lowers hits, the load itself does not do so reliably (13) | (12)(13) `[measured]` |
| 22 | Stress, as the manual puts it | planning figures | environment costs up to 20 %; protective gear, load and lost sleep 17 % to 136 % | (20) `[stated]` |
| 23 | Pistol in real police shootings | US departments, 1970s-90s | hit rates "typically dip well below 50%": 23-31 % (New York, 1987-90), 31 of 100 suspects (Metro-Dade); misses are likelier beyond 20 ft | (19) `[measured]`, review |

What the table supports:

- A ladder of conditions: rest 0.25 mil, timed course 1-2 mil, pressure 3-12 mil. "Aiming error dominates all
  else" (1). All of it is peacetime; the effect of fear "has not been quantified" (1).
- Position ratios, the best the open sources give: kneeling about 12 % fewer hits than prone (row 9). Standing
  against prone in bursts 1.44 times the spread (row 14). Standing snap shots against supported fire about 2.4
  times the angle (rows 6-7), but the two tasks differ in range and time, so this is a rough bound.
- Time buys accuracy: 1.7-1.9 s for a standing snap shot, 2.7-3.9 s for a supported aimed shot (rows 6-7). The manual
  calls one round every 1-2 s rapid fire and one every 3-10 s slow fire (20).
- Sigma into hits, for a target w wide and h high at range R (sigma in rad): Ph = erf(w / (2√2 σR)) × erf(h /
  (2√2 σR)). Row 4's 1.21 mil at 200 m on 0.5 m × 1.0 m gives 0.67, the measured value `[computed]`. A rectangle
  flatters the silhouette at long range (0.50 against 0.42 at 300 m).

## 4. Class by class

The "good at" and "bad at" lines are a reading of the numbers above them, not quotations.

### 4.1 Carbine, 5.56 × 45 mm, select-fire (M4, HK416)

- **Data.** M4: length 756 mm stock closed, 838 mm open; 30-round magazine; effective rates 45 rpm semi-automatic,
  90 rpm burst, 12-15 rpm sustained `[stated]` (20). HK416 A5: 11 in barrel 3.13 kg, 14.5 in barrel 3.49 kg and
  851-953 mm long, "approximately 2,900 FPS" with M855, barrel not named `[stated]` (33). M855: 62 gr bullet, 26.1 gr
  charge, 3,025 ft/s at 78 ft from the muzzle `[stated]` (30). G7 ballistic coefficient 0.151 `[secondary]` (49).
- **Accuracy.** Sigma 0.25-0.27 mil gives a five-shot group about 0.8 mrad (2.8 MOA) across `[computed]`; the factor
  3.07 for five shots holds: 40,000 simulated groups give 3.07 `[computed]`. The M4 scored 0.074 lower in hit ratio than the G36 (4).
- **Recoil.** 5.9 J, 6.3 N·s, the gun moving back at 1.9 m/s `[computed]`. The Army lab states 4.39 ft-lb (6.0 J) (4).
- **Automatic fire.** "Automatic or burst fires drastically decrease the probability of hit" (21). The "first
  full-automatic shot fired may be on target", the rest land "far from the desired point of impact"; a three-round
  burst "may place only one round on the target"; use it on close-set targets at 50 m or closer `[stated]` (20).
  Training standard: ten 3-round bursts at 25 m, five target hits; full automatic is 13 rounds a second (20). A
  burst limiter adds no accuracy: the first three rounds of a longer burst land where a 3-round burst lands (10).
  "Only the first round in a short, fully automatic burst can actually be directed at a point target" (2). "For
  aimed fire on visible point targets during daylight, semiautomatic fire is superior to automatic fire. This is
  true for all rifles" (8). In the 1979-80 tests the M16A1 did best with bursts of two; across weapons Ph was 28 %
  with 2-round and 24 % with 3-round bursts, lower for longer ones `[measured]` (6).
- **Moving.** "The Soldier shoots when the sights are most stable, not based on foot position" `[stated]` (21).
- **Role.** About 80 % of effective rifle fire in two wars fell under 200 yd, 90 % under 300 yd (2). Maximum
  effective range is "the greatest distance at which a soldier may be expected to deliver a target hit" (20).
- **Good at:** aimed single shots to 300 m; quick to bring up; light. **Bad at:** hitting with anything after the
  first round of a burst; hits beyond 300 m for an average shooter (row 5).

| M855 from the M4, 905 m/s `[computed]` | 25 m | 50 m | 100 m | 200 m | 300 m | 500 m |
| --- | --- | --- | --- | --- | --- | --- |
| Time of flight, s | 0.028 | 0.057 | 0.117 | 0.251 | 0.403 | 0.782 |
| Drop below the bore line, cm | 0.4 | 1.6 | 6.5 | 28 | 70 | 242 |
| Speed, m/s | 879 | 853 | 801 | 704 | 614 | 452 |

### 4.2 Submachine gun, .45 ACP (UMP45; Thompson and M3 for the manuals)

- **Data.** UMP45: 690 mm long with the stock out, 450 mm folded; 200 mm barrel; 25-round magazine of 0.17 kg empty;
  about 600 rpm; about 260 m/s with ball `[stated]` (35). Kriss Vector .45: 3.47 kg, 165 mm barrel `[stated]` (36),
  the labels inferred from the sheet's layout. Thompson M1928A1: 4.88 kg without magazine, 600-700 rpm, 802 ft/s;
  M3: about 4.65 kg loaded, 450 rpm, 900 ft/s `[stated]` (28)(29). Ball round: 5 gr charge, 885 ft/s from the pistol
  (30); bullet 230 gr, G1 coefficient 0.153 (45); 234 gr in 1941 (28) `[stated]`.
- **Accuracy.** No measured dispersion or hit probability was found for any modern SMG, in any position.
- **Recoil.** 2.7 J, 4.0 N·s for the loaded UMP45 `[computed]`: under half the carbine's energy.
- **Automatic fire.** "Release the trigger after each burst of two or three shots and realine sights on the target
  before firing again. Short bursts can be more accurately placed than long bursts" (28). The recoil of one shot is
  "very slight", but in automatic fire "the muzzle of his gun will move upward and to the right" unless the gunner
  is braced (28). The M3 at 450 rpm shows "very little recoil or rise" (29).
- **Role.** "Primarily intended for firing at short ranges where quick shooting is required"; "only a skilled gunner
  can deliver effective fire beyond 150 yards"; against the rifle "less killing power", "less accurate at ranges
  over 150 yards", but "well suited to combat at close quarters" `[stated]` (28)(29).
- **Good at:** controllable bursts at short range; a suppressor suits it, the bullet is subsonic already.
  **Bad at:** anything past 100-150 m: the bullet needs 0.4 s to 100 m and falls 78 cm.

| .45 ACP 230 gr from the UMP45, 260 m/s `[computed]` | 25 m | 50 m | 100 m | 200 m |
| --- | --- | --- | --- | --- |
| Time of flight, s | 0.097 | 0.197 | 0.405 | 0.851 |
| Drop below the bore line, cm | 4.6 | 19 | 78 | 333 |
| Speed, m/s | 253 | 247 | 235 | 214 |

### 4.3 Light machine gun, 5.56 mm, belt-fed (M249, FN Minimi)

- **Data.** M249: 1,038 mm long; gun 7.44 kg; tripod 7.26 kg; 200-round drum 3.14 kg `[stated]` (22)(23). Minimi Mk3:
  349 mm or 465 mm barrel, 8.0-8.1 kg, about 800 rpm, belt, box, pouch or magazine `[stated]` (37). M240B in 7.62 mm,
  for contrast: 12.5 kg; bipod 600 m point and 800 m area, the same as the M249; tripod 800 m and 1,800 m (22).
- **Rates.** The manuals disagree. Sustained: 50 rpm in bursts of 3-5 (22), 85 rpm in 3-5 (23)(51), 50 rpm in 6-9 or
  100 rpm in 6-9 (24, text and table). Rapid: 100 rpm in 8-10 (22), 200 rpm in 6-8 (23)(51), 200 rpm in 10-12 (24).
  Pauses of 4-5 s (sustained) and 2-3 s (rapid). Barrel change after 10 min sustained, 2 min rapid, 1 min cyclic
  `[stated]` (22). The cyclic rate climbs from about 800 to over 1,100 rpm after some 4,000 rounds `[measured]` (6).
- **Mechanical accuracy.** From a bench at 300 m: five single shots 60 cm ES (2.0 mrad); five-round bursts 79 cm
  (2.6 mrad), the sideways spread nearly doubling `[measured]` (6). A Minimi clamped in a fixture, 5-round bursts at
  60 m: mean radius 57 mm (0.95 mrad) bare, 37 mm (0.62 mrad) with a better flash suppressor `[measured]` (7). The
  rifle's five-shot group is about 0.8 mrad (4.1). So the gun is 2-3 times less precise than the carbine.
- **By position.** "The preferred method of employment is to fire from the bipod-steadied position"; it can be fired
  from the shoulder, hip or underarm in the assault (22)(23). The tripod is "superior to the bipod legs" (24) and adds
  200 m (22). Prone was best and "standing was clearly the worst" (6). The beaten zone of a medium gun on a tripod
  "remains 2 mils wide at any range"; 82-85 % of the rounds count as the effective zone `[stated]` (23)(24).
- **Bursts.** "The shooter lost control very early in the burst ... perhaps after two or three rounds" (6). Ten-round
  bursts hit less per round than five-round bursts (13 % against 38 % at 200 m). With 2-3 round bursts on the rifle
  course the M249 killed about as many targets as the M16A1, with 48 % of rounds on target `[measured]` (6). An older
  board found bursts over three rounds of little use for automatic rifles, bipod or not, and six best for the M60 (6).
- **Recoil.** 2.8 J for the bare gun, 1.9 J with a full drum `[computed]`: a half to a third of the carbine's, from
  the same cartridge. This is what the weight buys. The barrel's compensator "lessens muzzle climb" (24).
- **Role.** "A heavy volume of continuous, accurate fire"; "greater effective range and a higher rate of fire than
  any other weapon in the present rifle squad" `[stated]` (23). The 7.62 mm M60 was judged unfit for the rifle
  squad: two men, hard to keep fed, hard to handle on the move (8).
- **Good at:** fire kept up from the bipod; suppressing to 600-1,000 m; more hits per trigger pull than a rifle.
  **Bad at:** precision; standing or moving fire; weight (two to three carbines); time to get into action.

| Range | M249, bipod, 5-round bursts: hits per round `[measured]` (6) | Expected hits per burst `[computed]` | Rifle, record fire, single shot `[measured]` (1) | Rifle, average trained soldier `[stated]` (20) |
| --- | --- | --- | --- | --- |
| 100 m | 63 % | 3.2 | 0.79 | 0.90 |
| 200 m | 38 % | 1.9 | 0.67 | 0.70 |
| 300 m | 18 % | 0.9 | 0.42 | 0.50 |
| 400 m | 11 % | 0.5 | not tested | not tested |
| 600 m | 5 % | 0.25 | not tested | not tested |

Different shooters, years and targets: an indication, not a matched trial. In the one matched trial found
(1979-80), "the M16 ... performed significantly better in all test categories" than four machine-gun candidates;
none met the requirement of 30 % hits on a standing man to 600 m (6). The Marines later gave the squad's
automatic-rifle job to a magazine-fed HK416 variant `[secondary]` (52); the maker's figures for it are in 4.8.

| M855 from the M249, 922 m/s `[computed]` | 25 m | 50 m | 100 m | 200 m | 300 m | 600 m | 800 m |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Time of flight, s | 0.028 | 0.056 | 0.115 | 0.246 | 0.395 | 1.00 | 1.60 |
| Drop below the bore line, cm | 0.4 | 1.5 | 6.3 | 27 | 68 | 377 | 886 |
| Speed, m/s | 895 | 869 | 817 | 719 | 627 | 390 | 304 |

### 4.4 Pump shotgun, 12 gauge, 00 buckshot (Remington 870, Mossberg 590A1)

- **Data.** 870: 3.2-3.6 kg, 4 to 8 rounds `[secondary]` (49); a tactical model 470 mm barrel, 978 mm long, 3.4 kg,
  6+1 `[snippet]`. 590A1: 3.2 kg empty, 470 mm barrel, 1,003 mm long, 6 rounds `[secondary]` (50). Navy 870: magazine
  3-8 rounds, usually 4 `[stated]` (31). Service 00 buck: 1,325 ft/s at 3 ft, 11,000 psi; the older brass shell holds
  26 gr of powder `[stated]` (30). Police loads: 9 pellets at 1,325 ft/s, or 8-9 at 1,145 ft/s ("reduced recoil")
  `[stated]` (45). One pellet is 8.4 mm and 3.5 g (54 gr) `[computed]` from a lead ball of 0.33 in.
- **Spread.** No table by choke opened. Two magazine tests did: short police barrels, choke not named. A tight-wad
  load spread 0.6-1.5 cm per metre (table below: widest pair of nine pellets at 1,325 ft/s; the article's text
  twice contradicts its own table) (47). Nine 00 loads from an 870 at 9 m covered 5 cm to 30 cm, most
  plain loads 13-23 cm, or 1.4-2.5 cm per metre (48). The old rule, "1 inch of spread for every yard", is 2.8 cm per
  metre: an upper bound. An excerpt of a third test says the load matters more than the choke `[snippet]`.
- **Recoil.** 14.8 N·s and 35 J for a 3.2 kg gun `[computed]`; 14.7 N·s `[measured]` for a 1¼ oz load at 1,330 ft/s,
  19.2 N·s for a 3-inch magnum (11); 20.9 N·s and 69 J for an 870 with #4 buck (1). Six times the carbine's energy.
  Higher recoil made soldiers aim high (row 19); a recoil-reducing device let them fire more shots but aim no
  better (11).
- **Role.** "Intended for guard and combat use" (30). "#00 buckshot maximum 250 yd, effective 50 yd" (31).
- **Good at:** one trigger pull, nine hits, inside 25 m; a pattern 10-25 cm wide at 20 m forgives a small aiming
  error, no more. **Bad at:** range (a pellet keeps a third of its energy at 75 m); rate of fire; reloading; recoil.

| Distance | Mossberg 500, 18 in `[secondary]` (47) | 590A1, 14 in | 870, custom barrel | Angle `[computed]` |
| --- | --- | --- | --- | --- |
| 3.7 m (12 ft) | 2.5 cm | 3.8 cm | 2.5 cm | 7-10 mrad |
| 9.1 m (30 ft) | 6.4 cm | 5.7 cm | 5.1 cm | 6-7 mrad |
| 15.2 m (50 ft) | 14 cm | 15 cm | 23 cm | 9-15 mrad |
| 18.3 m (60 ft) | 18 cm | 18 cm | 23 cm | 10-13 mrad |
| 22.9 m (75 ft) | 27 cm | 23 cm | 29 cm | 10-13 mrad |

| One 00 pellet, 404 m/s, drag of a sphere `[computed]` | 10 m | 25 m | 50 m | 75 m | 100 m |
| --- | --- | --- | --- | --- | --- |
| Time of flight, s | 0.026 | 0.069 | 0.153 | 0.251 | 0.364 |
| Drop below the bore line, cm | 0.3 | 2.2 | 10 | 26 | 53 |
| Speed, m/s (energy, J) | 370 (239) | 328 (188) | 275 (132) | 236 (97) | 206 (74) |

### 4.5 Bolt-action sniper rifle, .338 Lapua Magnum (AI AXMC, Sako TRG 42)

- **Data.** AXMC: 7.4 kg with empty magazine and brake, no scope; 686 mm barrel; 1,250 mm long, 1,040 mm folded;
  10 rounds `[stated]` (39). TRG 42: 5.3-5.5 kg (40) or 5.1 kg (26); 690 mm barrel; 1,204 mm; 5 or 10 rounds
  `[stated]`. British L115A3: 6.8 kg, 936 m/s, "1100+ m" `[snippet]` (54). Cartridge: 250 gr at 890 m/s from 680 mm,
  6,416 J, G7 0.322; 300 gr at 820 m/s, G7 0.368; the 250 gr stays "supersonic up to 1300 meters" `[stated]` (43).
  Charge 87-94 gr for a 250 gr bullet at 2,900 ft/s in the two loads the manual singles out `[stated]` (44).
- **Accuracy.** Maker: "consistent 1/2-MOA or better" (40). Measured, 7.62 mm bolt rifles with match ball: sigma 0.12
  mil at 100 m, 0.15 at 300 m, 0.18 at 600 m, 0.20 at 1,000 m (1). The British 7.62 mm rifle: "0.75 MOA at 1,000
  meters" reported `[stated]` (25). No measured .338 group was found.
- **The shooter.** Rows 17-18. A whole-system error of about 0.13 mil is needed for a near-certain hit on a
  crouching man at 600 m (1). Ph on a 0.5 m × 1.0 m target by the formula of section 3 `[computed]`, total error
  being the shooter's plus 0.15 mil for the rifle: 0.25 mil (match shooter, best case) 0.90 at 600 m and 0.65 at
  1,000 m; 0.5 mil (working sniper, good day) 0.51 and 0.25; 1.2 mil (bad day) 0.14 and 0.05. Range and wind
  errors come on top. Range reached with Ph 0.5: ordinary riflemen 300 m, a trained sniper with an accurised
  service rifle 600 m, a highly trained one with the best equipment 900 m (1).
- **Position.** Prone supported is the "steadiest position; it should be used whenever possible". "A supported rifle
  moves much less than an unsupported one, but both still move in what is known as a wobble area". A bipod made
  in the field is "not as stable" as other rests `[stated]` (25).
- **Recoil.** 23.5 N·s; 37 J in the 7.4 kg rifle, 50 J in the 5.5 kg rifle, without brake or scope `[computed]`: six
  to eight times the carbine. Brakes matter: on .50 rifles a brake cut the measured impulse by two thirds (1).
- **Role.** "Delivering precise long-range fire on selected targets" (25). The 7.62 mm M24 "has an 800-meter maximum
  effective range" and "can effectively hit targets at 1,000 meters" (25); .338 "extends the range ... beyond 1100
  meters" (26).
- **Good at:** first-round hits at 600-1,000 m from a rest; flat, fast flight. **Bad at:** anything unsupported
  (weight, kick, a narrow scope view); rate of fire; the shooter's error grows with the cartridge.

| .338 LM 250 gr, 890 m/s `[computed]` | 25 m | 50 m | 100 m | 200 m | 300 m | 600 m | 1,000 m |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Time of flight, s | 0.028 | 0.057 | 0.116 | 0.238 | 0.368 | 0.810 | 1.556 |
| Drop below the bore line, cm | 0.4 | 1.6 | 6.4 | 27 | 63 | 286 | 969 |
| Speed, m/s | 878 | 865 | 841 | 793 | 747 | 618 | 465 |

### 4.6 Service pistol, 9 × 19 mm, with suppressor (Glock 17, M9, HK USP, SIG P226)

- **Data.** Glock 17: 625 g without magazine, 915 g loaded; 114 mm barrel; 204 mm long; 17 rounds `[stated]` (41).
  M9: 960 g with empty magazine, 1,145 g loaded; 125 mm barrel; 217 mm long; 15 rounds; sight radius 158 mm;
  375 m/s, 569.5 J; maximum range 1,800 m `[stated]` (27). USP9: 770 g with magazine, 108 mm barrel, 194 mm, 15
  rounds `[stated]` (42). P226: 964 g with magazine, 112 mm barrel, 196 mm `[secondary]` (49). NATO ball: 6 gr charge,
  1,263 ft/s at 15 ft; the data sheet prints a 112 gr bullet (30), while the M9 manual's energy implies about 125 gr.
- **Accuracy.** Effective range 50 m; qualification targets stand at 7-31 m `[stated]` (27). No mechanical accuracy
  and no hit probability by position was found. In real police shootings fewer than half the shots hit (row 23).
- **Suppressor: size.** 405 g, 185 mm added length, 35 mm across (one maker); others 278-408 g and 130-190 mm
  `[stated]` (46). The maker claims are "about 31 dB" and "28 dB at the shooter's ear", ammunition not named (46).
- **Suppressor: sound** `[measured]` (18), Glock 19, peak level 15 cm from the shooter's ears. Subsonic load:
  163-164 dB bare, 138-140 dB suppressed (bullet 911, then 899 ft/s). Supersonic load: 166-167 dB bare, 146 dB
  suppressed (1,124, then 1,126 ft/s). So 20-25 dB off, and subsonic is 6-8 dB quieter than supersonic once both
  are suppressed. Across four firearms the suppressors took 17-24 dB off the peak at the ear, less with supersonic
  loads because of the bullet's own shock wave. Peaks over 140 dB count as hazardous to adults (18).
- **Suppressor: bullet.** No loss of speed. Other guns in the same test gained a little: a 9 mm carbine 844 to 854
  and 1,177 to 1,215 ft/s, a .45 pistol 727 to 760 and 796 to 847 ft/s (18). **Subsonic loads:** 147 gr at 300 m/s
  against 124 gr at 350-375 m/s `[stated]` (45): 14-20 % slower, 429 J against 494-565 J, 14 cm of drop at 50 m
  against 9.5 cm `[computed]`. Sound travels at 340 m/s.
- **Recoil.** 3.0 N·s; 5.0 J in a loaded Glock 17; 3.1-3.5 J with a 405 g suppressor and the 147 gr load
  `[computed]`. The added mass cuts recoil energy by a third. The effect of the gas trapped in the suppressor was
  not found. Whether the long, front-heavy gun aims better or worse: not found.
- **Role.** "The main use of the pistol is to engage the enemy at close range with quick, accurate fire" (27).
- **Good at:** always at hand; one hand; with subsonic loads the quietest of the six, though not quiet.
  **Bad at:** hitting beyond 25 m in a hurry; energy (a quarter to a third of the carbine's).

| 9 mm `[computed]` | 124 gr, 375 m/s: 25 m | 50 m | 100 m | 147 gr, 300 m/s: 25 m | 50 m | 100 m |
| --- | --- | --- | --- | --- | --- | --- |
| Time of flight, s | 0.069 | 0.142 | 0.298 | 0.085 | 0.172 | 0.354 |
| Drop below the bore line, cm | 2.3 | 9.5 | 41 | 3.5 | 14 | 59 |
| Speed, m/s | 353 | 335 | 307 | 291 | 282 | 268 |

### 4.7 How the computed numbers were made

- **Free recoil** (32): gun speed V = (W_e × V_e + W_c × f × V_e) / (7000 × W_gun), energy E = W_gun × V² / 64.34,
  with weights of ejecta W_e and charge W_c in grains, the gun in pounds, speeds in ft/s; f = 1.75 for rifles and
  1.50 for pistols and shotguns. Impulse is the bracket divided by 7000 × 32.17. The formula ignores brakes,
  suppressors and how the action spreads the push over time. Check: it gives 3.33 lb-s for the buckshot shell;
  3.30 lb-s was measured for a like load (11).

| Case | Gun, kg | Ejecta, gr | Speed, m/s | Charge, gr | f | Impulse, N·s | Energy, J | Gun speed, m/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M4, loaded | 3.40 | 62 | 905 | 26.1 | 1.75 | 6.3 | 5.9 | 1.9 |
| UMP45, loaded | 2.97 | 230 | 260 | 5 | 1.50 | 4.0 | 2.7 | 1.4 |
| M249, bare / with drum | 7.44 / 10.85 | 62 | 922 | 26.1 | 1.75 | 6.4 | 2.8 / 1.9 | 0.9 / 0.6 |
| 12 gauge, 9 × 00 and a 43 gr wad | 3.18 | 527 | 404 | 26 | 1.50 | 14.8 | 34.6 | 4.7 |
| .338, TRG 42 / AXMC | 5.5 / 7.4 | 250 | 890 | 90 | 1.75 | 23.5 | 50 / 37 | 4.3 / 3.2 |
| Glock 17, loaded, 124 gr | 0.915 | 124 | 350 | 6 | 1.50 | 3.0 | 5.0 | 3.3 |
| Glock 17 and suppressor, 147 gr | 1.32 | 147 | 300 | 0-6 | 1.50 | 2.9-3.0 | 3.1-3.5 | 2.2-2.3 |

  Inputs not from a data sheet: the wad weight (the example in (32)), the .338 charge (middle of (44)), the 147 gr
  charge (unknown, so a range from none to the NATO charge).
- **Flight tables:** a point mass under gravity and drag, barrel level, steps of 0.1 ms, standard sea-level air
  (1.225 kg/m³, sound 340.3 m/s), no wind. Drag curves G1, G7 and sphere from an open ballistics library (53).
  Drop is below the line of the bore, before any sight zero. Check: the 147 gr bullet arrives at 100 yd with 889 ft/s
  in the model, 888 ft/s in the maker's table (45).

### 4.8 Official data: the HK416 and the M249

Both have official data. Only the M249 has published trials; everything on the HK416 is a stated figure.

- **HK416, the maker.** Web page, A5 with the 11 in barrel: 850 rpm; 790 m/s and 1,250 J at 5 m with DM11 ball;
  3.2 kg without magazine `[stated]` (34). Brochure: 3.13 kg at 11 in, 3.49 kg at 14.5 in (33). Its sheet for the
  Marine competition: M855 at 774 / 850 / 880 / 915 m/s from 10.4 / 14.5 / 16.5 / 20 in barrels `[snippet]` (63).
- **The maker's M27 sheet** (HK416, 16.5 in barrel, 2011) is the only one found with accuracy on it: "Single fire:
  Less than 4 MOA (averages 2.5 MOA with M855 ammunition)"; automatic fire "Less than 8 MOA with 5-round burst
  (averages 5.5 MOA ...)"; "Test guns with 15,000 rounds have fired 2 MOA". That is 0.7 mrad single and 1.6 mrad in
  bursts `[computed]`; shots per group, distance and rest are not given. 3.70 kg bare, about 5.75 kg with loaded
  magazine, optic and bipod, loaded "less than half" an M249; about 884 m/s; cyclic 700-900 rpm, sustained "36+",
  automatic "90+ RPM (3-5 round burst)"; barrel life 15,000 rounds `[stated]` (60).
- **HK416, the armies.** Germany, G95A1 / G95KA1: barrel 419 / 355 mm; 3.4 / 3.3 kg bare, 4.4 / 4.3 kg with optic,
  laser module and full magazine; 850 rpm; 450 m "effective combat range" (the G36 before it: 500 m, 750 rpm) (61).
  Norway: 12-15 rounds a second; 400 m practical, 500 m effective range with a red-dot sight; 3.4 kg bare, 4.0 kg
  with sight and full magazine; 902 m/s (62). France: 4.0 kg, the short version 3.7 kg; 30,000 rounds "sans
  dégradation de la précision" `[snippet]` (63). All `[stated]`; none gives a group or a requirement in MOA.
- **Marine Corps.** Its news gives words, not numbers: "a more accurate weapon" than the M249; "a free-floating
  barrel design for better accuracy" (64). A Marine journal's table: M27 550 m point and 800 m area target, 36 rpm
  sustained; M249 800 m and 1,000 m, 100 rpm sustained, 200 rapid `[secondary]` (65). No test report was found.
- **M249, gathered from 4.3.** 7.44 kg, 1,038 mm, 200-round drum 3.14 kg; bipod 600 m point and 800 m area, tripod
  800 m and 1,000 m (22); 922 m/s (24)(30); cyclic 650-850 rpm (22)(23), 775-800 (37)(38). Bench at 300 m: 2.0 mrad
  single shots, 2.6 mrad five-round bursts. Bipod bursts: 63 / 38 / 18 % hits at 100 / 200 / 300 m `[measured]` (6).
- **M249, the acceptance specification** (2008). One 10-round burst from a hard mount at 50 m, the worst shot
  dropped: height plus width of the other nine "not exceeding 33cm", so 3.3 mrad each way for a round pattern
  `[computed]`. Cyclic rate "between 700 and 850 rounds per minute"; barrel "minimum service life of 15,000 rounds";
  10,000 rounds in bursts of 5-7 at 85 rpm with at most 4 failures `[stated]` (66). No test from the bipod.
- **For contrast, the M4A1 specification** (2019): 10 single shots at 100 yd inside 5.6 in (1.6 mrad), inside 7 in
  (1.9 mrad) after 6,000 rounds; cyclic 700-970 rpm `[stated]` (67). M855 must hold a standard deviation of 1.8 in
  on each axis at 200 yd, 0.25 mrad `[stated]` (68). By these limits a machine gun's burst may be about twice as
  wide as a carbine's single shots, which is what the trials found (4.3).
- **Why a successor (XM250, 6.8 mm).** A 2017 study "identified capability gaps"; the programme is "to counter and
  defeat emerging protected and unprotected threats"; studies showed "the limitations in range and energy delivery"
  of small-calibre squad weapons. XM250: 5.9 kg with bipod; a load of 400 rounds weighs 12.3 kg, the M249's 600
  rounds 9.4 kg `[stated]` (69). Better accuracy is claimed without figures; the test results are classified (70).
- **Official and measured:** the Army's M249 trials of 1979-85 (6). Nothing for the HK416.
- **Official but only stated:** both acceptance limits, the maker's M27 groups, weights, rates, ranges, barrel lives.
- **Not published:** the Marine tests of M27 against M249, an HK416 group with its method, results for the XM250.

## 5. What the sources do not say

- **A sigma for each position** (standing, kneeling, sitting, prone, rested) from one group of shooters. Two
  studies that probably hold it could not be opened: a HumRRO study of firing positions, and Corriveau 2019 (17),
  read as abstract only (aiming error is the main error of an ordinary infantryman at 100-500 m). Excerpts give
  Ph 0.68 kneeling against 0.99 prone at 300 m for the latter, and kneeling as best for speed and accuracy
  together for the former `[snippet]`.
- **Sway as an angle** by position, tiredness or breathing; **muzzle rise** per shot or burst; **fire on the move**
  as a dispersion. The sources give an order, "significantly worse", and the regression of row 20.
- **Submachine guns:** dispersion, hit probability, burst spread, an effective range for the UMP45.
- **Pistols:** mechanical accuracy, hits against range by position, the suppressor's effect on aim.
- **Shotguns:** spread by choke from a source that opened; an aimed rate of fire for a pump gun.
- **.338:** a service manual (the British page refused), a measured group, the AWM's own data sheet.
- **Magazine-fed automatic rifle against belt-fed gun** in a recent matched trial: the Marine tests of the M27 are
  not public, the Army's of the XM250 are classified (4.8). **HK416:** no group with its method, maker or army.
- **Call of Duty** (6b): no percentage for crouching, lying or mounting, no sway angle, no swap time in the notes.
- **Combat.** Every figure here is peacetime. The most the Army's own analyst will say is the "worst third" of field
  experiments (row 12), and that these are "not combat aiming errors" (1).
- **Small conflicts left open:** the M855 coefficient comes from a secondary source; the NATO 9 mm bullet weight
  differs between two Army documents; M249 burst lengths and sustained rates differ between three manuals.

## 6. How three realistic shooters model it (secondary)

Developer blogs, patch notes and the mod's own documentation; no fan wiki. Not evidence about real weapons.

**Arma 3 with ACE3**

- Stance: "more precise when crouched down than standing, and the most precise when prone"; no numbers (55).
- Resting is automatic near a surface or prone ("reduced sway"); deploying a bipod gives "improved crosshair
  stability within a limited arc of fire", and less recoil since version 1.54; no numbers (55).
- Sway grows with fatigue, breathing, wounds and carried load. Holding breath stops it until the air runs out (55).
- Inertia: "the heavier and larger the weapon is, the more difficult it is to hold a steady aim" (55). Dispersion
  is an angle per weapon, in radians `[snippet]`.
- ACE3 flight: drag from real ballistic coefficients and drag models (G1, G2, G5, G6, G7, G8), air density, wind,
  spin drift, Coriolis, muzzle velocity from barrel length; per-round velocity scatter is a setting (56).
- ACE3 sway settings: "Sway factor", "Rested sway factor", "Deployed sway factor", defaults not published. Bursts
  of more than 3 rounds lose a little accuracy; hot barrels scatter more (56).

**Squad**

- Rifles have "less recoil and sway when firing from supported positions (crouch and prone)". Sway is "driven by
  Stamina, Movement, and Stance"; holding breath helps after "a couple of seconds" (57).
- Bipod: time to the sights "is always 0.3 seconds"; its cut in sway and recoil is not published (57).
- By class: time to the sights 0.2 s (SMG, pistol) to 0.75 s (machine gun); walking speed while aiming 100 % down
  to 40 % (57). "Muzzle climb is controllable, but recoil misalignment is not" (57).
- The only dispersion figure: "Improved MOA on M249 family from 12 to 6" (57).
- Suppression adds sway and stops the player holding breath (57). Drag and wind: not found.

**Escape from Tarkov** (official news pages came up empty; forum copies of the patch notes used)

- Stance factors: not found. Resting on a surface: "recoil and stamina consumption is reduced"; bipod: "recoil,
  stamina consumption, and weapon sway is greatly reduced"; no numbers (58).
- Arm stamina drains while aiming; overweight drains it faster; weapon accuracy is shown in MOA (58). Ergonomics
  sets aiming speed and sway, and weapon weight feeds it `[snippet]`.
- Bullets use velocity, mass, diameter and a ballistic coefficient; movement inertia grows with load to 70 kg (58).
- The 0.14 recoil change favours "semi-auto and short burst shooting" (58).

**Insurgency: Sandstorm** is the one game that published its factors: crouching 20 % less recoil, prone 30 % less;
sway 50 % less crouching, 70 % less prone; a heavier weapon takes longer to bring to the eye (59).

All three: a lower stance and a rest cut sway and recoil; tiredness and load add sway or slow the aim; bullets
drop. Only ACE3 documents wind.

## 6b. Call of Duty as a cross-check (secondary)

Titles: MW19 (Modern Warfare, 2019), WZ20 (Warzone, 2020-21), MWII (2022), MWIII (2023), WZ24 (Warzone, 2024), MW4
(2026), WZ26. (71) and (72) are the publisher's own notes, blog and guides `[stated]`: words to MWII, numbers since.
Ranges span the single weapons the notes name, not a class; walk and spread are one weapon each; "deg/s" is theirs.

| MWIII `[stated]` (71) | Sights up, ms | Sprint to fire, ms | Walk, aiming walk, m/s | Hip spread | Bullet, m/s (WZ24) |
| --- | --- | --- | --- | --- | --- |
| Assault rifle | 220-290 | 180-250 | 4.8, 3.0 | 2.4-6.7 | 690-750 |
| Submachine gun | 175-270 | 90-190 | 4.9, 3.4 | 1.8-5.6 | 500-570 |
| Light machine gun | 310-470 | 200-375 | 4.4, 2.4 | not found | 780-880 |
| Shotgun | 240-350 | 145-210 | not found | 4.9-6.2 | not found |
| Marksman rifle; sniper rifle | 240-370; 470-760 | 170-270; 270-310 | sniper aiming 2.8 | 4.1-10; not found | 620-960 (sniper) |
| Pistol | not found | not found | 5.1-5.9 (WZ24) | not found | 600 (one kit, MWIII) |

- **Raising and swapping.** MW4 beta: sights up in 240 ms for assault rifles, 175-190 SMG, 260-270 machine gun, 210
  shotgun, 540-610 sniper `[stated]` (71): a sniper rifle takes about 2.4 times a rifle's time in both `[computed]`.
  Swap: only a perk's "minimum of 40%" (MWIII); MW4 rifles raise in 800-1,267 ms, drop in 533-800 `[secondary]` (73).
- **Movement** (MWIII): sprint 5.5-5.8 m/s, tactical sprint 6.4-6.8, crouched 1.9-2.1 (71). Aiming leaves an SMG
  69 % of its walking pace, a rifle 62 %, a machine gun 55 % `[computed]`.
- **Sway** is a fixed curve per weapon: it starts after a delay "generally 5ms long", then "gradually increases over
  a 3s period before reaching peak speed"; later "Removed variance from ADS Idle Sway, allowing a predictable sway
  pattern" (MWIII). Attachments move "Aiming Idle Stability" (MWII); a perk gives "15% sway reduction" (71); another
  lets a player "hold their breath indefinitely" (WZ20) (72). Not found: degrees, breath time, stance, weight.
- **Position.** "In a crouch, your Operator gets an accuracy boost and recoil reduction bonus"; prone "offers the
  most recoil mitigation and accuracy buff out of all movement stances"; "jumping greatly decreases accuracy" (MW19)
  (72). Hip spread has standing, crouched and prone values and penalties "incurred while firing/moving" (71). No
  percentage is published; a player's test found no steady order by stance across weapons (MW19) `[secondary]` (73).
- **Mounting** (since MW19) is "a contextual technique in ADS" on upright and level edges. It will "significantly
  reduce recoil and idle sway", limits the aim to 180 degrees and shows the head (WZ20); "recoil is virtually
  non-existent" (MWIII). A bipod "reduces recoil while crouching or prone" (72). Which weapons may mount: not found.
- **Hip fire and tac stance.** Spread runs between a low and a high value. Tac stance has one (rifle 2.9, SMG 3.1,
  shotgun 4.2) and is "more accurate than Hipfire, but less so than ADS" (MWIII) (71)(72). MW4: "Bloom has been
  removed, with hipfire shots traveling where the weapon is pointed" (72). Sprinting, jumping, sliding: not found.
- **Recoil.** "All of our recoil is a learnable pattern" (MW19) (72). MWIII prints gun kick, horizontal and vertical
  recoil: SMG 35 / 16 / 51, machine-gun kit 39 / 23 / 94, pistol 58 / 19 / 35, rifle 15.6 and 42 for the last two.
  Tuned apart: "initial gun kick", "recoil intensity during sustained fire", gun kick against view kick (71).
  Machine-gun recoil "gets worse as you fire more bullets" (WZ20) (72). The way back to the aim point: not found.
- **Bullets** fly and drop in multiplayer too, but "on a multiplayer 6v6 map, there won’t be significant enough bullet
  travel to worry about leading"; in Warzone "you always want to lead your shot" (MWIII) (72). MW4 hits at once to
  "about 35 meters" and simulates beyond (71). Rifles fly at 690-750 m/s against 905 real, SMGs at 500-570 against
  260-350 (4.2, 4.6). Players put the distance where speed starts to matter at about 75 m `[secondary]` (73).
- **Agrees:** handling follows weight: SMG first, then rifle, machine gun, sniper rifle, as the weights in 2 suggest.
- **Agrees:** a lower position and a rest steady the gun, prone and rested best: the order measured in 3.
- **Agrees:** the first shot is tuned apart from a held trigger, and recoil grows in a long burst (4.1, 4.3).
- **Departs:** aimed fire follows sway and recoil patterns a player can learn; the real 1-12 mil of error is random.
- **Departs:** mounted, any gun has almost no recoil; the real M249 on its bipod scatters 2-3 times a rifle's width.

## 7. Sources

Reports on archive.org are copies of Defense Technical Information Center (DTIC) documents.

1. Weaver, "System Error Budgets, Target Distributions and Hitting Performance Estimates for General-Purpose Rifles and Sniper Rifles of 7.62 x 51 mm and Larger Calibers", AMSAA TR-461, 1990. https://archive.org/details/DTIC_ADA228398
2. Hitchman, "Operational Requirements for an Infantry Hand Weapon", ORO-T-160, 1952. https://archive.org/details/DTIC_AD0000346
3. Swoboda, Harper, Morelli, Wiley, "The Effects of Physical Impairment on Shooting Performance", ARL-TR-6102, 2012. https://archive.org/details/DTIC_AD1007987
4. Shorter, Morelli, Ortega, "Shooting Performance as a Function of Shooters' Anthropometrics, Weapon Design Attributes, Firing Position, Range, and Sex", ARL-TR-7135, 2014. https://archive.org/details/DTIC_ADA611755
5. Kramlich, "The Effects of Posture, Body Armor, and Other Equipment on Rifleman Lethality", Naval Postgraduate School thesis, 2005. https://archive.org/details/DTIC_ADA435486
6. Fusha, Thompson, "Training Program Development for the M249 Bipod-Mounted Squad Automatic Weapon (SAW)", ARI Research Report 1400, 1985. https://archive.org/details/DTIC_ADA180438
7. DSTO Australia, "Experiments to Determine the Effects of Different Flash Suppressor Designs on Accuracy of an F89 Light Machine Gun", about 1994. https://archive.org/details/DTIC_ADB190438
8. US Army Combat Developments Command Experimentation Command, "Small Arms Weapon Systems (SAWS)", 1966. https://archive.org/details/DTIC_AD0488336
9. Zubal, "Dispersion Versus Cyclic Rate Test of 4.32mm Cartridge", Human Engineering Laboratory TN 8-74, 1974. https://archive.org/details/DTIC_ADA002556
10. Osborne, Smith, "Analysis of M16A2 Rifle Characteristics and Recommended Improvements", ARI Research Note 86-19, 1986. https://archive.org/details/DTIC_ADA168577
11. Harper, Ellis, Hanlon, Merkey, "The Effects of Recoil on Shooter Performance", ARL-TR-382, 1996. https://archive.org/details/DTIC_ADA309794
12. Tharion, Moore, "Effects of Carbohydrate Intake and Load Bearing Exercise on Rifle Marksmanship Performance", USARIEM, 1993. https://archive.org/details/DTIC_ADA262333
13. Tenan, LaFiandra, Ortega, "The Effect of Soldier Marching, Rucksack Load, and Heart Rate on Marksmanship", ARL-RP-0595, 2017. https://archive.org/details/DTIC_AD1032455
14. Talarico, Morelli, Yang, Chaudhari, Onate, "Estimating marksmanship performance during walking while maintaining weapon aim", Applied Ergonomics 113, 2023 (abstract). https://pubmed.ncbi.nlm.nih.gov/37490790/
15. Kim, Hwang, Park, "Effects of Armor Design and Marksmanship Posture on Performance, Postural Sway and Perceived Workload During a Military Rifle Marksmanship Task", Human Factors 67(4), 2025 (abstract). https://pubmed.ncbi.nlm.nih.gov/39401204/
16. Yamasaki, Koreishi, "Target Aiming Property of Rifle Firing", 1989 (abstract). https://doi.org/10.1007/978-94-009-0981-6_14
17. Corriveau, Rabbath, Goudreau, "Effect of the firing position on aiming error and probability of hit", Defence Technology 15(5), 2019 (abstract). https://doi.org/10.1016/j.dt.2019.08.008
18. Murphy and others (NIOSH), "The reduction of gunshot noise and auditory risk through the use of firearm suppressors and low-velocity ammunition", International Journal of Audiology 57(sup1), 2018, https://pmc.ncbi.nlm.nih.gov/articles/PMC8588962/ ; pistol table from the same team's paper in Proceedings of Meetings on Acoustics 33, 2018, https://stacks.cdc.gov/view/cdc/221679
19. White, "Hitting the Target (or Not): Comparing Characteristics of Fatal, Injurious, and Noninjurious Police Shootings", Police Quarterly 9(3), 2006. https://cvpcs.asu.edu/sites/default/files/content/projects/hitting%20target%20article_0.pdf
20. US Army, FM 3-22.9 "Rifle Marksmanship M16-/M4-Series Weapons", 2008. https://archive.org/details/milmanual-fm-3-22.9-rifle-marksmanship-m16a1-m16a2-3-m16a4-and-m4-carb
21. US Army, TC 3-22.9 "Rifle and Carbine", 2016 with changes to 2019. https://www.armywriter.com/board/references/TC3-22x9.pdf
22. US Army, FM 3-22.68 "Crew-Served Machine Guns, 5.56-mm and 7.62-mm", 2006. https://archive.org/details/fm-3-22.68-crew-served-machine-guns-5.56mm-and-7.62mm-2006
23. US Marine Corps, MCWP 3-15.1 "Machine Guns and Machine Gun Gunnery", 1996. https://archive.org/download/MManuals/UsMarinesMachineGunsAndMachineGunGunnery1996.pdf
24. US Army, TC 3-22.249 "Light Machine Gun M249 Series", 2017. https://archive.org/details/tc-3-22.249-light-machine-gun-m-249-series-2017
25. US Army, FM 23-10 "Sniper Training", 1994. https://archive.org/details/fm-23-10-sniper-training-1994
26. US Army, FM 3-22.10 "Sniper Training and Operations", 2009, read in a commercial reprint. https://archive.org/details/sniper-training-and-operations-manual-tc-3-22.10
27. US Army, FM 3-23.35 "Combat Training with Pistols, M9 and M11", 2003. https://archive.org/details/fm-3-23.35-combat-training-with-pistols-m-9-and-m-11-2003
28. War Department, FM 23-40 "Thompson Submachine Gun, Caliber .45, M1928A1", 1941. https://archive.org/details/FM_23_40_B_F_M_T_S_G_C_45_M1928A1_1931
29. War Department, FM 23-41 "Submachine Gun, Caliber .45, M3", 1943. https://archive.org/details/FM_23_41_S_G_C_45_M3_1941
30. US Army, TM 43-0001-27 "Army Ammunition Data Sheets: Small Caliber Ammunition", 1994. https://archive.org/details/Tm43000127ARMYAMMUNITIONDATASHEETSSMALLCALIBERAMMUNITIONFSC1305
31. US Navy Surface Warfare Officers School, training slide "M-870 12 Gauge Riot shotgun", undated. https://man.fas.org/dod-101/navy/docs/swos/ops/73PT13/tsld015.htm
32. SAAMI, "Gun Recoil - Technical: Free Recoil Energy", revision of 2018. https://saami.org/wp-content/uploads/2025/03/Gun-Recoil-Formulae-2018-07-9.pdf
33. HK USA, "HK416 A5 Rifle" brochure, 2024. https://hk-usa.com/wp-content/uploads/2025/08/HK416-LE-Brochure-7_30_24.pdf
34. Heckler & Koch, HK416 product page, read 2026. https://www.heckler-koch.com/en/Products/Military%20and%20Law%20Enforcement/Assault%20rifles/HK416
35. Heckler & Koch, "UMP Universal Submachine Gun Operators Manual", 2000. https://archive.org/stream/MManuals/HkUmp40_djvu.txt
36. KRISS, Vector Gen 2 SMG data sheet, on a retailer's server. https://s3.amazonaws.com/files.ammunitiondepot.com/kriss-firearms/kriss-data-sheets/kriss-vector-gen2-smg-all-calibers-data-sheet.pdf
37. FN Herstal, FN MINIMI 5.56 technical data, revision of 2026. https://fnherstal.com/app/uploads/Technical-Data_fnminimi_5.56.pdf
38. FN America, FN M249 SAW product page, read 2026. https://www.fnamerica.com/products/machine-guns/fn-m249-saw/
39. Accuracy International, AXMC data sheet, 2023. https://cdn.shopify.com/s/files/1/0358/7913/files/AXMC_UK_ROW_Datasheet.pdf
40. Sako, TRG 22/42 product page, read 2026. https://www.sako.global/rifle/sako-trg-2242
41. Glock, G17 product pages, read 2026. https://eu.glock.com/en/products/pistols/g17 and https://us.glock.com/products/law-enforcement/pistols/g17-gen5
42. HK USA, USP operator's manual, 2026. https://hk-usa.com/wp-content/uploads/2026/05/USP-Operators-Manual-5.12.2026-FINAL.pdf
43. Lapua, .338 Lapua Magnum cartridge pages (250 gr Scenar, 250 gr Lock Base, 300 gr Scenar), read 2026. https://lapua.com/product/338-lapua-mag-tactical-target-cartridge-scenar-162g-250gr-4318017 ; https://lapua.com/product/338-lapua-mag-tactical-cartridge-lock-base-4318033 ; https://www.lapua.com/product/338-lapua-mag-tactical-target-cartridge-scenar-194g-300gr-4318013/
44. Sierra Bullets, reloading data for the 338 Lapua Magnum (Sierra manual, 6th edition). https://sierrabullets.com/content/load-data/rifle/338/338-lapua-magnum.pdf
45. Federal and Speer ammunition pages, read 2026: .45 230 gr https://le.vistaoutdoor.com/ammunition/speer/handgun/details.aspx?id=53653 ; 9 mm 124 gr https://www.federalpremium.com/handgun/american-eagle/american-eagle-handgun/11-AE9AP.html and https://le.vistaoutdoor.com/ammunition/speer/handgun/details.aspx?id=53651 ; 9 mm 147 gr https://le.vistaoutdoor.com/ammunition/speer/handgun/details.aspx?id=53620 ; 00 buck https://le.vistaoutdoor.com/ammunition/federal/buckshot/details.aspx?id=1012 and https://le.vistaoutdoor.com/ammunition/federal/buckshot/default.aspx
46. Pistol suppressors: B&T Impuls-IIA data sheet https://bt-ag.ch/wp-content/uploads/datasheet/DS-988125-Impuls-IIA_9mm-EN.pdf ; Dead Air Wolfman https://deadairsilencers.com/wolfman/ ; SureFire Ryder 9-Ti2 press release, 2020 https://www.shootingwire.com/releases/fd26e904-92fb-42c3-9aa3-5275869a380d
47. Tactical Life staff, 00 buckshot pattern test, Athlon Outdoors, undated `[secondary]`. https://athlonoutdoors.com/article/00-buckshot-ammo-test/
48. Gun Tests, "12-Gauge Buckshot for Home Defense: We Shoot Nineteen", undated `[secondary]`. https://www.gun-tests.com/home-defense/12-gauge-buckshot-for-home-defense-we-shoot-nineteen/
49. Wikipedia `[secondary]`: https://en.wikipedia.org/wiki/5.56%C3%9745mm_NATO (M855 coefficient, citing the Army's Ballistic Research Laboratory through A. G. Williams); https://en.wikipedia.org/wiki/Remington_Model_870 ; https://en.wikipedia.org/wiki/SIG_Sauer_P226
50. Shooting Times, Mossberg 590A1 review, 2021 `[secondary]`. https://www.shootingtimes.com/editorial/mossberg-590a1-mlok-shotgun-review/387829
51. US Army, FM 3-22.68, edition of 2003, chapter 5, as copied by globalsecurity.org. https://www.globalsecurity.org/military/library/policy/army/fm/3-22-68/c05.htm
52. Military.com, "Marines ditch SAW for new auto rifle", 2011 `[secondary]`. https://www.military.com/dodbuzz/2011/06/14/marines-ditch-saw-for-new-auto-rifle
53. py-ballisticcalc 3.1.1, open-source library: the standard drag tables used in 4.7. https://pypi.org/project/py-ballisticcalc/
54. British Army, L115A3 page; refused, seen as a search excerpt only `[snippet]`. https://www.army.mod.uk/learn-and-explore/equipment/small-arms-and-support-weapons/l115a3-long-range-sniper-rifle
55. Bohemia Interactive, Arma 3 developer posts: https://dev.arma3.com/post/oprep-weapon-sway-fatigue ; https://dev.arma3.com/post/oprep-weapon-inertia ; https://dev.arma3.com/post/oprep-core-mechanics-refinement ; https://arma3.com/news/arma-3-marksmen-dlc ; https://dev.arma3.com/post/spotrep-00051
56. ACE3 documentation: https://ace3.acemod.org/wiki/feature/advanced-ballistics ; https://ace3.acemod.org/wiki/framework/advanced-ballistics-framework ; https://ace3.acemod.org/wiki/framework/advanced-fatigue-framework ; https://ace3.acemod.org/wiki/feature/recoil ; https://ace3.acemod.org/wiki/framework/overheating-framework
57. Offworld Industries, Squad: https://www.joinsquad.com/archive/infantry-combat-overhaul-10b70 ; https://www.joinsquad.com/archive/revisiting-the-infantry-combat-overhaul-c0926 ; https://www.joinsquad.com/updates/squad---v8-2-release-notes ; https://www.joinsquad.com/updates/squad-10-6-release-notes
58. Battlestate Games, Escape from Tarkov patch notes on the official forum: https://forum.escapefromtarkov.com/topic/182464-patch-notes-for-01500/ ; https://forum.escapefromtarkov.com/topic/176591-patch-notes-for-01400/ ; https://forum.escapefromtarkov.com/topic/120825-patchnotes-zu-0124/ ; https://forum.escapefromtarkov.com/topic/159311-patchnotes-zu-01212/
59. New World Interactive, Insurgency: Sandstorm update notes, 2018-19, on Steam. https://store.steampowered.com/news/posts?appgroupname=Insurgency%3A+Sandstorm&appids=581320&enddate=1576800000
60. Heckler & Koch USA, "M27 Infantry Automatic Rifle" product sheet, 4 November 2011, archived copy. https://web.archive.org/web/20241204055439/https://hk-usa.com/wp-content/uploads/M27-Product-Sheet-NOV-4-2011.pdf
61. Bundeswehr, "Gewehr G95", equipment page. https://www.bundeswehr.de/de/ausruestung-technik-bundeswehr/ausruestung-bewaffnung/gewehr-g95
62. Forsvaret (Norwegian Armed Forces), "Våpenkjennskap - HK416", technical data, 2021. https://www.forsvaret.no/minside/vapenkunnskap/V%C3%A5penkjennskap-rekrutt
63. Seen as search excerpts only `[snippet]`: French Ministry of the Armed Forces, "Fiche LPM - HK416F", https://archives.defense.gouv.fr/content/download/600536/10123239/S%20-%20Fiche%20LPM%20-%20HK416F.pdf ; Heckler & Koch, submission sheet for the Marine Corps Infantry Automatic Rifle, https://www.scribd.com/document/9635882/IAR-specs
64. US Marine Corps news, archived copies: "M249 Light Machine Gun: Endangered species for Marines in Afghanistan", 14 November 2012, https://web.archive.org/web/20260520014456/https://www.hqmc.marines.mil/News/Article/Article/553299/m249-light-machine-gun-endangered-species-for-marines-in-afghanistan/ ; "Marines to receive more M27s", 27 April 2018, https://web.archive.org/web/20260921150437/https://www.marcorsyscom.marines.mil/News/News-Article-Display/Article/1505738/marines-to-receive-more-m27s/
65. Marine Corps Gazette, "TDG Guidebook - Battalion Weapons", July 2016 `[secondary]`. https://www.mca-marines.org/wp-content/uploads/TDG-Weapons-Guide.pdf
66. US Department of Defense, MIL-DTL-70446C, "Detail Specification: Machine Gun, 5.56mm: M249", 29 September 2008. https://everyspec.com/MIL-SPECS/MIL-SPECS-MIL-DTL/MIL-DTL-70446C_30074/
67. US Department of Defense, MIL-DTL-71186B, "Detail Specification: Carbine, 5.56 Millimeter: M4A1", 30 April 2019. https://everyspec.com/MIL-SPECS/MIL-SPECS-MIL-DTL/MIL-DTL-71186B_56192/
68. Marsh (US Navy), "Accuracy Measurement Methodologies", briefing to the NDIA small arms conference, 2011. https://ndia.dtic.mil/wp-content/uploads/2011/smallarms/Thursday12901Marsh.pdf
69. US Army news: "NGSW signifies an evolution in Soldier lethality", 13 May 2022, https://www.army.mil/article/256697 ; "Army awards Next Generation Squad Weapon contract", 19 April 2022, https://www.army.mil/article/255827 ; "Revolutionizing Soldier firepower: US Army adopts next-gen weapons", 3 October 2023, https://www.army.mil/article/270462
70. US Director, Operational Test and Evaluation, annual report for fiscal year 2024, "Next Generation Squad Weapons", archived copy. https://web.archive.org/web/20251113170625/https://www.dote.osd.mil/Portals/97/pub/reports/FY2024/army/2024ngsw.pdf
71. Activision, Call of Duty patch notes, all under https://www.callofduty.com/patchnotes/ : Modern Warfare III, 2023/12/call-of-duty-modern-warfare-iii-season-1-patch-notes ; 2024/02/call-of-duty-modern-warfare-iii-season-2-patch-notes ; 2024/04/call-of-duty-modern-warfare-iii-season-3-patch-notes ; 2024/05/call-of-duty-modern-warfare-iii-season-4-patch-notes ; 2024/07/call-of-duty-modern-warfare-iii-season-5-patch-notes ; Warzone, 2024/04/call-of-duty-mwiii-warzone-season-3-patch-notes ; 2024/05/call-of-duty-mwiii-warzone-season-4-patch-notes ; Modern Warfare II, 2023/04/Call-of-Duty-Modern-Warfare-II-Warzone-2-Season-03-Patch-Notes ; 2023/05/Call-of-Duty-Modern-Warfare-II-Warzone-2-Season-03-Reloaded-Patch-Notes ; Modern Warfare 4, 2026/08/call-of-duty-modern-warfare-4-beta-patch-notes ; 2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes ; 2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes
72. Activision, blog posts and guides: https://blog.activision.com/call-of-duty/2019-08/Modern-Warfare-Multiplayer-First-Look-New-Gameplay-Mechanics ; https://blog.activision.com/call-of-duty/2019-10/The-Basics-of-Call-of-Duty-Modern-Warfare-Movement ; https://www.callofduty.com/guides/training/call-of-duty-guides-modern-warfare-iii-weapons-training-and-tactics ; https://www.callofduty.com/blog/2026/08/call-of-duty-modern-warfare-4-next-highlights-multiplayer-gameplay-systems ; Warzone strategy guide, archived January 2021: https://web.archive.org/web/20210122204056/https://www.callofduty.com/warzone/strategyguide/pre-game-preparation/Weapons ; https://web.archive.org/web/20210122201947/https://www.callofduty.com/warzone/strategyguide/basic-training/Firing
73. Community sites on Call of Duty `[secondary]`: https://codmunity.gg/weapon-stats/mw4 ; https://mp1st.com/news/modern-warfare-recoil-for-weapons-detailed-for-standing-crouched-and-prone ; https://mein-mmo.de/en/cod-warzone-how-to-make-the-best-use-of-bullet-speed-stats,531637

Could not be opened: apps.dtic.mil (every direct link), armypubs.army.mil, irp.fas.org, army.mod.uk, the archive.org
copies of DTIC AD0722394 (the HumRRO study) and ADA387108, the full text of (14)-(17), rand.org, luckygunner.com,
sigsauer.com, mossberg.com, silencerco.com; the pages of (63); the other barrel lengths on the maker's HK416 page;
sym.gg, truegamedata.com, the patch notes on ravensoftware.com and infinityward.com, primagames.com, neowin.net.
Read as archived copies because the sites refused: (60), (64), (70) and the Warzone guide in (72).
