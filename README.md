# BRD Agent

Turn a requirements meeting transcript into a draft Business Requirements Document, plus one follow-up message per stakeholder, so the gaps get closed without another meeting.

## What it does (Phase 1 – MVP)

- Extracts requirements, business rules, constraints, scope, stakeholders and assumptions from a transcript
- Prioritises with MoSCoW and adds acceptance criteria where the meeting gave them
- Flags vague wording, missing detail and stakeholder conflicts
- Groups open questions by stakeholder with a ready-to-send message
- Verifies that every requirement's source quote really appears in the transcript (guards against invented requirements)
- Exports the BRD as Markdown with a traceability matrix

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
  index.ts      Express API: POST /api/analyze, GET /api/health
  agent.ts      Picks the provider (Gemini, Claude or demo)
  providers/    gemini.ts and claude.ts
  schema.ts     JSON schema the model must fill
  prompt.ts     Business analyst system prompt
  verify.ts     Checks each source quote against the transcript
  demo.ts       Demo-mode output for the sample meeting
  types.ts      Shared types
client/src
  App.tsx
  components/   TranscriptInput, BrdView, RequirementsTable, QuestionsPanel
  lib/          API client and Markdown export
sample/transcript.txt
```

## Roadmap

1. **MVP** – transcript → draft BRD + open questions ✅
2. **Async loop** – send questions by email/Slack, merge answers back into the BRD
3. **Quality** – conflict tracking, version history, section sign-off
4. **Integrate** – meeting recordings (Whisper + diarization), Jira export
