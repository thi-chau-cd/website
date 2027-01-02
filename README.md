# Thi Chau, 3D portfolio

An interactive stage with a cartoon QA engineer in the middle. Every object starts in pale yellow and sky blue and gets its colour when a visitor "tests" it.

Next.js, React Three Fiber (three.js), Drizzle ORM, Turso, Netlify. All 3D models are built in code, so there are no model files or licences to manage.

## Run it

```bash
npm install
cp .env.example .env.local   # uses a local database file
npm run db:migrate
npm run dev
```

## Change it

| What | Where |
| --- | --- |
| All text, jobs, contact details, speech bubbles | `lib/content.ts` |
| Character poses and actions | `components/scene/Character.tsx` |
| Face, hair, glasses | `components/scene/head.tsx` |
| Objects and where they stand (wide and phone layouts) | `components/scene/items.tsx`, `props.tsx` |
| Stage, lights, camera, flying bug | `components/scene/Scene.tsx` |

## Put it online

1. **Turso**: create a database at [turso.tech](https://turso.tech). Copy its URL and an auth token into `.env.local` as `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, then run `npm run db:migrate`.
2. **Netlify**: choose *Add new project*, then *Import from GitHub*, and pick this repository. The build settings are read from `netlify.toml`.
3. In Netlify, add the same two environment variables and deploy again.

Without a database the site still works; the contact form tells visitors to email instead.

## The career subdomain

The CV lives at `/career`. Ticking the clipboard on the stage opens it. To give it its own address you need your own domain:

1. In Netlify, open *Domain management* and add both `yourdomain.com` and `career.yourdomain.com` to this project. Visitors of `career.…` get the career page automatically (see `next.config.mjs`).
2. Add two environment variables and deploy again: `NEXT_PUBLIC_CAREER_URL=https://career.yourdomain.com` and `NEXT_PUBLIC_SITE_URL=https://yourdomain.com`.

The 3D icons are drawn from `components/scene/icons.tsx`. After changing one, run `node scripts/render-icons.mjs`.

Until the end of 15 February 2027 (the tenth day of Tết) she wears an áo dài. The date is in `lib/season.ts`; the outfit is in `components/scene/AoDai.tsx`.

## The clip

`/clip` is a 36 second 3D clip with music: 2024 to 2025, 2025 to 2026, then a narrow escape on the way to 2027. The story is in `components/scene/clipMoves.ts`, counted in beats of the music. With your own domain, add `clip.yourdomain.com` in Netlify the same way as the career subdomain and it opens the clip.

The music is an original piece, written out note by note in `scripts/make-music.mjs`, so you are free to publish it. `node scripts/make-music.mjs` makes `public/clip.mp3`.

`public/clip.mp4` is the same clip as an upright video for phones. After changing the story, film it again with `node scripts/render-clip.mjs`. Both scripts need ffmpeg, and filming takes a while.

## Read your messages

```bash
npm run messages
```

## Test

```bash
npm run build && npm run test:e2e
```
