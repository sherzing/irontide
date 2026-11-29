# Decided

status: backfilled — needs my review (2026-11-29). D-1 to D-26 were recovered from the chat history and from git;
dates are UTC.

_Every decision, newest first. Format: `D-<n> <date> [me|data:src|assumed|inferred] <decision> — <why> (bead <id>)`_

- D-31 2026-11-29 [me] The benchmark of Intel's Wildcat Lake and Panther Lake graphics measures the game on the graphics chips within reach, the second test machine's Intel graphics among them, and scales with published benchmark scores — neither chip is at hand (bead irontide-vik)
- D-30 2026-11-29 [me] A coach session is a bot match whose difficulty follows the player; drills come as a later slice — the recommended option, chosen (bead irontide-sfa)
- D-29 2026-11-29 [me] The coach is active in solo sessions; in a match with other people it only records and shows its report after the match — nothing that helps inside a match (bead irontide-sfa)
- D-28 2026-11-29 [assumed] The beads database stays on the development machine and out of git — the GitHub repo is public; the owner has not been asked yet (bead irontide-br5.4)
- D-27 2026-11-29 [me] Push policy `on-request`: a branch per piece of work, local commits when useful; push, pull request, merge and deploy only on the owner's word — as it had been practised (bead irontide-br5)
- D-26 2026-11-27 [inferred] "Deploy" means: pull requests merged with merge commits, `main` built, the live server restarted when no room is open — Claude's reading of "merge it all on master and deploy it"; the word was not defined (bead irontide-s2z)
- D-25 2026-11-26 [data: commit f9a108d] The server admits a shot by what a weapon can fire over time, not by when the shot arrives, and logs a client that looks odd — a hiccup on the link made it drop shots that had hit on the shooter's screen (bead irontide-dkw.3)
- D-24 2026-11-26 [me] Changes are also tested from a second machine — "it has a better graphics card and it involves real network traffic" (bead irontide-br5)
- D-23 2026-11-26 [me] Bots become more natural in three steps, the first one first — "create tasks and start with the first proposed step" (bead irontide-9m7)
- D-22 2026-11-26 [me] Every binding keeps a second key within a left-handed player's reach; crouch and slide are on C or Ctrl — the owner is left-handed (bead irontide-csi.3)
- D-21 2026-11-26 [me] Order of work: sound fixes and counters, then the slide, then bots, then capture the flag — "your order in the suggested order of fixes is good" (bead irontide-dkw)
- D-20 2026-11-26 [me] The live port serves everything that is finished — "run it all on the main port" (bead irontide-zve.2)
- D-19 2026-11-25 [me] Risky work goes on a branch and is shown on a second port — "in a branch that it doesn't break the current game" (bead irontide-br5.2)
- D-18 2026-11-24 [me] Lean with Q and E; bots do not lean, and there is no lean while running — "it's ok" (bead irontide-csi.2)
- D-17 2026-11-24 [me] Finished work is merged into `main` — "merge the PR so that all is on main" (bead irontide-br5.1)
- D-16 2026-11-23 [me] The menu lists the open rooms — "yes, build the room list" (bead irontide-dkw.2)
- D-15 2026-11-21 [me] A street level in the spirit of two classic maps, "Not exact copies, but close to it": built as Ropewalk, an original layout (bead irontide-jhg.4)
- D-14 2026-11-21 [me] Crews: a look for each side, looks only — asked for after an older team shooter (bead irontide-ugr.4)
- D-13 2026-11-21 [data: commit 2c9ec3f] A player's shot is tested in the shooter's client, against capsules on the bones of the soldier as drawn; the server refuses only what cannot be — aimed shots missed too often against the three upright volumes used before (bead irontide-ugr.2)
- D-12 2026-11-21 [me] A target-practice level introduces the game, and what the weapons do is a model that can be run — "is it my aim or … the ballistics" (beads irontide-ugr.2, irontide-ugr.3)
- D-11 2026-11-21 [me] Commit and push with clear messages — "allows to walk back, and prevents any potential loss" (bead irontide-br5.1)
- D-10 2026-11-20 [me] The game ships as a package that installs without a build, with instructions an agent can follow (bead irontide-s2z.2)
- D-9 2026-11-17 [inferred] Names of shipping lines, vessels and weapons are invented, and nothing is copied from another game — Claude's rule from the start, written into AGENTS.md (bead irontide-aob)
- D-8 2026-11-17 [me] Five weapons, all carried for now; "later it can be limited to 3 and it must be selected at the beginning" (beads irontide-ugr.1, irontide-ugr.6)
- D-7 2026-11-17 [me] Settings get invert mouse, aim by click-to-toggle and a callsign (bead irontide-csi.1)
- D-6 2026-11-17 [me] Two more levels: a shipbreaking beach and a coastal airfield — themes picked from Claude's suggestions (bead irontide-jhg.1)
- D-5 2026-11-17 [me] Textures, models and skies are downloaded by a script and are not in git — "if they can be downloaded it seems to be fine" (bead irontide-s2z.1)
- D-4 2026-11-17 [inferred] Work reaches `main` through a branch and a pull request, not by a direct push — Claude branched before the first commit (bead irontide-br5.1)
- D-3 2026-11-17 [me] The game's cap is 64 players, and each level recommends a size — "set the max limit to 64"; "the limit is for the game" (bead irontide-dkw.1)
- D-2 2026-11-13 [me] The opening screen's layout, the HUD, the compass, the ammo indicator and the rain follow the demo named in the brief — findings from the first play (bead irontide-aob.2)
- D-1 2026-11-12 [me] Small in scope, photoreal in look; bots in a quick game, a single-player campaign, multiplayer; more levels later — the brief (bead irontide-aob)
