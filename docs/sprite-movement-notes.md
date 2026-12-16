# Editing the playable court

The home screen has three parts. The header and controls stay at screen size. The remaining space belongs to the floor. In portrait, only the painted wood and hoops rotate. Labels, characters, tap positions and arrow directions stay upright.

## Where to make a change

| Change | File under `components/court/` | What to edit |
| --- | --- | --- |
| Move a landmark or the starting point | `courtMap.ts` | Edit `STATIONS` or `START`. Each coordinate is a fraction of the visible floor, from 0 to 1. |
| Adjust the floor or controls | `Court.module.css` | Start with `.arena`, `.viewport` and `.floor`. The last media rules position the direction pad. |
| Change the court artwork | `Hardwood.tsx` | Set `WALL_HEIGHT` in `courtMap.ts` to resize the wall and move the walking boundary together. Only the wood rotates. See the drawing scripts below. |
| Resize Lucas and Zoë | `Court.module.css` | Change `--size` in `.actors`. Zoë uses 53% of that size. The game measures the result. |
| Adjust walking speed, follow delay or idle timing | `useCourtGame.ts` | Look for `speed`, `catching` and `idleSequence`. Idle durations use milliseconds. |
| Change where a stop lights up | `movement.ts` | Adjust `nearestStation`. It measures from the player’s torso in CSS pixels. |
| Add a move to the picker | `CourtPanel.tsx` | Edit `moves`. A move uses the same sprite here and on the floor. |
| Change the tunnel run | `TunnelHero.module.css` | Adjust `--run`, the camera push and the two player tracks. The glow ending hands control to the court. |

For example, to move Project Binder closer to the center, change its `x` from `0.834` to `0.76` in `courtMap.ts`. Its icon, button, guided walk and nearby action all use that one location.

## How movement works

`HomeBody.tsx` routes keyboard input only while the play area has focus. Tab reaches each landmark and Escape stops play. Clicking a landmark opens it immediately. A tap on empty floor sets a destination on release. Dragging or cancelling the pointer discards it.

`useCourtGame` stores positions at the characters’ feet. A resize observer reads the floor and sprite size after layout. The movement loop advances by elapsed seconds, caps the time step at 50 ms, and stops requesting frames after Zoë catches up. Each sprite animates independently. The OS motion preference disables the camera and idle loops and makes floor taps immediate.

The intro runs once per browser. Select **Menu → Replay tunnel intro** to test a fresh entrance. **Tour** walks the stops in map order. Press a direction or tap the floor to take over.

## Artwork

- Edit `scripts/draw-lucas.mjs` and run `node scripts/draw-lucas.mjs` to regenerate `public/sprites/lucas-court.png`. Each pose has four directions and eight frames. Keep the row order aligned with `LucasSprite.tsx` and the sheet dimensions in `LucasSprite.module.css`. The jersey uses finer pixels so UNDSPTD stays readable facing either way.
- Edit Zoë’s pixel shapes in `ZoeSprite.tsx` and her timing in `ZoeSprite.module.css`. `RoomCompanion.tsx` handles the seated pose and pet interaction. The locker room keeps its own detail panel.
- `node scripts/arena/gym.mjs` draws the court, wide wall and compact wall into `public/sprites/arena/`. `node scripts/arena/landmarks.mjs` draws the props. Each cell is 80 × 56 pixels, four across and two down. The station's `icon` is its index starting from zero in the top left. Training Facility keeps its feature flag.
- Run `node scripts/arena/office.mjs` after editing the window, jersey, paneling or furniture. The furniture image is 384 × 100 source pixels. In `components/contact/OfficeZoe.tsx`, use those same coordinates for Zoë's paws in `spots`. The `route` array sets her pose, destination, direction and duration in milliseconds. The page fits the wall around the links and scales the furniture separately in `Office.module.css`.
- All three drawing scripts use the same pixel primitives in `scripts/arena/pixels.mjs`. Re-run the scripts from the repository root and commit the generated PNGs with their source.

## Verify a change

Run `npm test -- components/court/movement.test.ts` for bounds and speed, then `npm run test:e2e -- e2e/court-play.spec.ts` for the tunnel, motion settings, keyboard, touch, focus and room interactions. Check portrait and short landscape layouts. If you change a source file included in the Draft Room evidence, also run `npm run panel:bake` and commit the updated JSON.
