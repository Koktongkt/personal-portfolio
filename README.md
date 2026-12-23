# KT

Personal site at [portfolio-lilac-beta-40.vercel.app](https://portfolio-lilac-beta-40.vercel.app). It works like a terminal, and like a normal website for anyone who never types a command.

**To change what the site says, read [content/README.md](content/README.md).** Topics, projects and journal entries are text files in `content/`, and no code is involved.

## Run it

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run check` | Reads the content files and lists anything to fix |
| `npm test` | Tests the content reader and the commands |
| `npm run lint` | Checks the code style |
| `npm run build` | Runs `check`, then builds the site |

## Release

Vercel builds the site whenever `main` changes. A mistake in a content file stops the build, and the live site stays as it was.

`GITHUB_TOKEN` is optional. A read-only, fine-grained token raises GitHub's request limit for the activity page. Set it in Vercel and never commit it.

## Where things are

```text
content/                  Everything people read
public/pictures/          Pictures used by the content files
scripts/check-content.ts  The check that runs before every release
src/lib/content/          Reads and checks the content files
src/lib/terminal/         Turns commands into places, and places into commands
src/lib/github.ts         Live GitHub activity, refreshed hourly
src/components/shell/     The prompt, lists, links and background that stay on screen
src/components/screen/    What each kind of page prints
src/app/                  Pages, styles and site settings
docs/superpowers/         The design and the build plan
```

The background is Letter Glitch from [React Bits](https://reactbits.dev). Its licence is at the top of `src/components/letter-glitch/LetterGlitch.tsx`.
