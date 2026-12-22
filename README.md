# Spinning Plates

An infinite canvas for work that depends on other work. Each board is a `.plates` file you keep wherever you like. Boards save themselves as you work, and a new one stays a draft on the home page until you press Cmd+S and pick a place for it.

## Run it

```bash
npm run bootstrap
npm run dev
```

The dev server uses port 5183. `npm run package` makes an unsigned local build in `out/`. Errors are logged to `~/Library/Logs/Spinning Plates/`; nothing is sent anywhere.

## How a board works

- An arrow means the first card must happen before the second. Click a line to make it plain "related" instead.
- A card shows **Blocked** by itself while an earlier card is unfinished or someone it asked has not replied.
- A group moves whatever sits inside it. Deleting the group keeps the cards.

## Claude

**Check for updates** reads the Slack messages, Linear issues and GitHub pull requests linked on unfinished cards, then lists suggestions to apply, change or dismiss. Nothing changes until you apply it. It runs your own `claude` command with read-only Slack and Linear tools, and reads GitHub through `gh`. Front emails are not checked yet.

The first launch goes through connecting each app. **Connections** on the home page brings that back. Claude sessions on a card open in a terminal beside the board.

## Shortcuts

In a text field, undo, copy, paste and select all act on the text. Anywhere else they act on the board.

| Keys                         | Does                                                    |
| ---------------------------- | ------------------------------------------------------- |
| Cmd+Z, Shift+Cmd+Z           | Undo, redo                                              |
| Cmd+X, Cmd+C, Cmd+V          | Cut, copy, paste cards. Pasting plain text makes a card |
| Cmd+D                        | Duplicate                                               |
| Cmd+A, Esc                   | Select all, select none                                 |
| Enter, Esc                   | Edit the selected card's title, stop editing            |
| Delete or Backspace          | Delete the selection                                    |
| Cmd+G                        | Group the selection                                     |
| Cmd+F, then Enter            | Search, go to the next match                            |
| Arrow keys                   | Nudge the selection                                     |
| Shift+Cmd+H                  | Home                                                    |
| Cmd+=, Cmd+-, Cmd+0, Shift+1 | Zoom in, out, actual size, fit                          |

## Colors

`src/shared/scales.ts` holds the 50 to 950 scales. `src/shared/themes.ts` maps each job ("canvas", "In Progress") to a step. Components only use jobs, through `theme.app`. A new entry in `THEMES` appears in **View > Theme** by itself.

## Release

Bump `version` in `package.json`, push, then run **Release macOS app** from the Actions tab. It needs these repository secrets, the same ones todo-today uses: `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`, `APPLE_IDENTITY`.

To undo a release, delete it on GitHub and publish a higher version; installed copies never downgrade.
