# Malaka Sandakal: portfolio

A static [Astro](https://astro.build) site with its content in [Sanity](https://www.sanity.io), a hosted headless CMS.

- `src/`: the website. It reads published content from Sanity when it is built.
- `src/scripts/`: the two cursors.
  - `world.ts`: loose letters that can be held, thrown and knocked about.
  - `agent.ts`: the second cursor. It tidies titles, does jobs and drags pages in.
  - `home.ts`, `jobs.ts`: the jobs on each page. To add one, add a `Tool` with a name, a button label and a `run` function.
  - `portrait.ts`: the cut-out that looks around and gives a little when pushed.
  - `main.ts`: sets up each page and runs the animation loop.
- `art/`: the original portrait, and `trace.py`, which turns it into the flat shapes in `src/art/` and the favicon. After changing the picture, run `python3 art/trace.py` (needs Pillow and numpy). The regions in it are set for this picture, so a different one needs new coordinates. `public/share.png` and the PNG icons are made separately.
- `src/styles/global.css`: colours, type and the loose titles.
- `studio/`: Sanity Studio, the dashboard for editing content.

Needs Node 22.23.4 or newer (`nvm use` picks it up from `.nvmrc`).

## First-time setup

```sh
nvm use
npm install
cd studio
npm install
npx sanity login
npx sanity projects create "Portfolio" --dataset production --dataset-visibility public
```

Put the project ID it prints into `studio/project.ts`. Then, still in `studio/`:

```sh
npm run seed     # import the starting content
npm run deploy   # publish the dashboard to https://<studioHost>.sanity.studio
```

`npm run update` then adds the newer projects and text in `seed/latest.ts`, and publishes them. See "Update content from the code" below.

If the `studioHost` name is taken, change it in `studio/project.ts`.

A public dataset means anyone can read *published* content through Sanity's API, the same content the website shows. Drafts stay private.

## Contact form

The form on the contact page is sent by [Web3Forms](https://web3forms.com), which emails it to the address its access key was created with. Copy `.env.example` to `.env` and put the key in it. The key ends up in the built page, which is how Web3Forms is meant to work: all it can do is send messages to that address.

Without a key, the form opens the visitor's email app instead.

## Run it locally

```sh
npm run dev               # website, http://localhost:4321
cd studio && npm run dev  # dashboard, http://localhost:3333
```

After publishing, refresh the local website twice to see the change: it answers from its last copy while it fetches a new one.

## Edit content

| In the dashboard | What it controls |
| --- | --- |
| Projects | The project list and project pages. A project gets its own page once it has a write-up. "Home page piece" names one of the three working pieces on the home page after a project. "AI work" lets the agent sort it to the top. |
| Work experience | Work section and timeline bars |
| Education | Education section and timeline diamonds |
| Skills | Skills section |
| Profile & contact | Headline, intro, contact details, clock time zone, availability, search text |
| Section text | Section headings and intros |

### Update content from the code

For bigger changes, edit `studio/seed/latest.ts`, then in `studio/`. The `order` list at the top of it sets the order of the projects.

```sh
npm run update:check   # lists what would change, and changes nothing
npm run update         # publishes it
```

It can be run again at any time. Fields edited in the dashboard since the last run on this computer are kept, and the versions it replaces are saved in `studio/seed/backups/`. To give a project a cover, put a 1600×1000 screenshot in `studio/seed/`, named after its page address, such as `vertext.png`.

To add a field, add it in `studio/schemas/`, then to the query and type in `src/lib/content.ts`.

## Deploy the website

`npm run build` writes a static site to `dist/`, which any static host can serve (Netlify, Vercel, Cloudflare Pages). Set the `SITE_URL` environment variable to your address, for example `https://example.com`, to add canonical links, and `PUBLIC_WEB3FORMS_KEY` to make the contact form send.

To update the live site whenever you press Publish:

1. In your host's settings, create a deploy hook (Netlify calls it a build hook) and copy its URL.
2. At [sanity.io/manage](https://www.sanity.io/manage), open the project, go to API, then Webhooks, and create one with that URL. Set it to trigger on create, update and delete, for the `production` dataset, with drafts left off.

Treat the hook URL as a secret: anyone who has it can trigger builds.
