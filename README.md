# vermd: a local Markdown viewer you launch from the terminal

Type `vermd` in any folder, pick a `.md` file from a fuzzy menu, and it opens rendered in your browser:
tables, Mermaid diagrams, light/dark theme and live reload on save. Everything runs locally, with no
downloads when it opens and no `npx` at run time.

![Bash](https://img.shields.io/badge/Bash-4EAA25?logo=gnubash&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![markdown-it](https://img.shields.io/badge/markdown--it-15-blue)
![Mermaid](https://img.shields.io/badge/Mermaid-11-FF3670?logo=mermaid&logoColor=white)

## Why

I read a lot of Markdown written by coding agents: specs, ADRs, design docs full of Mermaid diagrams.
Opening an editor preview for each one is slow, and online viewers mean uploading private docs. `vermd`
is one command from the terminal to a readable page.

## Features

- **Terminal picker:** fuzzy search with `fzf` if installed, numbered menu otherwise; `--recursivo` includes subfolders
- **Opens the chosen document directly** on `http://127.0.0.1:<random port>/<file>.md`, so it doesn't clash with other servers
- **Fast:** HTML is prepared before the browser opens, the prep time is printed in ms, and the Mermaid
  library is loaded only if the page has diagrams
- **Diagram tools:** zoom buttons, magnifier, width slider, drag to pan, keyboard shortcuts (`+` `-` `0` and arrow keys)
- **Live reload** when the file is saved, light/dark theme that follows the system and remembers your choice
- `vermd clasificacion` opens `clasificacion.md` directly; `--sin-abrir` prints the link only; `VERMD_PORT` pins the port

## Install

```bash
bash scripts/instalar_vermd.sh
export PATH="$HOME/.local/bin:$PATH"
```

The installer copies the command to `~/.local/bin/vermd` and its viewer and pinned dependencies
(`markdown-it`, `mermaid`) to `~/.local/bin/.vermd`. It needs no sudo, backs up anything it replaces,
and adds `~/.local/bin` to your `PATH` in `.zshrc` or `.bashrc` if needed. Re-running it keeps
dependencies that already match.

## Usage

```bash
vermd                 # menu of Markdown files in the current folder
vermd -r              # include subfolders
vermd notes           # open notes.md directly
vermd --sin-abrir     # print the URL without opening the browser
```

## Tests

```bash
node tests/vermd.test.cjs
```

The last validation run is recorded in `validacion/vermd.json`. The full user guide in Spanish is in
[docs/GUIA.es.md](docs/GUIA.es.md).

---

Built by [Diego Rojas](https://github.com/DiegoRojasVera2002) · Bash + Node.js
