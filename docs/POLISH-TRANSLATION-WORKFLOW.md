# Polish translation workflow

Status: **prepared, not activated.** Nobody has been invited and no access has
been granted. Ismail decides who the translator is; nothing below happens until
he does.

## Why GitHub and not an editor on the site

The site has no login, user accounts or database. A web editor would need all
three to be secure. A hidden page or a password stored in the browser would not
be secure. So the Polish translator works through GitHub pull requests:

- The repository is public, so the translator needs **no access to it**. They
  fork it and propose changes. Nothing is published until Ismail merges.
- An automatic check (`.github/workflows/polish-translation.yml`) refuses any
  pull request that changes anything except Polish wording.
- No secrets are involved. The check runs read-only and does not deploy.

## What the translator can change

| File | Contents |
| --- | --- |
| `data/i18n/pl/excursions.pl.json` | Excursion and circuit texts (titles, programmes, FAQs) |
| `data/i18n/pl/packages.pl.json` | Package names and summaries |
| `data/i18n/pl/destinations.pl.json` | Town pages |
| `data/i18n/pl/collections.pl.json` | Themed collections |
| `data/i18n/pl/editorial.pl.json` | Editorial and guide texts |
| `data/i18n/pl/media.pl.json` | Image descriptions (alt text) |
| `src/lib/i18n/catalogs/pl.json` | Interface texts without Polish written in the code |
| `i18n/pl-suggestions.md` | Corrections for texts written in the code (applied by a developer) |

The check (`scripts/i18n/polish-check.mjs`) accepts a change only if:

- every changed file is in the list above;
- only existing texts are reworded: no keys added or removed, no numbers changed;
- identifiers, links and image paths (`id`, `slug`, `src`, `href`, …) are unchanged;
- prices, percentages and clock times inside a text are unchanged;
- placeholders such as `{0}`, `{city}` or `{count, plural, …}` are kept;
- HTML tags and links in a text are kept, and no script or event handler is added;
- no text is left empty.

The check and its rules are read from `main`, not from the pull request, so a pull
request cannot loosen the rules it is checked against.

**Limits to know before inviting anyone:**

- Most interface texts (buttons, labels, page copy) are written in the code, not in
  these files. For those the translator writes a line in `i18n/pl-suggestions.md` and a
  developer applies it.
- The check reports a failure, but GitHub blocks the merge only after step 2 below.
- The repository is public. Anyone can already read the commercial documents in `docs/`
  and `data/`. If the translator (or anyone else) must not see them, the repository
  has to become private first, and a fork then needs Read access to all of it.

> **Decision of 21 December 2026.** The translator is not added as a collaborator
> while the repository holds internal prices and documents. Until there is an
> editor with limited access, corrections arrive in a separate document and a
> developer enters them. The setup and the translator steps below wait until then.

## Setup steps for Ismail (once)

1. Give the developer the translator's name and GitHub username, and confirm
   in writing that they may propose Polish changes.
2. Protect `main` in GitHub: Settings → Branches → Add rule for `main` →
   "Require a pull request before merging" and "Require status checks to pass"
   → select **Polish translation check**. This blocks merges that fail the check.
3. In Vercel, keep "Require authorization for fork pull request deployments"
   on (the default). A fork's preview is then built only after Ismail approves.
4. Optional: create the label `polish-translation` (Issues → Labels). Use it
   to run the same check on a pull request made from a branch of this repository.

No collaborator invitation is needed. If the repository is ever made private,
invite the translator with the **Read** role only, never Write or Admin.

## Steps for the translator

1. Sign in to GitHub and open the repository. Press **Fork**.
2. In your fork, open a file from the table, press the pencil icon and edit
   the Polish text between the quotes. Do not change anything to the left of
   a colon, and keep `{…}` placeholders exactly as they are.
3. Press **Commit changes** → **Create a new branch** → **Propose changes** →
   **Create pull request**.
4. Wait for the check. A red cross lists each problem with the file and the
   place. Fix it in the same branch; the check runs again.
5. Ismail reviews the preview and merges. The site updates after the merge.

## Steps for the developer

- Run the check locally: `node scripts/i18n/polish-check.mjs origin/main`.
- Apply lines from `i18n/pl-suggestions.md` to the code, then clear them.
- `scripts/add-djerba-products.mjs` is kept as history. It would overwrite later
  corrections to the Djerba excursions, Polish text included, so it stops unless
  it is given `--overwrite-corrections`. Edit the data files instead.
