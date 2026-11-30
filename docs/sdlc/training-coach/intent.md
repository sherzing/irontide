# Training coach: intent

status: accepted 2026-11-29 (answers D-29, D-30 in docs/product/decided.md) · epic irontide-sfa

## Problem

One player loses most fights against the people they play with, and the game gives them nothing to work with. A
match shows kills and deaths. It does not show why a fight was lost: whether they fired late, missed, stood still or
never saw who shot them. Playing more bot matches at a fixed skill does not help either: Recruit is too easy to
learn from, Veteran ends every fight before anything can be tried.

## Outcome

The player has a private way to train:

- A session against bots whose skill follows the player's, so that about half the fights are won.
- After each death, one sentence that names what decided it.
- After the session, a report: the numbers behind aim, movement, reaction and awareness, the three things to work
  on first, and how the numbers moved against earlier sessions.
- Matches against other people are recorded the same way and reported after the match.

## Guardrails

- Nothing that helps inside a match. The coach only measures what the player's own screen and inputs already hold,
  and in a match with other people it says nothing until the match is over.
- Hidden: without the address parameter the game looks and behaves exactly as before.
- The record stays in the player's browser.

## Out of scope for this slice

Drills that train one skill in isolation (reaction, flick, tracking); they are the next slice. Advice on tactics
that needs knowledge of the level (routes, positions). Any judgement by a language model: the rules are fixed and
written down.

## What would make us stop

If, after three sessions, the report names things the player does not recognise in their own play, the measures are
wrong and the thresholds or the measures themselves are reworked before anything is added.
