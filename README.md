# BRD Agent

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
  store.ts      Saves projects to server/data/projects.json
  agent.ts      Picks the provider (Gemini, Claude or demo)
  providers/    gemini.ts and claude.ts
  schema.ts     JSON schema the model must fill
  prompt.ts     Business analyst system prompt
  verify.ts     Checks each source quote against the transcript
  demo.ts       Demo-mode output for the sample meeting
  types.ts      Shared types
client/src
  App.tsx
  components/   TranscriptInput, BrdView, RequirementsTable, ClarifyPanel, AnswerPage, RecentProjects
  lib/          API client and Markdown export
sample/transcript.txt
```

## Answer links

Answer links point at the address the app runs on. While it runs on `localhost`, they only open on your own computer, which is fine for demos. To send them to real stakeholders, deploy the app to a public URL.

## Roadmap

1. **MVP** – transcript → draft BRD + open questions ✅
2. **Async loop** – answer links, email replies, merge answers into new BRD versions ✅
3. **Quality** – conflict tracking, version history, section sign-off
4. **Integrate** – meeting recordings (Whisper + diarization), Jira export
