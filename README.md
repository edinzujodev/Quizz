# QuizzCo

A Jeopardy-style picture quiz for two teams. Hosts build quizzes from reusable sets of five
questions (100–500 points), and play them on a shared screen. Built with Vue 3, Vite and Supabase.

<!-- Add a screenshot: save it as docs/screenshot.png and uncomment the next line. -->
<!-- ![QuizzCo game board](docs/screenshot.png) -->

## Features

- Game board with team names, scores, an optional answer timer, a 2× points power-up and a winner screen
- Game progress is saved in the browser, so a refresh does not lose the board
- Keyboard shortcuts: `Space` reveal, `1` / `2` mark a team, `3` or `W` wrong, `Esc` close
- Editors submit question sets (with image upload) for review; super admins approve or reject them with a reason
- Quizzes can be created, edited (add or remove sets), renamed and deleted by their owner

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run these files in order:
   1. `supabase/migrations/001_schema.sql` (tables, roles, row level security)
   2. `supabase/migrations/002_functions_storage.sql` (save functions, quiz view, image bucket)
   3. `supabase/seed.sql` (optional demo sets and quiz)
3. Copy `.env.example` to `.env` and fill in your project URL and anon key
   (Project settings → API).
4. Install and run:

   ```sh
   npm install
   npm run dev
   ```

5. Sign up in the app, then make yourself super admin by running this once in the SQL editor:

   ```sql
   UPDATE profiles SET role = 'super_admin'
     WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
   ```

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

The app uses history-mode routing, so the host must serve `index.html` for every URL.
Config is included for both common hosts:

- Netlify: `public/_redirects`
- Vercel: `vercel.json`

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment variables.

## Roles

| Role        | Can do                                                                         |
| ----------- | ------------------------------------------------------------------------------ |
| Editor      | Submit sets (pending), edit them while pending or rejected, manage own quizzes |
| Super admin | Everything above, plus approve or reject sets and manage all sets and quizzes  |

These rules are enforced by row level security in `001_schema.sql`, not just by the UI.
