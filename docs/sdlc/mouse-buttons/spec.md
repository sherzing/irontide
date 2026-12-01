# Assignable controls: spec

status: draft 2026-12-01, both rounds of the grill worked in (D-73 to D-78); waits for the owner's acceptance · bead
irontide-8u2

## Words

- **Action**: one thing a player does in a match that an input triggers. There are 22 (the table).
- **Input**: a keyboard key, told by its place on the keyboard (`KeyboardEvent.code`), or one of the five mouse
  buttons a browser reports: left, right, wheel click, Mouse 4 and Mouse 5 (a browser's "back" and "forward").
- **Slot**: every action has two, each empty or holding one input. An input sits in one slot of one action at most.

## What changes

1. **The actions and their defaults**, which are what the game does today:

   | Action | Slot 1 | Slot 2 |
   | --- | --- | --- |
   | Forward, Back, Left, Right | W, S, A, D | empty |
   | Sprint · Jump | left Shift · Space | empty |
   | Crouch and slide | left Ctrl | C |
   | Lean left, Lean right | Q, E | empty |
   | Fire, Aim | left button, right button | empty |
   | Reload · Interact | R · F | empty |
   | Carbine, SMG, Shotgun, Sniper rifle, Sidearm | 1 to 5 | empty |
   | Next weapon, Previous weapon | empty | empty |
   | Scoreboard · Chat | Tab · Enter | empty |

   Rolling the wheel cycles the weapons as before, always, and is not an input (D-74). Esc (the browser's: pause,
   release the mouse) and P (the frame-rate readout, also in the menu) stay fixed and cannot be given to an action.
   The Cmd and Windows keys are refused: the system owns them.
2. **Assigning.** In the Controls panel the list of keys becomes the list of actions, each with its two slots.
   A click on a slot makes it wait ("press a key or a button"); the next key or mouse button lands in it. Esc, a
   left click anywhere else, closing the panel or leaving the window end the wait and change nothing; a left click
   on the waiting slot itself assigns the left button. A filled slot has a × that empties it. "Reset to defaults"
   brings back the whole table, for when the settings are in a mess. Both slots can be changed (D-76).
3. **One input, one action.** An input assigned while another slot holds it leaves that slot, and a line says
   what was lost: "Mouse 4 was Aim's. Aim keeps the right button." or "… Aim has no key now." An action with two
   empty slots is marked in the list, and the menu's Controls button is marked while there is one.
4. **In a match.** An action is on while any of its inputs is held. Aim follows the setting "click on, click off"
   or "hold" with whatever input it has. In a match and in the Controls panel the side buttons and the wheel click
   never reach the browser, assigned or not: no going back, no scroll mode. Where the browser allows it, a bound
   key loses its browser meaning during a match. While a chat line is typed, keys type. Opening the pause ends
   every held action.
5. **Before a match only.** Controls are assigned in the menu. The pause screen does not open the panel (D-77).
6. **Stored** with the other settings of this browser (`keys` in the `irontide` entry of localStorage), and only
   the actions the player changed, so a default changed later reaches everybody else. What cannot be read (not a
   list of two, an unknown input, an unknown action) gives that action its defaults. An input found on two
   actions stays with the first in the table's order. When the browser refuses to store, the bindings hold until
   the page is closed.
7. **The game names the player's keys.** The weapon bar's numbers, the interact prompt, the training officer's
   lines and the coach's advice name the first filled slot of their action; the texts carry a mark such as
   `{reload}` that the client fills. An action without an input reads "no key".
8. **What a browser cannot tell apart.** A button that sends the browser nothing, or the same as another button,
   cannot get an action of its own. Logitech's PRO Wireless, out of the box, sends "back" and "forward" from the
   side pair on the left and again from the pair on the right: two signals from four buttons (its setup guide).
   The panel says in one line that such a button has to be set, in the mouse's own software, to send a key, and
   that any key will do. The game does nothing more (D-78).
9. **Scripts.** `game.debugInput.keys` keeps its meaning: the codes of the default keys, whatever is stored.

Nothing goes to a server and `server/` does not change. Code: a new `client/src/binds.js` (the table, the stored
form, lookup both ways, the inputs' names); `bindInput` and every test of a key in `client/src/game.js`; the panel
in `client/index.html`, `client/src/main.js` and `ui.css`; `client/src/hud.js`; the marks in
`shared/levels/range.js` and `client/src/coachrules.js`.

## Acceptance

1. **By hand, the owner, on the Mac** (D-75). In Controls, Reload gets a side button; in a match it reloads; the
   browser never goes back; after reloading the page it is still set. Every button that the mouse page showed
   as one of its own can be assigned.
2. **`node scripts/keys-test.mjs [port]` prints `keys ok`.** It starts a server and a headless browser that has a
   page to go back to, and presses real keys and buttons, side buttons too, through the browser's debugging
   interface:
   - *Defaults.* With nothing stored every default input triggers its action; the side buttons and the wheel
     click trigger nothing and the address stays.
   - *Assign.* Reload's second slot, then Mouse 4: the slot reads "Mouse 4". In a match the button starts a
     reload, R still does, and address and history are what they were.
   - *The guard is real.* The same press on a page without the guard goes back. If this browser never goes back
     on a pretended button, the script says so and checks that the game stopped each event's default.
   - *Kept.* After reloading the page the slot reads "Mouse 4" and works.
   - *Twice.* The same input assigned to the same slot again: the stored text is the same and no line is shown.
   - *Taken.* Mouse 4 given to Aim: Reload's slot is empty, the line names Reload, the button aims and no longer
     reloads.
   - *Empty.* Both of Jump's slots emptied: Jump is marked, the match runs, nothing jumps. Reset brings Space
     back, and Reset twice is Reset once.
   - *Half-way.* A waiting slot ended by Esc, by a click elsewhere, by closing the panel and by leaving the
     window: nothing stored has changed. Mouse 4 held while the pause opens: its action stops and is off after
     Resume.
   - *Refused.* Esc and P cannot be assigned; for P a line says why.
   - *Broken store.* `keys` as a number, as `{reload:'x'}`, with one input on two actions, with an unknown
     action: the page loads with 0 errors, no input is on two actions, what could not be read has its defaults.
   - *No store.* With storing made to fail, assigning works until the page is closed, with 0 errors.
   - *Names.* With Mouse 4 in Reload's first slot the training officer's line names Mouse 4 where it named R;
     with G on Sidearm the weapon bar shows G.
   - *Chat.* In a multiplayer room a typed line that holds the letter of a bound key triggers nothing.
3. **Nothing else moved.** `sim-test` exits 0 (the course's texts); `play-test` prints `errors: 0` on Drydock,
   the training range and multiplayer, which play through `debugInput`; `shot-test` prints `shots ok`.
4. **The panel, by eye**, mine first and then the owner's: pictures of the list at rest, waiting, after a taken
   input and with an action marked, in a wide and in a narrow window. Nothing overlaps, the waiting slot is plain
   to see, no row needs sideways scrolling.

## Not in this slice

Gamepads and touch; rolling the wheel as an input; two keys together as one input; bindings that follow the player
to another browser; anything in the mouse's own software.
