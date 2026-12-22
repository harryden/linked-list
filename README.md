# Linked List

Event check-in app with QR codes and LinkedIn. Attendees can see who else has checked in.

[thelinkedlist.xyz](https://thelinkedlist.xyz)

## Tech Stack

- React, Vite, TypeScript
- Tailwind CSS, Radix UI
- Supabase (PostgreSQL, Realtime, Edge Functions)
- Resend
- Vitest, Playwright

## Setup

```bash
git clone https://github.com/harryden/linked-list.git
cd linked-list
npm install
cp .env.example .env
npm run dev
```

Port: `8080`

For local Supabase + OAuth development (no remote dependency), see [DEV.md](DEV.md).
