<div align="center">

# Global English Lead Intelligence

**Evolving the Conversation** · lead finder for English training

Finds people who say they want to learn English.
It reads their public post · keeps the contact they shared · writes a reply · waits for your approval.

![TypeScript](https://img.shields.io/badge/TypeScript-Node_24-3178C6?logo=typescript&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-42B883?logo=vuedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12_scrapers-3776AB?logo=python&logoColor=white)
![Languages](https://img.shields.io/badge/languages-40-8B5CF6)
![Cost](https://img.shields.io/badge/running_cost-%240-22C55E)

</div>

---

## What it does

> *"I want to speak English who can help me"*
>
> *"Looking for a serious speaking partner. Current level band 6"*
>
> *"please suggest some free and good websites for writing task 1 and task 2 feedback!"*

These are real posts the system found. People write messages like these every day in Facebook groups and on Reddit and X. The system finds them and turns them into leads.

| Step | What happens |
|---|---|
| **Search** | 39 sources in 40 languages run around the clock |
| **Understand** | Real learners are kept. Tutors and academies and job ads are dropped |
| **Collect** | Only the email or WhatsApp number or profile the person posted |
| **Draft** | A reply in the learner's own language |
| **Wait** | Nothing is sent until you approve it |

### Who counts as a lead

Only people who want to learn. Anyone selling English lessons is filtered out.

| Kept as a lead | Dropped |
|---|---|
| "Can anyone suggest how to improve my speaking?" | "Admissions open for our spoken English batch" |
| "I need a partner to practise for IELTS" | Tutor profiles and teacher job ads |
| "Which website checks my writing task 2?" | Marketplace pages such as Superprof and Preply |
| A learner asking in Spanish or Vietnamese or Indonesian | Posts older than one week on social sites |

---

## How it works

```mermaid
flowchart LR
  subgraph Find["Find"]
    A1[Facebook groups<br/>and search]
    A2[Google via SearXNG,<br/>SerpApi, Serper]
    A3[Tavily, Exa, You,<br/>Firecrawl, Jina]
    A4[Bluesky, Mastodon,<br/>Lemmy, HN, Stack Exchange]
    A5[Apify: Facebook,<br/>LinkedIn, X, Instagram]
  end
  subgraph Judge["Judge"]
    B1[Fresh?<br/>7 days social · 14 days web]
    B2[Duplicate?]
    B3[Learner or seller?<br/>40 languages]
  end
  subgraph Act["Act"]
    C1[Contact the person posted]
    C2[Draft in their language]
    C3[You approve]
  end
  A1 & A2 & A3 & A4 & A5 --> B1 --> B2 --> B3 --> C1 --> C2 --> C3
  C3 --> D1[Gmail draft]
  C3 --> D2[WhatsApp link]
  C3 --> D3[Reply on the post]
```

1. **Find.** A scheduler picks the next search phrase for each source and respects every free quota.
2. **Judge.** Each post must be recent and new, and it must ask for English help. Sellers, teachers and job ads are rejected.
3. **Act.** If the person posted an email or number, a draft is written for it. Everything waits in the dashboard for your approval.

---

## The dashboard

Open **http://localhost:4317** after starting. There is no login: it only answers on this computer.

| Tab | What you do there |
|---|---|
| **Overview** | Daily target (250), new leads today, countries and languages |
| **Leads** | Read the original post, confirm it, assign a service, add a contact |
| **WhatsApp** | Approve a message and open it in WhatsApp with one click |
| **Social DMs** | Copy an approved reply and open the original post or profile |
| **Gmail drafts** | Approve emails; they are saved to Gmail Drafts for you to send |
| **Contacted** | History of everyone you reached, with suppression kept |

New leads appear live, without refreshing.

---

## Quick start (Windows)

**You need:** Docker Desktop (Linux containers) and PowerShell.

```powershell
.\scripts\setup.ps1      # creates your private .env.local settings file
.\scripts\start.ps1      # builds, migrates the database and starts everything
```

Then open **http://localhost:4317**.

To find leads continuously, set `DISCOVERY_ENABLED=true` in `.env.local`, keep Docker Desktop running and stop the PC from sleeping. Containers restart on their own.

---

## Sources

| Kind | Sources | Notes |
|---|---|---|
| **Facebook** | Your groups, Facebook search | Uses your own exported login cookies |
| **Google results** | SearXNG (self-hosted), SerpApi, SearchApi, Serper, Firecrawl | Searches `site:facebook.com OR site:reddit.com OR site:x.com` posts |
| **AI search** | Tavily, Exa, You.com, Jina, context.dev | Open-web results within the free tier |
| **Open networks** | Bluesky, Mastodon, Lemmy, Hacker News, Stack Exchange | Free public APIs |
| **Apify** | Facebook, LinkedIn, X and Instagram posts | Spending is spread evenly over the month's free credit |
| **Your own data** | CSV import, manual URL, website enquiries | For leads you already have |

Every paid service must be listed in `CONFIRMED_FREE_SOURCES` before it runs, and each one stops at its free limit. YouTube is excluded.

---

## Drafting replies

| Route | Used for |
|---|---|
| Gemini, Groq, OpenRouter (free tiers) | Natural replies in the learner's language |
| Offline rule writer | Always available; used when AI is busy or not set up |

Choose the order with `AI_PROVIDER_PRIORITY`. Only providers listed in `CONFIRMED_FREE_PROVIDERS` are used.

---

## Rules it always keeps

- **Nothing is sent automatically.** You approve every message and send it yourself.
- **Only contacts the person posted** are used, and each one records where it was found.
- **Suppression wins.** Anyone removed or who asks not to be contacted is never contacted again.
- **Fresh posts only:** 7 days for social posts and 14 days for web pages.
- **Free tiers only.** Each service is capped at its free allowance.
- **Private data stays local.** `.env.local`, cookies and the database are never committed.

---

## Everyday commands

```powershell
.\scripts\start.ps1          # start or update
.\scripts\stop.ps1           # stop everything
.\scripts\diagnose.ps1       # health check
.\scripts\logs.ps1           # follow the logs
.\scripts\backup.ps1         # private database backup
.\scripts\test.ps1           # full test suite in an isolated database
.\scripts\browser-test.ps1   # dashboard tests in Chromium
node scripts/yield.ts        # lead numbers for the last 24 hours
```

`scripts/watch-leads.ps1` shows a Windows notification with the latest lead count every 30 minutes.

---

## Built with

| Layer | Technology |
|---|---|
| API and worker | TypeScript on Node 24, Express 5 |
| Dashboard | Vue 3, Vite, live updates over server-sent events |
| Database | PostgreSQL 17 with additive migrations |
| Scrapers | Python 3.12 sidecar (Facebook, DuckDuckGo, Instagram, Reddit) |
| Search | Self-hosted SearXNG |
| Runtime | Docker Compose |

```
src/        API, worker, source adapters, classifier, contacts, drafts
web/        Vue dashboard
scrapers/   Python scraper sidecar
migrations/ PostgreSQL schema, one numbered file per change
scripts/    Windows operations, reports and test runners
tests/      Node and Chromium tests, all with synthetic data
```

