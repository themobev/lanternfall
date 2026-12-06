# Art to redraw (placeholders added by the replayability pass)

All of these live in `content_art.js` and were drawn with `spr(rows,pal)` at the current density
(1 sprite pixel = 1 world unit before the `sc` scale). Sizes below are world units as drawn.
`content.js` never touches the canvas directly except in `LFC.minimap`; every world-space visual
goes through the `c*` helpers at the bottom of `content_art.js`, so a renderer change only has to
re-implement those.

## Sprites (`CSP.*`)

| Key | Size (w x h) | Drawn scale | Intended look |
|---|---|---|---|
| `beacon[0]` | 9 x 12 | 1 | Dead Beacon: a stone pillar with a cold iron fire bowl on top. |
| `beacon[1]` | 9 x 15 | 1 | The same pillar with a flame catching in the bowl (shown while it is being held). |
| `shrine[0]` | 9 x 12 | 1 | Hush Shrine asleep: a dark purple obelisk with a closed eye. Also drawn at 45% alpha while it rests after a failed attempt. |
| `shrine[1]` | 9 x 12 | 1 | Hush Shrine awake: brighter purple, the eye open and red. |
| `lair` | 9 x 13 | 1 | Marked Champion's lair: a ragged red banner on a pole with a pale skull brand. Shown until the champion wakes. |
| `vault` | 12 x 10 | 1 | Drowned Vault: a squat stone strongbox with a gold lock plate. The price is drawn above it with the digit font. |
| `stone` | 7 x 8 | 1 | Keeper's Stone: a small standing stone with a glowing teal rune. Bobs slightly. |
| `light[0]` | 11 x 19 | 2 (22 x 38) | The lighthouse, dark: striped tower, dead lamp room, shut door. |
| `light[1]` | 11 x 19 | 2 (22 x 38) | The lighthouse, lit: same tower with a blazing lamp and a glowing doorway (after the final boss). |
| `seal` | 7 x 7 | - | Keeper's seal token. Not drawn yet; reserved for a HUD icon next to "Seals n / 4". |
| `widow[0..1]` | 14 x 12 | 3 (42 x 36) | The Reed Widow: a many-legged weaver made of reeds, red eyes. Two walk frames. |
| `tallow[0]` | 14 x 15 | 3 (42 x 45) | The Tallow King: a slumped giant of melted wax with a candle flame for a crown. |
| `heron[0]` | 12 x 16 | 3 (36 x 48) | The Stilt Heron: a tall grey-blue wading bird on stilt legs, long yellow beak, red eye. |
| `bell[0]` | 14 x 14 | 3 (42 x 42) | The Bell Diver: a figure in a brass diving bell with a dark round window and teal eyes. |
| `keeper[0..1]` | 10 x 12 | 3 (30 x 36) | The First Bearer: the player's silhouette gone dark, no face but two pale eyes, carrying a dead lantern with a faint teal glint. Two walk frames. |
| `champ[0]` | 10 x 10 | 2 (elite scale) | Marked Champion: a horned red brute with the brand on its face. Uses the normal elite health bar. |
| `mound` | 8 x 4 | 1 | Churned mud. Drawn where a burrowed or teleporting boss is under the ground. |

Boss sprites are registered as enemy types in `ET` by `content.js` (`ET.widow`, `ET.tallow`, `ET.heron`,
`ET.bell`, `ET.keeper`, `ET.champ`), each with all four `tiers` pointing at the same frames, so the
existing enemy drawing, flash, shadow and overhead health bar handle them. While a boss is burrowed or
teleporting its `sc` is set to 0.01 and its `air` to 0.01 (invisible, no contact damage); the Heron's
dive uses `air` up to 40 like the frog's leap.

## Relic icons (`CRI.*`, 16 of them)

All 7 x 7, made by `relI(pattern, colour)`: a gold-rimmed round token with a 3 x 3 mark. They are shown
at 32 px on relic cards, 21 px in the HUD tracker and 32 px in the Journal (blacked out when not yet found).
Each wants its own small picture:

| Key | Relic | Suggested picture |
|---|---|---|
| `twin` | Twin Wick | two flames on one candle |
| `bell` | Drowned Bell | a small green-bronze bell |
| `lens` | Splinter Lens | a cracked glass disc |
| `cold` | Cold Lamp | a lamp with a blue flame |
| `iron` | Bog Iron Heart | a rusty iron heart |
| `miser` | Miser's Scale | a tiny balance scale with a coin |
| `still` | Still Water | a flat pool with one ripple |
| `spurs` | Wader's Spurs | a boot spur |
| `glass` | Glass Lantern | a lantern made of thin glass |
| `flame` | Second Flame | a small pink flame inside a larger one |
| `thorn` | Thornback Shell | a spiked turtle shell |
| `thread` | Widow's Thread | a spool of purple thread |
| `close` | Close Flame | a flame cupped in a hand |
| `lone` | Lone Wick | a single white wick |
| `trail` | Ember Trail | a line of footprints on fire |
| `ledger` | Keeper's Ledger | a small bound book |

## World-space effects (drawn by `LFC.draw` through the helpers)

| Effect | Helper used | Size | Intended look |
|---|---|---|---|
| Beacon ring | `cRing` dashed | radius 44 | The area to stand in. Dim when idle, bright while held. A 24-wide progress bar (`cBar`) sits under the beacon. |
| Shrine aura | `cRing` | radius 15-19, pulsing | Purple pulse while the curse is running. |
| Champion mark | `cRing` dashed | champion radius + 5 | Orange brand circling the champion. |
| Vault channel bar | `cBar` | 20 wide | Fills over 1.2 s while the player stands at the door. |
| Lighthouse door ring | `cRing` dashed | radius 24 | Pale ring when the door is open. |
| Line strike | `cBeam` | 270-600 long, 5-8 half-width | Thin red dotted aim line that fills in, then a pale flash when it lands. (Widow lash, Heron skewer, Bell Diver cross.) |
| Circle strike | `cDisc` + `cRing` | radius 17-36 | Red dashed circle that fills from the centre, then flashes. (Wax rain, dives, burrow, teleport, champion slam.) |
| Toll wave | `cArc` | grows to radius 240 at 50 units/s | Pale blue ring with one open arc; the gap is the safe way through. |
| Flame wheel | `cBeam` | 3-4 arms, 230 long | Thin red arms for 1.2 s, then solid fire arms turning slowly for 3.6 s. |
| Eclipse | `cDisc` + `cRing` + `cNum` | safe circle radius 40 | A lit circle with a closing red ring and a countdown; everything outside is hit when it closes. |
| Undertow | `cRing` dashed | contracting from radius 170 | Blue rings being pulled into the Bell Diver. |
| Ember Trail | `cSpr(SP.flame)` | 3 x 4 each | Small flames left along the dash path for 3 s. |
| Still Water cue | `cRing` dashed | radius 9 at the feet | Teal ripple under the player while the bonus is active. |
| Edge markers | `cMark` | 3 x 3 | Small coloured squares at the screen edge pointing at the active objective and the open lighthouse. |

Boss bullets and lobbed pools reuse the existing `G.eb` and `G.hz` drawing.

## Notes for the renderer rewrite

- `LFC.draw(cx,cy)` is called once inside the world transform, after particles and before the lantern
  light overlay. Objectives are therefore drawn on top of actors; a second, earlier call for the ground
  layer (after landmarks) would look better if the new renderer can offer one.
- `cViewW()` / `cViewH()` must return half the visible width and height in world units.
- `LFC.minimap(mx,my)` draws 2 x 2 dots with the minimap's own coordinate functions: beacon amber,
  shrine purple, lair orange, vault pale blue, stones grey single pixels, lighthouse a 2 x 4 mark that
  blinks white once its door is open.
- DOM pieces (tracker `#cobj`, boss banner `#cbanner`, story page `#cpage`, screens `#relic`, `#ending`,
  `#journal`, the Journal button, the `#cover` line on the game-over screen) are created by
  `content.js`; their styles are the block at the end of `style.css`.
