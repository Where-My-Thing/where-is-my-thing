# How Where Is My Thing? is developed

Ideas, corrections and translations are welcome. The app is plain HTML, CSS and JavaScript, so there is nothing to install or build before you start.

## From an idea to the website

```mermaid
flowchart TD
  A[Idea or problem] --> B[Open an issue]
  B --> C[Fork the repository and create a branch]
  C --> D[Change the code]
  D --> E[Try it on your computer]
  E --> F{Does everything work?}
  F -- no --> D
  F -- yes --> G[Open a pull request]
  G --> H{Review}
  H -- changes needed --> D
  H -- accepted --> I[Merge into main]
  I --> J[GitHub Pages updates the website]
```

### 1. Describe it

[Open an issue](https://github.com/Where-My-Thing/where-is-my-thing/issues) and say what you want to change and why. For a problem, add your browser, your device and the steps that lead to it. Don't attach your own backup file or photos of your home, because issues are public.

### 2. Get the code

Fork the repository on GitHub, then:

```bash
git clone https://github.com/YOUR-NAME/where-is-my-thing.git
cd where-is-my-thing
git switch -c my-change
```

### 3. Run it

```bash
python3 -m http.server
```

Open <http://localhost:8000>. After a change, reload the page. Your test data stays in your browser and is separate from the data of the public website.

### 4. Check it

- Run `node tests/check-translations.js`. Every text in the app needs a German and a Chinese translation.
- Create a home with **Enter my rooms**, add an item, search for it and reload the page.
- Try a narrow window, about 390 pixels wide, as on a phone.
- Look at the browser's console. It should show no errors.
- If you added a file that the app loads, add it to `index.html` and to the list in `sw.js`. Otherwise, it is missing without a connection.

### 5. Share it

```bash
git add -A
git commit -m "Say what changed"
git push -u origin my-change
```

Then open a pull request on GitHub and describe what you tested. After it is merged into `main`, GitHub Pages updates the website by itself, usually within a few minutes.

## How the app works inside

```mermaid
flowchart LR
  U[Tap, type or drag] --> P[pages.js, scene.js]
  P -- commit --> S[store.js]
  S --> L[lib/local-store.js]
  L --> DB[(Browser storage, IndexedDB)]
  S --> V[Screens and 3D plan are drawn again]
  DB -. optional .-> Y[sync.js] -.-> G[(The person's own Google Drive)]
```

- Every change goes through `commit()` in `js/store.js`. It saves the change, makes **Undo** possible and redraws the page.
- The scripts share one global scope and load in the order given in `index.html`.
- Saved text is always shown as text and never as HTML. Create elements with the helper `h()`.
- The app must not contact other services, apart from the optional Google Drive sync. Please include libraries and fonts as files.

The [README](README.md#files) lists what each file is for, and [Add a language](README.md#add-a-language) explains translations.
