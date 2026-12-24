# OneMeeting

[![CI](https://github.com/Mahlodi03/brd-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/Mahlodi03/brd-agent/actions/workflows/ci.yml)

Turn a requirements meeting transcript into a draft Business Requirements Document, plus one follow-up message per stakeholder, so the gaps get closed without another meeting.

## What it does

- Extracts requirements, business rules, constraints, scope, stakeholders and assumptions from a transcript
- Prioritises with MoSCoW and adds acceptance criteria where the meeting gave them
- Flags vague wording, missing detail and stakeholder conflicts
- Groups open questions by stakeholder with a ready-to-send message
- Verifies that every requirement's source quote really appears in the transcript (guards against invented requirements)
- Exports the BRD as PDF, Word (.docx) or Markdown, with a traceability matrix
- Gives each stakeholder a personal answer link and a pre-filled email with their questions
- Reads pasted email replies and matches each part to the right question
- Merges answers into a new BRD version with a "what changed" summary
- Saves every BRD and its version history
- Lets the BA edit the BRD by hand; every save becomes a new version with a list of what changed
- Transcribes uploaded meeting recordings (MP3, M4A, WAV, MP4) with Gemini before drafting


## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| AI | Google Gemini (free tier) or Claude API, both returning structured JSON |

## Run it

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173 and click **Try sample meeting**.

Without an API key in `server/.env` the app runs in demo mode and returns a prepared BRD for the sample meeting.

To analyse your own transcripts, choose a provider in `server/.env`:

| Provider | Settings | Key from |
| --- | --- | --- |
| Gemini (free tier) | `AI_PROVIDER=gemini` and `GEMINI_API_KEY=...` | https://aistudio.google.com |
| Claude (paid) | `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY=...` | https://console.anthropic.com |

Restart the server after editing `.env`.

## Project structure

```
server/src
  index.ts      Express API routes
  projects.ts   Project lifecycle: create, answers, replies, merge
  store.ts      Saves projects to MongoDB, or server/data/projects.json locally
  auth.ts       Sessions, sign-in, sign-up and demo access
  users.ts      Accounts, password hashing and invite codes
  db.ts         MongoDB or file storage for projects, users and invites
  edits.ts      Applies hand edits and lists the changes
  transcribe.ts Turns meeting recordings into transcripts with Gemini
  exports/      PDF and Word generation
  agent.ts      Picks the provider (Gemini, Claude or demo)
  providers/    gemini.ts and claude.ts
  schema.ts     JSON schema the model must fill
  prompt.ts     Business analyst system prompt
  verify.ts     Checks each source quote against the transcript
  demo.ts       Demo-mode output for the sample meeting
  types.ts      Shared types
client/src
  App.tsx
  components/   TranscriptInput, BrdView, BrdEditor, RequirementsTable, ClarifyPanel, AnswerPage, SignIn, Invites
server/tests    Unit and API tests (node:test)
server/evals    Sample meetings and the accuracy scorer
  lib/          API client and Markdown export
sample/transcript.txt
```

## Testing

```bash
cd server
npm test          # unit and API tests
npm run eval      # scores the live AI on three sample meetings
```

`npm test` covers quote verification, editing, merging, accounts, privacy between users, answer links and exports. It runs on every push through GitHub Actions.

`npm run eval` drafts a BRD for each meeting in `server/evals/cases` with your configured AI and checks it against the requirements, conflicts and out-of-scope items a good BRD must contain. A meeting passes when at least 80% of expected requirements are found, 90% of quotes are verified, half the conflicts are caught, and nothing out of scope is listed as a requirement. Results are saved to `server/evals/results`. Run `npm run eval clinic` to test one meeting.

## Deploy (free)

The app deploys as one Render web service: Express serves the API and the built React app.

1. Create a free MongoDB Atlas cluster, a database user, and allow access from `0.0.0.0/0`. Copy the connection string.
2. On Render choose **New → Blueprint**, pick this repo, and fill in `GEMINI_API_KEY`, `MONGODB_URI` and `APP_PASSWORD`.

`APP_PASSWORD` is the owner code. Create the first account with it as the invite code to become the admin, then invite others from **Invite people**. Each person sees only their own BRDs. Visitors can click **Try the demo** for a private sample workspace that never calls the AI and deletes itself after 24 hours. Stakeholder answer links stay public.

Locally, leave `MONGODB_URI` and `APP_PASSWORD` empty to use file storage with no sign-in.

## Answer links

Answer links point at the address the app runs on. On `localhost` they only open on your own computer; once deployed, they work for anyone.

## Roadmap

1. **MVP** – transcript → draft BRD + open questions ✅
2. **Async loop** – answer links, email replies, merge answers into new BRD versions ✅
3. **Quality** – conflict tracking, version history, section sign-off
4. **Integrate** – meeting recordings (Whisper + diarization), Jira export
