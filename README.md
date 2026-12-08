# Sinha's Research Group — website

Static site for Prof. Aninda Sinha's group (Centre for High Energy Physics, IISc Bangalore),
live at https://anindasinhagroup.github.io/. Built with Jekyll by GitHub Pages; no plugins,
no external scripts or fonts.

## For whoever maintains this next

Almost every routine update is a small edit to one file in `_data/`, made directly on GitHub
(open the file, click the pencil, edit, "Commit changes"). The site rebuilds itself about a
minute later. You don't need to install anything for that.

| I want to… | Edit |
| --- | --- |
| add, move or remove a person | `_data/people.yml` (+ a photo in `assets/img/people/`) |
| post news (e.g. a new paper) | `_data/news.yml` |
| add a talk, podcast or article | `_data/press.yml` |
| add a new paper to Publications | `_data/publications.json` (see below) |
| change the text on Home or Research | `index.html`, `research.html` |
| change a topic's intro on Publications | `_data/topics.json` |

The original wording from the group's old Google Site is kept in `_archive/original-text.md`
and in commit `7cdcffe` (the last version before the rewrite), in case it needs to be restored.

## Layout

| Path | What |
| --- | --- |
| `index.html`, `research.html`, `team.html`, `publications.html`, `press.html`, `news.html` | Pages |
| `_data/people.yml` | Team page |
| `_data/news.yml` | News page |
| `_data/press.yml` | Press page |
| `_data/publications.json`, `_data/topics.json` | Publications list and the six topic filters |
| `assets/data/network.json` | Co-author network |
| `assets/img/` | Group photo, motto, portraits (`people/<slug>.jpg`) |
| `assets/css/site.css`, `assets/js/` | Styles and the two small scripts (publications, press video) |

## Add or move a team member

1. Put a photo at `assets/img/people/<slug>.jpg` (e.g. `jane-doe.jpg`). Portrait or square; it is
   shown cropped to 4:5, so keep the face in the upper-middle. About 700 px on the long side is enough.
2. In `_data/people.yml`, add to the right group under `current:`:

   ```yaml
   - name: Jane Doe
     slug: jane-doe
     note: Optional line shown under the name
   ```

   A group with `members: []` is not shown.
3. When someone leaves, delete them from `current:` and, if wanted, add a line to
   `former_phds`, `former_postdocs`, `former_masters` or `former_undergraduates`.
   Current members, former PhDs and former postdocs can take an `inspire:` link to their
   INSPIRE profile (`https://inspirehep.net/authors/<number>`).

## Add a news item

Add an entry at the top of `_data/news.yml` (newest first):

```yaml
- date: 2027-01-15
  kind: NEW Paper!
  title: Title of the paper
  authors: First Author, Aninda Sinha
  url: https://arxiv.org/abs/2701.01234
```

For papers with many authors use e.g. `authors: A. Author et al. (incl. Aninda Sinha)`.

## Add a press item

Add an entry to `_data/press.yml`. A YouTube video needs only its id (the part after `v=`):

```yaml
- type: video
  title: Podcast with ...
  source: Channel name        # optional
  youtube: XXXXXXXXXXX
```

A plain link: `type: link`, `title:`, `url:`, optional `source:`. The video is loaded from
YouTube only when the visitor clicks it.

## Publications and the co-author network

`_data/publications.json`, `_data/topics.json` and `assets/data/network.json` were generated
from INSPIRE-HEP (Prof. Sinha's author record is `1019630`). The usual way to add a new paper
is by hand: copy the first entry of `publications.json`, paste it at the top, and change the
fields (the `id` is the number in the paper's INSPIRE URL, `https://inspirehep.net/literature/<id>`).
To put it under a topic filter, add the topic slug to its `topics` and its `id` to that topic's
`papers` in `topics.json`. The co-author network only changes if you also edit `network.json`;
it is fine to leave it and refresh it occasionally.

- `publications.json`: newest first. Each paper has `id` (INSPIRE record), `title`, `authors`
  (`"First Last"`), `n_auth`, `authors_truncated`, `arxiv`, `doi`, `journal_ref`, `date`
  (`YYYY-MM-DD`), `year`, `doctype`, `topics` (topic slugs), `inspire_url`. The first three are
  shown as "Latest". Papers with more than 10 authors are shown as "first three et al.".
- `topics.json`: the six topics (slug, title, intro paragraphs, curated paper ids). A paper appears
  under a topic filter when its slug is in the paper's `topics` list.
- `network.json`: `center` (node id of Aninda Sinha), `nodes` (`id`, `name`, `papers` = joint
  papers, `first_year`, `last_year`, `group` = `pi` / `current` / `former` / `collaborator`, `role`),
  `links` (`source`, `target`, `weight`), and `papers` (INSPIRE id → node ids), which drives the
  "papers with this person" filter.

Group membership in the network (the colours) comes from the data script's member list; update it
when the team changes.

## Preview locally

Only needed for bigger changes (layout, CSS, scripts):

```sh
gem install jekyll            # once
jekyll serve
# open http://localhost:4000/
```

`baseurl` in `_config.yml` is `""` because this repo (`anindasinhagroup.github.io`) is the
organisation's root site. Keep it `""` with a custom domain too.

## Deploy

GitHub Pages is set to Settings → Pages → Deploy from a branch → `main`, `/ (root)`. Every commit
to `main` is published automatically; `_site/` is not committed. A typo in a `.yml` or `.json`
file makes the build fail and the old version stays up; the error shows under the repo's
Actions tab.
