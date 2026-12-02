# Assignable controls: intent

status: done 2026-12-02 (D-103: the owner found it good in play, with the mouse) · accepted 2026-12-01 (D-86), after
the two rounds of the grill (D-73 to D-78); frozen · bead irontide-8u2

## Problem

Every control of the game is fixed in its code: W, A, S, D, R, the left and the right mouse button, the wheel. A
player cannot change one. The owner plays left-handed with a mouse that has more buttons than the game uses and
wants to reload, and more, from them: "is it possible to assign mouse buttons to controls? for example, I would
like to assign a mouse button to reload and use all 4 mouse buttons".

Today the game ignores every mouse button but the left and the right one. It also does not keep the others from the
browser, and to a browser a side button means "back": pressed in a match, it can throw the player out of the game.
*(Read from the code, `bindInput` in `client/src/game.js`. Whether it happens in the owner's browser is what the
mouse page of bead irontide-8u2.1 shows.)*

D-22 asks for a second key for every control, within a left-handed player's reach. Only crouch has one, and a
player has no way to choose their own.

One fact bounds what can be reached: a browser tells a page about five mouse buttons at most (left, right, the
wheel's click and two side buttons). Whatever else a mouse has reaches the game only when the mouse's own software
sends it as a keyboard key.

## Outcome

A player can put any action of a match on any key, or on any mouse button the browser reports, in the Controls
panel before a match, and finds it so the next time they open the game in that browser. One button, "Restore
defaults", puts every control back as it was. A side button never makes the browser leave the match, assigned or
not. Where the game names a key (the panel, the weapon bar, a prompt, the training course) it names the player's
own.

It is judged by the owner on the Mac (D-75): Reload is put on a side button in Controls, it reloads in a match,
the browser never goes back, and after reloading the page it is still set. And by a script that does the same with
pretended buttons.

## Guardrails

- Whoever assigns nothing plays exactly as today: the same keys, and the wheel cycles the weapons.
- Every action has room for two inputs (D-22).
- Bindings are the player's own, in that browser. Nothing about them goes to a server.
- Scripted matches (`debugInput`) play as before.

## Out of scope

- Gamepads and touch.
- Rolling the wheel as an input to assign: it keeps cycling the weapons (D-74).
- Two keys pressed together as one input.
- Carrying bindings from one browser or device to another.
- Several players in one browser, each with their own controls: the slice `player-profiles`.
- Setting up the mouse: the game cannot see or change what a mouse's software does.

## What would make us stop

Nothing found. What is known: out of the box, the owner's kind of mouse gives a browser two side signals from its
four side buttons, "back" and "forward" from either side (Logitech's setup guide for the PRO Wireless; the mouse
page says it for the owner's own). Two buttons can be assigned with no software at all, on any system. Four
different actions need the mouse set once, in its maker's software, to send keys from one pair; the mouse keeps
that. The game takes whatever arrives (D-78).
