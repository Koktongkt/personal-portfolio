# Terminal site: design

Status: waiting for KT's approval. Nothing here is built yet.

Mockup: https://claude.ai/artifact/BmfBzhnGzC9NSKa3VCY78K (private to KT). It is the
reference for how things look, move and read. Where this document and the mockup
disagree, this document wins.

## Why

The current site shows too much, and too much of it competes for attention. KT wants
one simple message, "Agentic AI, put to work", and a site that shows the work and the
thinking behind it only when a visitor asks for it. It should feel like a developer's
site. KT also wants to add and change content without asking anyone to edit code.

## Goals

- A visitor understands what KT does from the first screen.
- Everything else stays closed until it is opened.
- The site behaves like a terminal, and works fully for people who never type a command.
- KT can add a topic, project or journal entry by adding one text file on github.com.
- Journal entries show their date and time.

## Not included

- A login or an edit page on the site. The files are designed so that one can be added later.
- Comments, search, tags, a newsletter or analytics.
- A light theme.

## What would make this a failure

- Someone who does not know terminals gets stuck.
- KT makes a typing mistake in a file and the live site breaks.
- Details that KT chose to leave off the site come back.
- The page feels slow or busy, or the background makes text hard to read.

## Approaches

How KT edits content:

1. **Text files on GitHub. Chosen by KT.** Free, no extra login, works from a phone, and
   Vercel already redeploys when the main branch changes. The cost is a small amount of
   file syntax to learn, which the templates below cover.
2. Private edit page with a form and a login. Friendlier, more setup and upkeep. It can
   use the same files, so it stays possible.
3. Editing inside the terminal. Fits the theme, but it is the most work, and a public
   site that can change itself needs careful security.

How pages work:

1. **Every place has its own address. Chosen, builder's call.** `/work/tradey-desk`, for
   example. Links can be shared, the browser's back button works, search engines can read
   the site, and it still works without JavaScript. Commands move between real pages.
2. One page that swaps views, as in the mockup. Quicker to build, but nothing can be
   linked to and journal entries could not be shared.

## Places

| Address | What it is |
|---|---|
| `/` | Headline, list of topics, latest journal entry |
| `/<topic>` | One topic, such as `/decisions` |
| `/work` | All projects, grouped |
| `/work/<project>` | One project |
| `/journal` | All entries, newest first |
| `/journal/<entry>` | One entry |
| `/contact` | Email and social links |
| `/help` | The commands |
| anything else | "not found", with a way home |

## Behaviour

**Prompt.** Fixed to the bottom of every page. It shows where you are, such as
`~/work/tradey-desk $`.

| Command | Does |
|---|---|
| `ls` | lists what is in this folder |
| `cd <folder>`, `cd ..`, `cd ~` | moves around, including paths such as `cd ../market-town` |
| `cat <entry>` | opens a journal entry, with or without `.md` |
| `work`, `journal`, `contact`, `help` | shortcuts |

Tab completes from the current folder first. An unknown command says so and points to `help`.

**Without typing.** Every command has something to click or tap. Clicking types the
matching command into the prompt, then runs it. The typing takes about a quarter of a
second, however long the command is.

**Lists.** One row is always selected, shown as a lime bar. Hover, focus and the up and
down arrow keys move it, and Enter opens it.

**Opening a page.** The screen clears and the page prints line by line. Pictures appear
from the top in steps, and the GitHub chart draws from left to right.

**Topics.** A topic lists every project and journal entry that names it. If there is only
one, the topic opens it directly instead of showing a list of one. If there are none, the
topic shows its own text. `cd ..` goes back to the folder the visitor came from.

**Background.** Letter Glitch from React Bits, as in the mockup: brighter near the cursor,
rippling when a command runs, dimmer behind text and on inner pages. The licence notice
stays in the source file. If the browser cannot draw it, the page is plain black and
nothing else changes.

**Reduced motion.** Pages appear at once, with no typing or printing, and the background
stays still.

**Accessibility.** Everything works by keyboard with visible focus. After moving, focus
goes to the new page, unless the visitor is typing in the prompt. Prompt errors are
announced to screen readers. Text meets 4.5:1 contrast.

**Look.** Near-black `#0a0a0b`, off-white `#f4f4f0`, grey `#9d9da5`, lime `#c7ff4a`.
Geist Mono throughout, Geist Pixel for the KT mark. Square corners. On phones, list rows
stack and the key hints are hidden.

## Content files

```
content/
  README.md                how to edit, in plain words
  site.md                  headline, email, social links
  topics/                  one file per topic on the home page
    agents.md  decisions.md  play.md  github.md
  work/                    one file per project
    hermes.md  tradey-desk.md  market-town.md  tiny-planet.md
  journal/                 one file per entry
  _templates/              copy one of these to add something
    topic.md  project.md  journal.md
public/pictures/           pictures used by the files above
```

The file name becomes the address and the name in the terminal: `tradey-desk.md` is
`/work/tradey-desk`. Names use small letters, numbers and dashes.

### Template: project

```
---
title: Project name
summary: One short line for the lists
topic: decisions
group: agentic AI
stack: Python, multi-agent
picture: my-project.webp
picture-text: What the picture shows, for people who cannot see it
links:
  Open it: https://example.com
  Code: https://github.com/Koktongkt/my-project
order: 1
show: no
---

What it is, in a sentence or two.

## A heading, if you want more

As much text as you like.

- A list item
- Another one

![What this picture shows](another-picture.webp)
```

### Template: journal entry

```
---
title: What the entry is about
date: 2026-12-23 21:30
kind: note
topic: agents
show: no
---

## Question

What did you want to find out?

## What I tried

What did you do?

## What I found

What happened?

## What's next

What will you try after this?
```

### Template: topic

```
---
title: Agents working together
hint: hermes
order: 1
show: no
---

A short introduction. It appears above the list, or on its own if nothing
belongs to this topic yet.
```

### What each setting means

| Setting | Used in | Meaning |
|---|---|---|
| `title` | all | Needed. The name people see. |
| `summary` | project | Needed. One line, shown in lists. |
| `date` | journal | Needed. Year-month-day, then an optional 24-hour time. |
| `kind` | journal | Needed. `note`, `finding` or `research`. |
| `topic` | project, journal | Topic file names, separated by commas. Leave it out to show the item only in Work or Journal. |
| `group` | project | Heading it sits under in Work. Without one: "other experiments". |
| `stack` | project | What it is built with. |
| `picture`, `picture-text` | project | Main picture and its description. The description is needed if there is a picture. |
| `links` | project | Any number, as `Label: address`. |
| `hint` | topic | Small grey text at the end of the row. |
| `order` | project, topic | Lower comes first. Items without one come last, by title. |
| `show` | all | `yes` or `no`. The default is `yes`. |

Templates say `show: no` so that a half-finished copy does not appear by accident.
Put quotes around a title that contains a colon.

### Special content

- **Agent tree.** `work/hermes.md` has an `agents:` list giving a name, a role and a line
  about each agent. A project with this list is drawn as the tree in the mockup. The first
  agent is the top of the tree. An optional `flow:` list gives the steps from idea to result.
- **GitHub.** `topics/github.md` has `layout: github`, which shows the live contribution
  chart and recent activity. Only its title, hint, order and introduction are edited.

### Dates and times

- Dates are typed by KT in the file and read as Singapore time. (Taken from KT's commit
  history. Confirm.)
- They appear exactly as written, `2026-12-23 21:30`. Without a time, only the date appears.
- The newest entry is first in the journal and is the latest note on the home page.
- A date in the future does not hide an entry. `show: no` does.

### When something is wrong

The files are checked before each release. A missing setting, an unknown topic, an
unreadable date, a missing picture or a duplicate name stops the release, and the live
site stays as it was. The message names the file, the setting and the fix, such as:
`content/journal/my-entry.md: "kind" is "idea". Use note, finding or research.`

## First content

- **Topics:** agents, decisions, play, github, as in the mockup.
- **Projects:** Hermes and Tradey Desk under "agentic AI", Market Town and Tiny Planet
  under "other experiments". Text comes from the mockup.
- **Journal:** the three drafts are added with `show: no`. KT writes the findings, checks
  the date and publishes each one. While nothing is published, the home page has no
  latest note, and Journal says that the first entry is on its way.
- **Email:** the contact page has no email line until KT chooses an address.

## Removed from the current site

- The page sections, terminal card, glowing ring, moving lines, custom cursor, card
  spotlight and scroll effects, with the code used only by them.
- Contact details and agent content that are not listed in this document.

## Kept from the current site

- Next.js on Vercel, the web address, and the live GitHub data with its hourly refresh and
  fallbacks.
- The page title, description, sharing picture and sitemap, updated to the new message.
  The name is "KT" everywhere. Each project and entry gets its own title and description.

## How we know it works

- Checks on the content files: valid files, each mistake listed above, hidden items,
  ordering, a topic with none, one and several items, and dates with and without a time.
- Checks on commands: every command, relative paths, Tab, and unknown names.
- In a browser, at desktop and phone size: opening every page by click and by command, the
  back button, opening an entry's address directly, keyboard only, reduced motion, no
  JavaScript, and no WebGL.
- KT adds a journal entry on github.com from the template without help.

## Left to the builder

File parsing, component structure, how pages move without a full reload, and test tools,
following the Next.js 16 guides shipped in `node_modules/next/dist/docs/`.
