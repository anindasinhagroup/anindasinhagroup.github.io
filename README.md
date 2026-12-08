# Sinha's Research Group — website

Static site for Prof. Aninda Sinha's group (Centre for High Energy Physics, IISc Bangalore).
Built with Jekyll by GitHub Pages; no plugins, no external scripts or fonts.

## Layout

| Path | What |
| --- | --- |
| `index.html`, `research.html`, `team.html`, `publications.html`, `press.html`, `news.html` | Pages |
| `coffee-chalk-correlators/` | Coffee, Chalk & Correlators index and articles |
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
   Former PhDs/postdocs take an `inspire:` link. Several entries still point to an INSPIRE
   author *search*; replace them with the real profile URL (`https://inspirehep.net/authors/<number>`)
   when known.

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

`_data/publications.json`, `_data/topics.json` and `assets/data/network.json` are generated from
INSPIRE-HEP (author `1019630`) by a data script kept outside this repository; regenerate them
rather than editing by hand. A single new paper can also be added by hand at the top of
`publications.json` (and its authors to `network.json`) following the fields below.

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

```sh
gem install jekyll            # once
jekyll serve --baseurl /anindasinhagroup
# open http://localhost:4000/anindasinhagroup/
```

`baseurl` in `_config.yml` must match the repository name (`/anindasinhagroup` for
`<user>.github.io/anindasinhagroup`). With a custom domain, set it to `""`.

## Deploy

Push to the default branch and enable GitHub Pages (Settings → Pages → Deploy from a branch,
root folder). GitHub builds the site; `_site/` is not committed.
