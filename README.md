# Be... Brave?

A digital tabletop adaptation of the supplied Furtherworld print-and-play game for one person and one to four computer opponents. Original game, card faces, board, token illustrations, logo and rulebook © 2025 Furtherworld. The computer strategies and interface are specific to this implementation.

## Run the game

**On a computer**, open [the online game](https://tomf87.github.io/be-brave/) or use the built `standalone/be-brave.html` file in a modern browser. It contains the game, AI opponents, artwork, type and rules. You can move it to another folder or computer and play without a server or internet connection.

**On an iPhone or iPad**, the Files preview can show the cover and opening instructions. The game itself needs JavaScript. There are two ways to play.

- Open [the game](https://tomf87.github.io/be-brave/) in Safari while online. Choose **Share** → **Add to Home Screen**, turn on **Open as Web App** and tap **Add**. Open the new icon while connected and wait for **Ready offline**. On subsequent launches without a connection the game shows **Playing offline**. If the game only shows **Offline play**, the browser has not confirmed installation. Keep a copy of the standalone file as a backup.
- To play from a downloaded file, share the HTML from Files to a local HTML viewer that supports JavaScript. The standalone game can run with storage blocked. In that case, keep the viewer open until the end of your game.

Use the same browser, viewer or Home Screen icon to resume a game. Saved games are local to that particular copy. Saves from another web address stay at the original address. Clearing website data can remove both the installed game and saved progress.

## Build

From the source directory, run the following with Node.js 18 or later. No package installation or network access is needed.

```sh
node build.js
```

The build writes the single-file edition to `standalone/be-brave.html` and a separate web edition to `dist/`. Serve the contents of `dist/` together over HTTPS or on localhost for installation. For a different deployment, set `playURL` in `build.js` before building. The installed worker tries the live game first. Only a failed network request for the start page loads its built-in copy. It stores no sign-in responses, player information or login details.

## GitHub Pages

Keep this repository private. In **Settings → Pages**, select **Deploy from a branch** and publish the root of `gh-pages`. The site is public. The playable game includes the client-side code, illustrations and rules. Keep development files, original documents and private data out of the deployment.

To update the site after running the verification steps below, copy just the five generated files to a clean checkout of the publishing branch. Run these commands from the source directory.

```sh
git fetch origin gh-pages
git worktree add --detach ../be-brave-pages origin/gh-pages
cp dist/.nojekyll dist/index.html dist/app.webmanifest dist/icon.png dist/be-brave-sw.js ../be-brave-pages/
git -C ../be-brave-pages add .nojekyll index.html app.webmanifest icon.png be-brave-sw.js
git -C ../be-brave-pages commit -m "Update the playable game"
git -C ../be-brave-pages push origin HEAD:gh-pages
git worktree remove ../be-brave-pages
```

Check the Pages deployment in Actions. Open the published URL, wait for **Ready offline**, then reopen the game offline and check that you can resume a saved game.

## Playing

1. Choose your token, opponents and difficulty. Select **Deal cards**, choose a square and confirm placement.
2. Roll for the Ghoul and its effect. The player with the fewest lives starts. Tied players roll for priority.
3. Select a card to inspect or play it. Gold dots mark legal destinations. Select a destination to check the route, then confirm. Red hatching marks danger. The skull beside a player identifies someone currently at risk.
4. **Invoke** becomes available when your hand can supply four matching glyphs. Each Wild Magic provides two. **Be Brave** ends your participation in ordinary card play for the round.
5. Roll to survive if threatened. A six saves you. Last survivor wins.

A player’s name opens their played cards and effects. The book includes the original two-page rulebook, quick reference, Ghoul effects and invocations. **Table rulings** explains the interactions left open by the supplied rules. **Game log** lists plays, reveals, rolls and life changes. The pause and speed controls affect computer play and the display of events.

Progress saves automatically when browser storage is available. It is local to the current browser, origin and device. The menu offers **Save and exit**. The opening screen offers **Resume game**. Starting a replacement game asks for confirmation.

## Project structure

| Location | Responsibility |
| --- | --- |
| `page.html`, `build.js` | Shell and dependency-free HTML builder |
| `assets/` | Colour artwork, rule pages and embedded type |
| `assets/be-brave-landscape.svg` | Forest and mountain scene, with individually named groups |
| `assets/be-brave-title.svg` | White title lettering for dark backgrounds |
| `src/cards.js` | Physical card IDs, print text, glyphs, invocations and Ghoul effects |
| `src/board.js` | Coordinates, legal routes, danger templates and seeded random stream |
| `src/game.js` | Setup, rounds, turns, prompts, draw piles, damage and elimination |
| `src/effects.js` | Individual cards, invocations, reactions and copies |
| `src/ai.js` | Computer players’ public view and decision rules |
| `src/art.js` | Interface symbols, tokens and dice |
| `src/view.js`, `src/style.css` | Board, hand, prompts, navigation and responsive design |
| `src/help.js` | Reference material, log, card viewer and table rulings |
| `src/controller.js` | Controls, audio, pausing, speed and replay-based saves |
| `src/offline.js`, `src/worker.js`, `src/app.webmanifest` | Installation, offline status and start page |
| `tests/` | Rules, repeatable game simulations and offline checks |

To replace a card face, use the first number in its `FACES` row to find the matching `assets/faceN.webp`. Duplicate physical cards reference the same artwork. Use a 510 × 713 portrait WebP with the same layout so the compact hand crop stays aligned. Rebuild after edits.

## Computer opponents

The game engine produces the legal decisions for every seat. The decision function receives public positions, life totals, effects and hand sizes, its own hand and the choices presented by the current rule. A card that explicitly offers a choice from another hand can reveal those cards for that decision. It has no access to future rolls or the draw order. Simultaneous choices remain private until the final player commits.

The computer scores escapes, Ghoul destinations, swaps, potential victims, the value of building an invocation, surviving with one life, and effects already in play. It considers the risk of staying active under Puppet Grip and the value of being brave. Relaxed, Tactical and Ruthless vary the consistency of decisions. No difficulty alters the deck, dice or rules.

The rules and strategy have separate seeded random streams. A save restores the initial configuration, the player's committed choices and progress through the event stream. Keep the same code version when resuming an unfinished game. Change the storage key if a future release changes decision order.

## Verification

```sh
node build.js
node tests/offline.js
node tests/rules.js
node tests/simulate.js 1200
```

The supplied build passed 22 targeted rules checks. The simulation used 300 games at each table size, distributed across the three difficulty levels. All 1,200 reached an end state. The run exercised all 26 card designs and all five invocations. It checked the 52 individual card IDs, legal life totals, distinct occupied tiles and removal of eliminated hands after each yielded event. These tests check the implementation against its documented interpretations. They are not publisher rulings.

The desktop layout, phone and tablet viewport layouts, card inspection and play, position selection, tie-breaks, survival, discards, reveals and a mid-effect save and reload were checked in Chromium. A script-disabled preview showed the cover and opening instructions. A separate restricted frame with JavaScript enabled and storage blocked supported setup, rolls and card play with four opponents. With the preview server switched off, the browser reopened the game and resumed round two. The token buttons kept matching widths and heights at 320, 390, 834 and 1,024 pixels as well as in a desktop viewport. Tab moves the focus ring independently of the selected token. Space selects the focused token. Actual iOS hardware was not used.

## Original material

The two editable SVGs in `assets/` trace the supplied Furtherworld cover. The landscape includes the sky, crescent, hills, crypt and trees. The areas behind the original lettering are reconstructed. Both editions position the title separately, leaving the summit visible. The print-and-play strapline is omitted.

Other game materials were extracted from the supplied PDFs. The full-colour gameboard supplies the crypt. Cards without backs supply the 52 positions, and the duplex card sheet supplies the reverse. The token guide supplies all six playing pieces and the coloured invocation symbols. The rulebook supplies the logo and the two original reference pages. The printer-friendly alternatives and STL models are unnecessary for the browser edition.

See `FONT-LICENCES.txt` for the font credits and licence. The original game and illustrations remain the property of their respective creators.
