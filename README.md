# Where Is My Thing?

**[Open the app](https://where-my-thing.github.io/where-is-my-thing/)**. It is the same address on phone and computer. To open it on your phone, scan this code with the camera:

<img src="docs/qr-code.png" alt="QR code for where-my-thing.github.io/where-is-my-thing" width="160">

Draw your home in 3D, place your racks and furniture, and record where everything is. Search for "drill" and the right compartment lights up.

![The seven steps from entering your rooms to finding an item](docs/how-it-works.gif)

**[How to use it, step by step](docs/how-to-use.md)** · **[How it is developed](CONTRIBUTING.md)**

Works on a computer and on a phone, in English, German and Chinese (Simplified). No account, no server and no build step.

## What it does

- **Guided start:** enter your rooms and their rough sizes, choose the furniture, and get a first plan to adjust.
- **3D plan with measurements:** rooms, floors, racks, cabinets, drawers, tables, doors and windows. Drag to move, then fix the position.
- **Layout check:** warns when furniture overlaps, stands in front of a door, faces the wall or has too little space in front of it.
- **Exact places:** room, rack, row, column, corner, and "inside the blue box".
- **Photos:** take one with the phone camera or choose several at once.
- **Backup:** download everything, including photos, and restore it on another device. The app reminds you when the last backup is old. The item list also downloads as CSV.
- **Install as an app:** add it to your phone or desktop. It also opens without a connection.
- **Google Drive sync (optional):** the same plan on every device, through your own Drive. The owner of the website has to [switch it on](docs/google-drive.md) first.

## Get your own copy

**Your own copy online:** click **Use this template** (or **Fork**), then open **Settings > Pages**, choose **Deploy from a branch**, and select `main` and `/ (root)`. GitHub shows the address of your copy after a minute or two.

**On your computer:** download the files, run `python3 -m http.server` in the folder, and open <http://localhost:8000>.

## Where your data is kept

Everything you record stays in **your own browser**. Other visitors of the same page cannot see it. Fonts and libraries are included, so the page contacts no other service, unless you use Google Drive sync. Then your browser sends the data directly to a hidden folder in your own Drive. See [privacy](privacy.html).

- Each browser and device has its own separate data. Without Google Drive sync, use **Download backup** and **Restore backup** to move it. Restoring replaces what is on that device.
- Clearing the browser's site data deletes your inventory, so download a backup regularly.
- A backup contains your home plan and photos. Do not upload it to a public repository.

## Develop it

There is no build step: change a file, reload the page, and check it. Changes that are merged into `main` go to the website by themselves. [CONTRIBUTING.md](CONTRIBUTING.md) shows the whole flow, from an idea to the website, and how the app works inside.

## Add a language

1. Copy `lang/de.js`, for example to `lang/fr.js`, and change `LANGS.de` and the name at the top.
2. Translate the text on the right side of each line. Keep the words in `{braces}`.
3. Add `<script src="lang/fr.js"></script>` below the others in `index.html`, and add the file to the list in `sw.js`.
4. Run `node tests/check-translations.js`. It lists anything that is still missing.

## Files

| Path | Purpose |
|---|---|
| `js/data.js` | Furniture kinds, colours, example homes |
| `js/guide.js` | Guided start: arranges rooms, doors and furniture |
| `js/checks.js` | Layout check |
| `js/scene.js` | 3D plan and dragging |
| `js/pages.js`, `js/actions.js` | Screens, saving, backup |
| `js/i18n.js`, `lang/` | Languages |
| `js/sync.js`, `config.js` | Google Drive sync, backup reminder, installing |
| `sw.js`, `manifest.webmanifest` | Installing and offline use |
| `lib/local-store.js` | Saves to the browser (IndexedDB) |

## Thanks

The idea that every compartment is a storage place was inspired by [Homemgmt](https://github.com/mupf-dev/Homemgmt). No code was copied from it. For a self-hosted server with accounts and sync, look at Homemgmt or [Homebox](https://github.com/sysadminsmedia/homebox).

Built with [three.js](https://threejs.org) r147 (MIT License) and the [Rubik](https://github.com/googlefonts/rubik) typeface (SIL Open Font License, see `fonts/LICENSE`).

## License

[MIT](LICENSE). You may use, change and share it.
