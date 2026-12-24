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
| **Draft** | AI writes a reply in the learner's own language and emails go straight to Gmail Drafts |
| **Wait** | Nothing is sent. You open Gmail and press Send yourself |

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
  subgraph Find["1 · Find"]
    A1[Facebook groups<br/>and search]
    A2[Google through SearXNG<br/>SerpApi · Serper]
    A3[Tavily · Exa · You<br/>Firecrawl · Jina]
    A4[Bluesky · Mastodon<br/>Lemmy · Stack Exchange]
    A5[Apify<br/>Facebook · LinkedIn · X]
  end
  subgraph Judge["2 · Judge"]
    B1[Is it recent?]
    B2[Is it new?]
    B3[Learner or seller?]
  end
  subgraph Act["3 · Act"]
    C1[Keep the posted contact]
    C2[Draft in their language]
    C3[You approve]
  end
  A1 & A2 & A3 & A4 & A5 --> B1 --> B2 --> B3 --> C1 --> C2 --> C3
  C3 --> D1[Gmail draft]
  C3 --> D2[WhatsApp link]
  C3 --> D3[Reply on the post]
```

1. **Find.** A scheduler picks the next search phrase for each source. It stays inside every free quota.
2. **Judge.** A post must be recent and new and must ask for English help. Social posts can be up to 7 days old. Web pages can be up to 14 days old.
3. **Act.** When the person posted an email or number a draft is written for it. Every draft waits in the dashboard for you.

---

## The dashboard

Open **http://localhost:4317** after starting. There is no login because it only answers on this computer. New leads appear live without a refresh.

| Tab | What you do there |
|---|---|
| **Overview** | See the daily target of 250 and today's new leads by country and language |
| **Leads** | Read the original post · confirm it · pick a service · add a contact |
| **WhatsApp** | Approve a message and open it in WhatsApp with one click |
| **Social DMs** | Copy an approved reply and open the original post or profile |
| **Gmail drafts** | See every email the system saved to your Gmail Drafts |
| **Contacted** | See everyone you reached. People who opted out stay blocked |

---

## Quick start on Windows

**You need** Docker Desktop with Linux containers and PowerShell.

1. Create your private settings file.
   ```powershell
   .\scripts\setup.ps1
   ```
2. Export your Facebook cookies as JSON and save the file in the `secrets` folder. Put its file name in `FACEBOOK_COOKIES` in `.env.local`. Git ignores this folder.
3. Turn on searching by setting `DISCOVERY_ENABLED=true` in `.env.local`.
4. Build and start everything.
   ```powershell
   .\scripts\start.ps1
   ```
5. Open **http://localhost:4317**.

Keep Docker Desktop running and stop the PC from sleeping. The containers restart on their own.

### Main settings in `.env.local`

| Setting | What it controls |
|---|---|
| `DISCOVERY_ENABLED` | Turns lead searching on or off |
| `FACEBOOK_COOKIES` and `FACEBOOK_GROUPS` | Your cookie file name and the groups to read |
| `CONFIRMED_FREE_SOURCES` | The search services allowed to run. A service not listed here never runs |
| `CONFIRMED_FREE_PROVIDERS` | The AI services allowed to write drafts |
| `AI_PROVIDER_PRIORITY` | The order in which AI services are tried |
| `APIFY_BUDGET_USD` | The monthly Apify limit. Default is 4.5 |
| `GMAIL_USER` and `GMAIL_APP_PASSWORD` | The Gmail account that receives the drafts |
| `AUTO_APPROVE_DRAFTS` | Approves AI drafts on their own so emails reach Gmail Drafts without a click |

---

## Sources

| Kind | Sources | How it searches |
|---|---|---|
| **Facebook** | Your groups · Facebook search | Uses your own exported cookies |
| **Google results** | SearXNG · SerpApi · SearchApi · Serper · Firecrawl | Looks for posts on Facebook and Reddit and X |
| **AI search** | Tavily · Exa · You.com · Jina · context.dev | Open web results inside the free tier |
| **Open networks** | Bluesky · Mastodon · Lemmy · Hacker News · Stack Exchange | Free public APIs |
| **Apify** | Facebook · LinkedIn · X · Instagram posts | Spending is spread over the month's free credit |
| **Your own data** | CSV import · manual URL · website enquiries | For leads you already have |

A paid service runs only when it is listed in `CONFIRMED_FREE_SOURCES`. Each one stops at its free limit. YouTube is not used.

---

## Drafting replies

| Route | Used for |
|---|---|
| Gemini · Groq · OpenRouter free tiers | Natural replies in the learner's language |
| Offline rule writer | Always ready. Used when AI is busy or not set up |

---

## Rules it always keeps

- **Nothing is sent automatically.** Drafts are approved on their own but you always press Send yourself.
- **Only posted contacts.** Each contact records the post it came from.
- **Opt-outs win.** A person who asked not to be contacted is never contacted again.
- **Fresh posts only.** Up to 7 days for social posts and 14 days for web pages.
- **Free tiers only.** Every service is capped at its free allowance.
- **Private data stays local.** `.env.local` and cookies and the database are never committed.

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
| API and worker | TypeScript on Node 24 with Express 5 |
| Dashboard | Vue 3 and Vite with live updates over server-sent events |
| Database | PostgreSQL 17 with additive migrations |
| Scrapers | Python 3.12 sidecar for Facebook · DuckDuckGo · Instagram · Reddit |
| Search | Self-hosted SearXNG |
| Runtime | Docker Compose |

```
src/         API · worker · source adapters · classifier · contacts · drafts
web/         Vue dashboard
scrapers/    Python scraper sidecar
migrations/  PostgreSQL schema with one numbered file per change
scripts/     Windows operations · reports · test runners
tests/       Node and Chromium tests with synthetic data only
```
