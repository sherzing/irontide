# Overview

status: backfilled — needs my review (2026-11-29)

_Living doc: what this product is now. Claude keeps it current at every slice fold-back._

- **What:** IRONTIDE, a first-person shooter that runs in a browser. Four levels and a training range; a quick
  match against bots, a campaign, and multiplayer rooms of up to 64 players on a server of one's own.
  [README.md](../../README.md) lists the levels, the weapons, the modes and the controls.
- **For whom:** its owner and a small group of friends, who play together over a private network. Most play on an
  Apple-silicon Mac (M2 to M5) in Chrome or Brave. One player is left-handed, so every binding has a second key.
  Coding agents build it; [AGENTS.md](../../AGENTS.md) is their guide.
- **Measured against (reference products):** each is a measure of look or feel. Names, layouts, art and sound are
  IRONTIDE's own; nothing is copied.

  | Reference | What it measures here |
  | --- | --- |
  | A current big-budget shooter ("AAA") | A screenshot holds up beside one: materials, lighting, weather, and above all the gun, arms and hands |
  | The browser shooter demo named in the first brief | The opening screen's layout, the HUD, the compass, the ammo indicator, the rain |
  | An older team shooter and two of its classic street maps | Crews: a look for each side. Ropewalk: street fighting between two bases that do not see each other |
  | A current military shooter | The slide: a crouch pressed in a sprint, with the weapon still usable |

## How it is judged

The owner judges by playing, usually hours after a hand-back, and does not read code. A hand-back therefore names
the address to play at, what changed, what was checked and what was not. What a change must pass before that is the
Green table in [AGENTS.md](../../AGENTS.md#green).

## Where things stand

Work done, open and waiting for a decision lives in beads: `bd ready`, `bd list --label human`. Decisions are in
[decided.md](decided.md). Capture the flag is on `main` and live since 2026-11-29; easy and real shooting, with the rifles' real reach in both, since 2026-12-25 (D-241). The training coach (a menu mode for everyone) and the
silenced pistol are played and approved, and wait in one pull request.

## Older documents

None were archived: before this backfill the project had no specification. Its standing documents are
[README.md](../../README.md), [AGENTS.md](../../AGENTS.md), [INSTALL.md](../../INSTALL.md),
[docs/configuration.md](../configuration.md) and [docs/server-setup.md](../server-setup.md).
