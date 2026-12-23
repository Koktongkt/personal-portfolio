# How to change the site

Everything people read on the site is in this folder. Change a file, save it, and the
site updates itself a minute or two later.

## Change something

1. Open the file here on GitHub and click the pencil.
2. Edit the words.
3. Click **Commit changes**.

| To change | Open |
|---|---|
| The headline, the browser tab title, your email or your links | `site.md` |
| A topic on the home page | `topics/` |
| A project | `work/` |
| A journal entry | `journal/` |

## Add something

1. Open the matching file in `_templates` and copy its text.
2. Go to `work`, `journal` or `topics`, click **Add file**, then **Create new file**.
3. Name it with small letters, numbers and dashes, such as `my-new-project.md`. The name
   becomes its address on the site.
4. Paste, change the words, and change `show: no` to `show: yes`.
5. Click **Commit changes**.

A project or journal entry appears in every topic you name: `topic: decisions, agents`.

To change the email on the contact page, edit this line in the settings of `site.md`. Delete the
line to show no email: `email: you@example.com`

## Hide or remove something

Change `show: yes` to `show: no`. The text stays here, but the site leaves it out. This
repository is public, so people can still read hidden files on GitHub. Delete the file to
remove it.

## Add a picture

Upload it to `public/pictures`, then use its file name in `picture:` or in the text:
`![What it shows](my-picture.webp)`

## Add a video

A project can play a short, silent, looping video in place of its picture. Upload an `.mp4`
to `public/pictures` and add `video: my-video.mp4` under `picture:`. Keep the picture: it
shows until the video plays, and for people who turn motion off. Aim for 5 to 10 seconds,
8:5 shape (1280 by 800) and under 2 MB.

## How visitors see your journal

You write markdown. Visitors see it that way at first, and a button on the journal flips it to a
plain page with larger text and spelled-out dates. The site remembers their choice. You do not
need to do anything for this.

## The settings

Settings go between the two `---` lines, one on each line, as `name: value`. Your text goes
below them. Put quotes around a value that has a colon in it: `title: "Agents: a story"`

| Setting | Where | What it does |
|---|---|---|
| `title` | all | The name people see. Needed. |
| `summary` | project | One line for the lists. Needed. |
| `date` | journal | `2026-12-23` or `2026-12-23 21:30`, Singapore time. Needed. |
| `kind` | journal | `note`, `finding` or `research`. Needed. |
| `topic` | project, journal | Where else it appears. Separate topics with commas. |
| `group` | project | The heading it sits under in Work. |
| `stack` | project | What it is built with. |
| `picture`, `picture-text` | project | The main picture, and what it shows. |
| `video` | project | A short silent `.mp4` that plays over the picture. |
| `links` | project, `site.md` | `Label: https://address`, one on each line, with two spaces in front. |
| `agents`, `flow` | project | Draws a team of agents. See `work/hermes.md`. |
| `hint` | topic | The small grey words on the right. Beside `github/` your all-time contribution count shows instead, and these words show if GitHub cannot be reached. |
| `order` | project, topic | 1 comes first. |
| `show` | all | `yes` or `no`. Without it, the item is shown. |

## If the site does not update

A mistake in a file stops the update, and the live site stays as it was. To see what to
fix, open the failed deployment in Vercel and read the end of the build log. It names the
file and the fix, such as:

    content/journal/my-entry.md: "kind" is "idea". Use note, finding or research.
