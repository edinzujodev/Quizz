# QuizzCo

A Jeopardy-style picture quiz for two to four teams. Hosts build quizzes from reusable sets of five
questions (100–500 points), and play them on a shared screen. Built with Vue 3, Vite and Neon (Postgres, Auth, Data API and Object Storage).

<!-- Add a screenshot: save it as docs/screenshot.png and uncomment the next line. -->
<!-- ![QuizzCo game board](docs/screenshot.png) -->

## Features

- Two to four teams take turns; the board shows who plays now and who is next
- Game board in English or Bosnian with team names, scores, an optional answer timer and a winner screen
- Seven power-ups per team, each usable once: double points, first letter, swap, second chance, together, pass it on and steal
- Hidden surprises in new places every game: three golden questions, two bombs and three blurry pictures
- Game progress is saved in the browser, so a refresh does not lose the board
- Keyboard shortcuts: `Space` reveal, `1` correct, `2` or `W` wrong, `Esc` close
- Editors submit question sets (with image upload) for review; super admins approve or reject them with a reason
- Quizzes can be created, edited (add or remove sets), renamed and deleted by their owner

## Setup

1. Create a Vercel project for this repo and add a Neon database with Auth enabled:

   ```sh
   vercel link
   vercel integration add neon --meta region=fra1 --meta auth=true
   ```

2. Turn on the Data API and create the public image bucket:

   ```sh
   npx neon login
   npx neon data-api create --database neondb --auth-provider neon_auth
   npx neon buckets create question-images --access-level public_read
   ```

3. Add `VITE_NEON_DATA_API_URL` to the Vercel project, with the same value as `NEON_DATA_API_URL`.
4. In the Neon SQL editor, run these files in order:
   1. `db/migrations/001_schema.sql` (tables, roles, row level security)
   2. `db/migrations/002_functions_grants.sql` (save functions, quiz view, API access)
   3. `db/seed.sql` (optional demo sets and quiz)
5. Install and run. Use `vercel dev` instead of `npm run dev` to test image uploads locally,
   because they need the function in `api/`.

   ```sh
   npm install
   vercel env pull .env.local
   npm run dev
   ```

6. Sign up in the app, then make yourself super admin by running this once in the SQL editor:

   ```sql
   INSERT INTO profiles (id, role)
     SELECT id, 'super_admin' FROM neon_auth."user" WHERE email = 'you@example.com'
     ON CONFLICT (id) DO UPDATE SET role = 'super_admin';
   ```

## Generating quizzes with Claude

When you run the app locally, super admins get a **Generate Quiz** page. Choose a theme, adjust the
suggested categories, and it fills a whole board with picture questions to review before saving. The
set editor has a **Generate with Claude** box that does the same for one set.

It uses the [Claude Code](https://claude.com/claude-code) command with your own login, so `claude`
must be installed and signed in on your computer. The live site does not include this feature.

Pictures come from Wikipedia, Steam and iTunes. To also get film and series scenes, add a free
[TMDB](https://www.themoviedb.org/settings/api) key to `.env.local` as `TMDB_API_KEY`. Many of these
pictures are copyrighted, so check the terms of each source before using them publicly.

## Scripts

| Command                        | What it does                  |
| ------------------------------ | ----------------------------- |
| `npm run dev`                  | Start the dev server          |
| `npm run build`                | Production build into `dist/` |
| `npm test`                     | Run the Vitest tests          |
| `npm run lint`                 | Run ESLint                    |
| `npm run format`               | Format with Prettier          |
| `node scripts/build-logos.mjs` | Regenerate the seed logos     |

## Deploying

Run `vercel --prod`, then allow the site's address to use sign-in:

```sh
npx neon neon-auth domain add https://your-site.vercel.app
```

`vercel.json` serves `index.html` for every page URL. Image uploads use a Vercel Function, so
another host would need its own version of `api/upload-url.js`.

## Roles

| Role        | Can do                                                                         |
| ----------- | ------------------------------------------------------------------------------ |
| Editor      | Submit sets (pending), edit them while pending or rejected, manage own quizzes |
| Super admin | Everything above, plus approve or reject sets and manage all sets and quizzes  |

These rules are enforced by row level security in `001_schema.sql`, not just by the UI.
