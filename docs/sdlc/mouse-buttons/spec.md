# Assignable controls: spec

status: accepted 2026-12-01 (D-86), after the two rounds of the grill (D-73 to D-78) and the owner's read, which
gave every action its own row and "Restore defaults" a point of its own · bead irontide-8u2

## Words

- **Action**: one thing a player does in a match that an input triggers. There are 22, one row each in the table.
- **Input**: a keyboard key, told by its place on the keyboard (`KeyboardEvent.code`), or one of the five mouse
  buttons a browser reports: left, right, wheel click, Mouse 4 and Mouse 5 (a browser's "back" and "forward").
- **Slot**: every action has two, each empty or holding one input. An input sits in one slot of one action at most.

## What changes

1. **The actions and their defaults.** Every action is a row of its own in the Controls panel and is assigned on
   its own. The defaults are what the game does today:

   | Action | Slot 1 | Slot 2 |
   | --- | --- | --- |
   | Forward | W | empty |
   | Back | S | empty |
   | Left | A | empty |
   | Right | D | empty |
   | Sprint | left Shift | empty |
   | Jump | Space | empty |
   | Crouch (in a sprint: slide) | left Ctrl | C |
   | Lean left | Q | empty |
   | Lean right | E | empty |
   | Fire | left button | empty |
   | Aim | right button | empty |
   | Reload | R | empty |
   | Weapon 1, VK-7 Carbine | 1 | empty |
   | Weapon 2, Halyard 45 | 2 | empty |
   | Weapon 3, Marlin 12 | 3 | empty |
   | Weapon 4, Kestrel .338 | 4 | empty |
   | Weapon 5, P-9 Silenced | 5 | empty |
   | Next weapon | empty | empty |
   | Previous weapon | empty | empty |
   | Interact | F | empty |
   | Scoreboard | Tab | empty |
   | Chat | Enter | empty |

   Rolling the wheel cycles the weapons as before, always, and is not an input (D-74). Esc (the browser's: pause,
   release the mouse) and P (the frame-rate readout, also in the menu) stay fixed and cannot be given to an action.
   The Cmd and Windows keys are refused: the system owns them.
2. **Assigning.** A click on a slot makes it wait ("press a key or a button"); the next key or mouse button lands
   in it. Esc, a left click anywhere else, closing the panel or leaving the window end the wait and change
   nothing; a left click on the waiting slot itself assigns the left button. A filled slot has a × that empties
   it. Both slots of every action can be changed (D-76).
3. **Restore defaults.** A button "Restore defaults" under the list puts all 22 actions back to the table above,
   both slots, and forgets what was stored. It asks once first ("Restore every control?" · Restore · Keep mine),
   because the player's own assignments are gone after it. It touches nothing but the controls: mouse
   sensitivity and the other settings stay (D-76).
4. **One input, one action.** An input assigned while another slot holds it leaves that slot, and a line says
   what was lost: "Mouse 4 was on Aim. Aim keeps the right button." or "… Aim has no key now." An action that
   has lost every input is marked in the list, and the menu's Controls button is marked while there is one.
   Next and Previous weapon have none by default and are not marked: the wheel does their work (D-90).
5. **In a match.** An action is on while any of its inputs is held. Aim follows the setting "click on, click off"
   or "hold" with whatever input it has (the setting's label no longer says "right mouse"). In a match and in the
   Controls panel the side buttons and the wheel click never reach the browser, assigned or not: no going back,
   no scroll mode. Where the browser allows it, a bound key loses its browser meaning during a match. While a
   chat line is typed, keys type. Opening the pause ends every held action.
6. **Before a match only.** Controls are assigned in the menu. The pause screen does not open the panel (D-77).
7. **Stored** with the other settings of this browser (`keys` in the `irontide` entry of localStorage), and only
   the actions the player changed, so a default changed later reaches everybody else. What cannot be read (not a
   list of two, an unknown input, an unknown action) gives that action its defaults. An input found on two
   actions stays with the first in the table's order. When the browser refuses to store, the bindings hold until
   the page is closed.
8. **The game names the player's keys.** The menu's key legend, the weapon bar's numbers, the interact prompt,
   the training officer's lines and the coach's advice name the first filled slot of their action; the texts
   carry a mark such as `{reload}` that the client fills. An action without an input reads "no key".
9. **What a browser cannot tell apart.** A button that sends the browser nothing, or the same as another button,
   cannot get an action of its own. Logitech's PRO Wireless, out of the box, sends "back" and "forward" from the
   side pair on the left and again from the pair on the right: two signals from four buttons (its setup guide).
   The panel says in one line that such a button has to be set, in the mouse's own software, to send a key, and
   that any key will do. The game does nothing more (D-78).
10. **Scripts.** `game.debugInput.keys` keeps its meaning: the codes of the default keys, whatever is stored.

Nothing goes to a server and `server/` does not change. Code: a new `client/src/binds.js` (the table, the stored
form, lookup both ways, the inputs' names); `bindInput` and every test of a key in `client/src/game.js`; the panel
and the legend in `client/index.html`, `client/src/main.js` and `ui.css`; `client/src/hud.js`; the marks in
`shared/levels/range.js` and `client/src/coachrules.js`.

## Acceptance

1. **By hand, the owner, on the Mac** (D-75). In Controls, Reload gets a side button; in a match it reloads; the
   browser never goes back; after reloading the page it is still set. Every button that the mouse page showed
   as one of its own can be assigned. "Restore defaults" brings R back and frees the side button.
2. **`node scripts/keys-test.mjs [port]` prints `keys ok`.** It starts a server and a headless browser that has a
   page to go back to, and presses real keys and buttons, side buttons too, through the browser's debugging
   interface:
   - *Defaults.* With nothing stored the panel shows 22 rows with the table's inputs and every one triggers its
     action; the side buttons and the wheel click trigger nothing and the address stays.
   - *Assign.* Reload's second slot, then Mouse 4: the slot reads "Mouse 4". In a match the button starts a
     reload, R still does, and address and history are what they were.
   - *Each on its own.* Lean left moved to Z: Z leans left, Q does nothing, E still leans right.
   - *The guard is real.* The same press on a page without the guard goes back. If this browser never goes back
     on a pretended button, the script says so and checks that the game stopped each event's default.
   - *Kept.* After reloading the page the slot reads "Mouse 4" and works.
   - *Twice.* The same input assigned to the same slot again: the stored text is the same and no line is shown.
   - *Taken.* Mouse 4 given to Aim: Reload's slot is empty, the line names Reload, the button aims and no longer
     reloads.
   - *Empty.* Both of Jump's slots emptied: Jump is marked, the match runs, nothing jumps.
   - *Restore.* With Reload on Mouse 4, Weapon 5 on G and Jump emptied: "Keep mine" changes nothing. "Restore"
     gives all 22 rows the table's inputs, removes every mark and leaves no `keys` stored; Space jumps, G and
     Mouse 4 do nothing. Restoring again changes nothing, and the defaults are there after reloading the page.
     The mouse sensitivity set before is the same after.
   - *Half-way.* A waiting slot ended by Esc, by a click elsewhere, by closing the panel and by leaving the
     window: nothing stored has changed. Mouse 4 held while the pause opens: its action stops and is off after
     Resume.
   - *Refused.* Esc and P cannot be assigned; for P a line says why.
   - *Broken store.* `keys` as a number, as `{reload:'x'}`, with one input on two actions, with an unknown
     action: the page loads with 0 errors, no input is on two actions, what could not be read has its defaults.
   - *No store.* With storing made to fail, assigning works until the page is closed, with 0 errors.
   - *Names.* With Mouse 4 in Reload's first slot the training officer's line and the menu's legend name Mouse 4
     where they named R; with G on Weapon 5 the weapon bar shows G.
   - *Chat.* In a multiplayer room a typed line that holds the letter of a bound key triggers nothing.
3. **Nothing else moved.** `sim-test` exits 0 (the course's texts); `play-test` prints `errors: 0` on Drydock,
   the training range and multiplayer, which play through `debugInput`; `shot-test` prints `shots ok`.
4. **The panel, by eye**, mine first and then the owner's: pictures of the list at rest, waiting, after a taken
   input, with an action marked and with the restore question open, in a wide and in a narrow window. Nothing
   overlaps, the waiting slot is plain to see, no row needs sideways scrolling.

## Not in this slice

Gamepads and touch; rolling the wheel as an input; two keys together as one input; bindings that follow the player
to another browser; several players in one browser, each with their own controls (the slice `player-profiles`);
anything in the mouse's own software.
