# Terminal Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the portfolio with the approved terminal site, with all content in text files that KT edits on github.com.

**Architecture:** `content/` files are parsed and checked into one typed `Content` object. Real pages (App Router, prerendered) read from it. A client `Shell` in the root layout holds the prompt and background across page changes, and turns commands and clicks into the same navigation through pure functions in `src/lib/terminal`.

**Tech Stack:** Next.js 16.3.1, React 19, TypeScript, plain CSS. New: `yaml`, `react-markdown`. New for development: `vitest`, `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-23-terminal-site-design.md`

## Global Constraints

- Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js API.
- Colours: `#0a0a0b`, `#f4f4f0`, `#9d9da5`, `#c7ff4a`. Geist Mono, and Geist Pixel for the KT mark. Square corners.
- Text contrast at least 4.5:1. Touch targets at least 44px. No sideways scroll at 360px.
- Typing a command by click takes about 250ms at most, whatever its length.
- With reduced motion: no typing, no printing, still background.
- Without JavaScript every page is readable and every link works. Without WebGL the page is plain black.
- No phone number, no personal email, no full agent instructions anywhere in the new files.
- Every commit leaves `npm run lint`, `npm test` and `npm run build` passing.

## Review Focus

1. A file saved with Windows line endings or a byte-order mark (GitHub uploads) parses like any other. Task 1.
2. A hidden (`show: no`), half-filled copy of a template never stops a release. Task 1.
3. A journal entry or project whose address is opened directly, then `cd ..`, goes to its own folder. Task 2.
4. Clicking a second link while the first command is still typing goes to the second. Task 4.
5. A very long title or address in a file wraps on a phone and does not widen the page. Task 5.

## Files

| File | Responsibility |
|---|---|
| `src/lib/content/types.ts` | `Site`, `Topic`, `Project`, `Entry`, `Content`, `Issue` |
| `src/lib/content/parse.ts` | one file's text to settings and body |
| `src/lib/content/build.ts` | all files to `Content`, plus every `Issue` found |
| `src/lib/content/index.ts` | reads `content/` from disk, `getContent()` |
| `src/lib/content/select.ts` | topic items, groups, latest entry |
| `src/lib/terminal/tree.ts` | the folders and names the prompt knows |
| `src/lib/terminal/commands.ts` | command text to action, Tab, and place to command text |
| `scripts/check-content.ts` | prints issues and stops a release |
| `src/components/shell/*` | `Shell`, `Prompt`, `RunLink`, `PickList`, `Backdrop` |
| `src/components/screen/*` | `Screen`, `Line`, `Body`, `ProjectView`, `AgentTree`, `EntryView`, `GithubView` |
| `src/components/letter-glitch/*` | React Bits source with its licence notice |

---

### Task 1: Content files and their checks

**Files:** create `src/lib/content/{types,parse,build,index,select}.ts`, `src/lib/content/{parse,build,select}.test.ts`, `scripts/check-content.ts`, `vitest.config.ts`; modify `package.json`.

**Interfaces (produces):**

```ts
type Link = { label: string; href: string };
type Agent = { name: string; role: string; about: string };
type Site = { headline: string; message: string; email?: string; links: Link[] };
type Topic = { slug: string; title: string; hint?: string; order: number; layout: "list" | "github"; body: string };
type Project = { slug: string; title: string; summary: string; topics: string[]; group: string; stack?: string;
  picture?: { file: string; text: string }; links: Link[]; agents: Agent[]; flow: string[]; order: number; body: string };
type Entry = { slug: string; title: string; date: string; time?: string; kind: "note" | "finding" | "research"; topics: string[]; body: string };
type Content = { site: Site; topics: Topic[]; projects: Project[]; entries: Entry[] };
type Issue = { file: string; message: string };
parseFile(text: string): { settings: Record<string, unknown>; body: string } | { error: string }
buildContent(files: Map<string, string>, pictures?: Set<string>): { content: Content; issues: Issue[] }  // pictures omitted: not checked
readContentFiles(): Map<string, string>            // keys like "work/tradey-desk.md", skips _templates and README.md
getContent(): Content                              // cached, throws listing every issue
topicItems(content: Content, topic: string): Array<{ type: "work"; item: Project } | { type: "journal"; item: Entry }>
workGroups(content: Content): Array<{ group: string; projects: Project[] }>
```

- [ ] **Step 1: Write failing tests** in the three test files. Each uses small in-memory files.
  - parse: settings and body split; `\r\n` and a leading `\uFEFF` give the same result as plain text; `date: 2026-12-23 21:30` stays that exact string; `show: no` stays `"no"`; no `---` block gives `error` containing "start with ---"; a broken line gives an `error` with its line number.
  - build, valid: hidden files are absent; a hidden file with missing settings gives no issue; missing `order` sorts last, then by title; entries sort newest first, a date without a time sorting as 00:00; missing `group` is "other experiments"; `topic: decisions, agents` gives both.
  - build, issues, each with file name and fix: missing `title`, `summary`, `date`, `kind`; `kind: idea` gives `"kind" is "idea". Use note, finding or research.`; `date: 2026-13-40` and `date: 23/12/2026`; unknown topic lists the known ones; `show: maybe`; picture without `picture-text`; picture file missing from `pictures`; link address that is not `https://`, `http://` or `mailto:`; file name with capitals or spaces; topic named `work`, `journal`, `contact` or `help`; the same name used by two items.
  - select: a topic lists projects by order, then entries newest first; groups keep the order in which their first project appears.
- [ ] **Step 2:** `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** Use `parseDocument(text, { schema: "failsafe" })`. Validate dates by rebuilding them with `Date.UTC` and comparing parts.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** `scripts/check-content.ts` calls `buildContent` with the names in `public/pictures`, prints `file: message` for each issue and exits 1, or prints a count and exits 0. Scripts: `"test": "vitest run"`, `"check": "tsx scripts/check-content.ts"`, `"build": "npm run check && next build"`.
- [ ] **Step 6: Commit.**

### Task 2: Commands

**Files:** create `src/lib/terminal/{tree,commands}.ts`, `src/lib/terminal/commands.test.ts`.

**Interfaces:**

```ts
type Place = { name: string; href: string; kind: "folder" | "file"; parent: string | null };  // parent is an href
type Tree = { places: Record<string, Place>; children: Record<string, string[]> };            // children in list order
buildTree(content: Content): Tree
promptPath(tree: Tree, href: string): string                       // "~", "~/work/tradey-desk", "~/journal" for an entry
backFrom(tree: Tree, href: string, cameFrom: string | null): string // cameFrom only counts if it lists href
run(tree: Tree, here: string, cameFrom: string | null, text: string): { go: string } | { error: string } | null
complete(tree: Tree, here: string, text: string): string | null
commandFor(tree: Tree, here: string, target: string, cameFrom: string | null): string
```

- [ ] **Step 1: Failing tests**, with a tree of four topics, two projects and one entry in `decisions`:
  - `run` from `/`: `cd decisions`, `decisions`, `cd work/tradey-desk`, `cd ~/work`, `CD Decisions`, `cat bad-calls` and `cat bad-calls.md` all go to the right address; `cat work` errors "work is a folder. Use cd work."; `cd nope` errors `not found: nope`; `sudo` errors "command not found: sudo. Type help."; blank text gives `null`.
  - `run` from `/work/tradey-desk`: `cd ../market-town`, `cd ..` to `/work`; with `cameFrom` `/decisions`, `cd ..` to `/decisions`; with `cameFrom` `/play`, which does not list it, to `/work`. `ls` in a folder stays there, and in an item goes to its folder.
  - `complete`: from `/journal`, `cat b` gives `cat bad-calls.md`; from `/`, `cd d` gives `cd decisions`; no match gives `null`.
  - `commandFor` round trip: for every pair of places, running the text it returns from `here` goes to `target`.
- [ ] **Step 2:** Run, expect FAIL. **Step 3:** Implement. **Step 4:** Run, expect PASS. **Step 5: Commit.**

### Task 3: First content, templates and pictures

**Files:** create `content/**` as listed in the spec; move `public/projects/{tradey-desk,market-town,tiny-planet}.webp` to `public/pictures/`; create `src/lib/content/templates.test.ts`.

- [ ] **Step 1: Failing test:** each file in `content/_templates`, with `show: no` changed to `yes`, `topic` set to a real topic and its pictures assumed present, builds with no issues; the real `content/` folder builds with no issues; no file under `content/` contains a phone number or `@hotmail`.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3:** Write the files. Text comes from the mockup and the spec's templates. The three journal drafts are `show: no`. `content/README.md` explains adding, editing, hiding, pictures and reading an error, in plain words.
- [ ] **Step 4:** Run, expect PASS, and `npm run check` prints the counts. **Step 5: Commit.**

### Task 4: Shell

**Files:** create `src/components/shell/{Shell,Prompt,RunLink,PickList,Backdrop}.tsx`, `src/components/letter-glitch/LetterGlitch.{tsx,css}`; replace `src/app/layout.tsx` and `src/app/globals.css`.

**Interfaces:** `useShell(): { here: string; go(href: string): void }`; `<RunLink href className>`; `<PickList rows={Array<{ href; name; title; meta }>} label>`.

- [ ] **Step 1:** Copy LetterGlitch from React Bits commit `eb66256`, with its licence notice at the top. `Backdrop` loads it with `next/dynamic` (`ssr: false`), settings as in the mockup, dimmed away from `/`, and `aria-hidden`.
- [ ] **Step 2:** `Shell` tracks `usePathname()`, `cameFrom` (set when leaving a page that lists the target), and the prompt text. `go(href)` cancels any running timer, types `commandFor(...)` in 10 steps of 20ms, then calls `router.push`. With reduced motion it pushes at once. After a path change, focus moves to `#screen` unless the prompt has focus.
- [ ] **Step 3:** `RunLink` is a `next/link` whose `onNavigate` calls `preventDefault()` and `go(href)`, so new-tab clicks and no-JavaScript clicks stay normal.
- [ ] **Step 4:** `PickList` is a list of `RunLink`s with one selected row. Hover, focus and arrows move it. The prompt drives the same list through `Shell` when it is empty, and Enter opens it.
- [ ] **Step 5:** Printing is CSS only: `.ln` with an `--i` index. `<noscript>` hides the prompt.
- [ ] **Step 6:** `npm run lint && npm run build`. Expected: PASS. **Commit** together with Task 5, since the old pages do not compile against the new styles.

### Task 5: Pages

**Files:** create `src/components/screen/*`, `src/app/{page,not-found}.tsx`, `src/app/[topic]/page.tsx`, `src/app/work/page.tsx`, `src/app/work/[project]/page.tsx`, `src/app/journal/page.tsx`, `src/app/journal/[entry]/page.tsx`, `src/app/contact/page.tsx`, `src/app/help/page.tsx`; modify `next.config.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/github.ts` (no change to behaviour).

- [ ] **Step 1:** Every dynamic page has `generateStaticParams`, `dynamicParams = false` and `generateMetadata`. `[topic]` has `revalidate = 3600`, and `outputFileTracingIncludes: { "/*": ["./content/**/*"] }` keeps its refresh working on Vercel. Picture checks run only in `npm run check`, because `public/` is not available to that refresh.
- [ ] **Step 2:** `[topic]`: `layout: github` shows `GithubView`; several items show a `PickList`; one item shows that item's view with a canonical link to its own address; none shows the topic's text.
- [ ] **Step 3:** `EntryView` shows kind and `2026-12-23 21:30` in a `<time dateTime="2026-12-23T21:30+08:00">`. Home shows the newest entry, or nothing when there is none. Journal with no entries reads "The first entry is on its way."
- [ ] **Step 4:** `Body` renders Markdown with `react-markdown`: headings start at `h2`, relative pictures resolve to `/pictures/`, other sites open in a new tab, long words wrap.
- [ ] **Step 5:** `npm run lint && npm test && npm run build`. Expected: PASS, with every address prerendered. **Commit.**

### Task 6: Remove the old site and update sharing

**Files:** delete the old files in `src/components/` and `src/data/`, `public/projects/`, `public/nous-research-art.webp` and the unused starter icons; create `public/og.png` anew; modify `README.md`, `package.json` (remove `ogl`, Tailwind packages if unused).

- [ ] **Step 1:** Delete, then `npm run lint && npm test && npm run build`. Expected: PASS.
- [ ] **Step 2:** `git grep` for the old phone number, old email and `SOUL.md`. Expected: no results.
- [ ] **Step 3:** New 1200x630 sharing picture from the home page. README explains the content folder and scripts. **Commit.**

### Task 7: Check it in a browser

- [ ] **Step 1:** Against `next start`, at 1280 and 390 wide: open every page by click and by command; back button; an entry address opened directly, then `cd ..`; keyboard only; a second click during typing; reduced motion; JavaScript off; WebGL off; no sideways scroll at 360 with a very long title.
- [ ] **Step 2:** Compare with the mockup side by side and fix differences.
- [ ] **Step 3:** Add a temporary broken entry, run `npm run build`. Expected: it stops and names the file, setting and fix. Remove it.
- [ ] **Step 4: Commit** fixes and push.
