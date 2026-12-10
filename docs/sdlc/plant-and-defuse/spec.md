# Plant and defuse: spec

status: accepted 2026-12-04: the owner answered the grill's eight points (D-134): a round of four minutes that
a room can set, and the name kept for now · changed with the build of the bots: what is asked of the sites and
of the bots' matches (D-140) · bead irontide-j29

## Words

- **Sabotage** — the mode's name in the game, `sab` in the code. Kept for now: the owner may change it, so the
  name shown is written in one place.
- **Round** — one attempt: everyone starts, nobody comes back, one side wins it. A match is rounds.
- **Attackers, defenders** — the two jobs. BLUE attacks first; the sides swap jobs at half.
- **Charge** — what the attackers carry, one a round. **Site** — one of two places, A and B, where it may be set.
- **Set** — to arm the charge at a site. **Disarm** — to make a set charge safe. **Fuse** — the time a set
  charge takes to go off.
- **Watching** — what a soldier who is down does until the round ends.

## What changes

1. **A match**. The first side to win 6 rounds wins, so at most 11 are played. After round 5 the sides
   swap jobs and bases. There is no match clock; the room list shows the rounds won.
2. **A round**. Everyone stands at their base with full health and ammunition. For 3 s they can
   look and cannot move or fire. Then the round runs for up to 4:00, or for the time the room was opened with,
   1:00 to 6:00: a setting of the room like its fill, and one of a quick match (the owner: "time maybe
   configurable, let's see 4 minutes"). Who goes down stays down and watches.
   Health comes back after 5 s without a hit, as in every mode.
3. **The charge.** One attacker has it at the start, a player before a bot. It lies where its carrier falls,
   moved onto open floor as a dropped flag is, and any attacker who walks over it has it. Defenders cannot touch
   it. Attackers see where it is.
4. **Sites**. Two a level, each a circle of 3 m marked on the ground, shown to both sides on the screen
   and the compass.
5. **Setting.** The carrier, standing on the ground inside a site, holds Interact for 3.5 s; a bar fills.
   Letting go, leaving the circle, firing or going down empties it. Once it is set everyone is told where, and
   the round's clock becomes the fuse: 40 s.
6. **Disarming.** A defender within 1.2 m of the set charge holds Interact for 6 s, with the same bar and the
   same ways to empty it. Only the first to start counts; a second adds nothing.
7. **How a round ends**, by the first of these:
   - the charge goes off: attackers;
   - the charge is disarmed: defenders;
   - the clock runs out with no charge set, a half-filled bar included: defenders;
   - every attacker is down and no charge is set: defenders;
   - every defender is down: attackers, set or not;
   - the last of both go down in the same tick with no charge set: defenders.

   With the charge set, attackers who are all down have not lost: the round goes on to the fuse or the disarm.
8. **The blast** kills within 8 m and hurts out to 14 m, less with distance, nothing behind cover. It is
   the blast of [dangerous goods](../dangerous-goods/spec.md), built once.
9. **Watching**. The view follows a living soldier of one's own side from behind; fire and aim step to
   the next and the one before. The scores, the kill feed and the chat work as always. With one's side all down
   the view stays where the last one fell. Nobody watches through the other side's eyes.
10. **Coming and going.** Who joins during a round watches it and plays the next. If the carrier leaves, the
    charge lies where they stood. Before each round the sides are evened: bots fill up to the room's fill, and a
    bot changes sides before a player does.
11. **Bots** get orders as in capture the flag *(`Flags.order`)*, and set and disarm in the same time
    and under the same rules as a player.
    - *Attackers:* the carrier makes for a site and stops for nobody; the others go ahead of it. Once a round
      they turn to the further site from where defenders were seen. It sets while no enemy within 16 m is in
      its sight and nothing hits it. A charge on the ground is fetched. A set one is held from places that see it.
    - *Defenders:* half at each site, and all to the site of a set charge. The nearest disarms, under the same
      rule, or whatever happens once the fuse leaves no time; the others cover it.
12. **Screen and sound.** The round's clock and, after a set, the fuse; rounds won and soldiers left for each
    side; the sites' markers; "You carry the charge"; the bar; a line at the round's end that says why it ended.
    A set charge ticks from where it lies, faster towards the end; there are cues for set, disarmed, the blast,
    round won and round lost.
13. **Elsewhere.** The scores list kills, deaths, sets and disarms. A level without sites plays team deathmatch
    in a `sab` room, as one without stands does for capture the flag, and the server's `--check` says so. The
    coach's record of such a match is one match, not one a round.

Code: a new `shared/sabotage.js` (the charge, the sites, set, disarm, the rounds) beside `shared/ctf.js`;
`shared/sim.js` (rounds inside a match, no way back during a round, joining as a watcher, bases that swap);
`shared/bots.js` (orders, standing to set and disarm); `shared/levels/*.js` (`sites`); `client/src/game.js`,
`hud.js`, `audio.js` (a sound that loops at a place: none exists), a new follow camera; the menu, `rooms.js`,
`profiles.js`, `server/index.js`; every list of modes.

## Stages

1. Rounds and the rules in the sim, played by scripts. 2. Bots, and the sites on the four levels they need.
3. Screen, sound and watching. 4. The mode in the menu.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added, played by scripted soldiers:
   - *Set.* 3.5 s held inside a site: set. 3.4 s and let go: not set, and the next try starts from nothing. Not
     set: outside the circle, by someone who is not the carrier, standing on a crate, during the 3 s start.
   - *Once.* More Interact messages while it is set, or a second charge, change nothing.
   - *Fuse and disarm.* It goes off 40 s after the set, give or take a tick. A disarm that ends a tick earlier
     wins. 5.9 s and let go: still armed. Two defenders holding: 6 s, not 3.
   - *Endings.* Each line of point 7, the tie included, gives the round to the side named.
   - *One life.* Nobody who went down is back before the next round; then everyone is, at full health.
   - *The round's time.* With nothing asked a round with no charge set ends at 4:00; in a room opened with 2:00
     at 2:00; 0:30 and 9:00 are taken as 1:00 and 6:00.
   - *Half.* After round 5 the jobs and the bases have swapped. The match ends at 6 rounds won and starts anew.
   - *The charge dropped.* It lies on open floor; an attacker picks it up; a defender walks over it and nothing
     happens; a carrier who falls off the level leaves it where they last stood.
   - *Coming and going.* A soldier who joins during a round watches and plays the next. The carrier leaves: the
     charge lies there. All players of a side leave: bots stand in from the next round.
   - *The other modes.* The sections for deathmatch, team deathmatch, capture the flag and the campaign print
     what they print today.
   - *Bots.* Ten seeded matches a level, bots alone: no charge set outside a site, no second charge, no soldier
     who is down setting or disarming, no round without one of the endings, every match won at six. On each
     level attackers win 35% to 65% of the rounds, a charge is set in a quarter of them or more, and 5 or more
     are disarmed; in the forty matches one or more goes off (printed).
   - *Sites* (`node scripts/sites.mjs`). Each match level: two, with 2 m of open floor about the middle and
     four fifths of the circle open, 25 m apart or more, seen from no spawn point of the attackers within
     120 m; at a run the defenders are there 4 to 10 s before the attackers (printed).
2. **`node scripts/net-test.mjs`**: in a `sab` room one client sets and a second is told and sees the fuse; the
   second disarms; `/status` shows the round won; a third who joins during a round is a watcher until the next.
3. **`node scripts/keys-test.mjs`** prints `keys ok`: no action is added, and Interact's second slot sets a
   charge as its first does.
4. **The browser.** `play-test` with `?auto=sab&bots=9` on each level: `errors: 0`. `ui-shot`: the clock, the
   markers, the bar, the line at a round's end, the view while watching; every picture opened.
5. **`node scripts/coach-test.mjs`** passes, and a match of the mode leaves one record.
6. **The owner plays** a match against bots, and one with friends.

## Not in this slice

Money, buying, kits, armour. Extra rounds, ranks, giving up by vote. A level made for the mode. Flying freely
while down. Bots that feint at one site and go to the other.
