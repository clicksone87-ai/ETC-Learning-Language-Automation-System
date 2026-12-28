<div align="center">

# Global English Lead Intelligence

**Evolving the Conversation** · lead finder for English trainings and learners

Finds people who say they want to learn English.
It checks recent public requests, records available contact evidence and prepares replies for a person to send.

![TypeScript](https://img.shields.io/badge/TypeScript-Node_24-3178C6?logo=typescript&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-42B883?logo=vuedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12_scrapers-3776AB?logo=python&logoColor=white)
![Languages](https://img.shields.io/badge/languages-77-8B5CF6)
![Cost](https://img.shields.io/badge/running_cost-%240-22C55E)

</div>

---

## What it does

> *"I want to speak English who can help me"*
>
> *"Looking for a serious speaking partner. Current level band 6"*
>
> *"please suggest some free and good websites for writing task 1 and task 2 feedback!"*

These examples illustrate learner interest. A match still needs review before it counts as a confirmed buyer.

| Step | What happens |
|---|---|
| **Search** | The scheduler rotates searches across 77 languages, covering the main language of every country, while the host is awake. Languages that find nothing for two weeks are searched less often. Availability depends on access, quotas and provider health. |
| **Understand** | Match learner, guardian and team requests while filtering offers, recruitment and unrelated subjects |
| **Collect** | Keep contact evidence separate from consent. A profile alone requires review. |
| **Draft** | Choose an approved reply for the learner’s language, goal and channel. Check contact evidence and opt-outs before saving. Eligible email goes to Gmail Drafts when connected. Post and WhatsApp replies stay in the dashboard. |
| **Wait** | Nothing is sent. You open Gmail and press Send yourself |

### Who counts as a lead

The classifier looks for a request for lessons, practice, exam preparation or help with an English question. A parent may ask for a child, and a team may request training. Peer exchange and grammar questions can indicate interest without demonstrating purchase intent.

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
    C1[Keep the posted contact<br/>or reply on the post]
    C2[Choose a localized reply<br/>for the learner’s goal]
    C3[Check permission and approval]
  end
  A1 & A2 & A3 & A4 & A5 --> B1 --> B2 --> B3 --> C1 --> C2 --> C3
  C3 --> D1[Gmail draft]
  C3 --> D2[WhatsApp link]
  C3 --> D3[Reply on the post]
```

1. **Find** eligible queries using configured free allowances and provider cooldowns. Capped search routes recalculate their pace after downtime.
2. **Judge** each request against the freshness and duplicate rules. Social posts expire after 7 days, web pages after 14. Certain searches filtered to the past week may retain undated results for 7 days from discovery. An invalid or future date fails the check.
3. **Prepare** a draft only for an eligible channel and service. With `AUTO_APPROVE_DRAFTS=true`, eligible drafts can be approved automatically. Otherwise review them in the dashboard. Sending stays manual in either mode.

---

## The dashboard

Open **http://localhost:4317** after starting. There is no login because it only answers on this computer. New leads appear live without a refresh.

| Tab | What you do there |
|---|---|
| **Overview** | See the daily target of 250 and today's new leads by country and language |
| **Leads** | Read the original post · confirm it · pick a service · add a contact |
| **WhatsApp** | Approve a message and open it in WhatsApp with one click |
| **Social DMs** | Copy an approved reply and open the original post or profile |
| **Gmail drafts** | Review eligible email contacts and check whether each draft reached Gmail |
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
| `FACEBOOK_COOKIES` and `FACEBOOK_GROUPS` | Your cookie file name and the public groups to read. Apify reads them six at a time |
| `CONFIRMED_FREE_SOURCES` | Allowlist for search providers that need free-tier confirmation. Public feeds have separate access settings. |
| `CONFIRMED_FREE_PROVIDERS` | The AI services allowed to write drafts |
| `AI_PROVIDER_PRIORITY` | The order in which AI services are tried |
| `APIFY_BUDGET_USD` | The monthly Apify limit. Default is 4.5 |
| `APIFY_PACING` | `false` spends the Apify budget as fast as the actors find posts. The monthly limit still holds |
| `GMAIL_USER` and `GMAIL_APP_PASSWORD` | The Gmail account that receives the drafts |
| `AUTO_APPROVE_DRAFTS` | Approves drafts on their own so every email draft reaches Gmail Drafts without a click |
| `AI_WRITER_REQUIRED` | Holds a draft for up to 12 hours while every AI model is busy instead of using template copy |
| `GEMINI_MODEL` and `GROQ_MODEL` | One model or a list. Each model has its own free quota and the next one answers when one is used up |

---

## Sources

| Kind | Sources | How it searches |
|---|---|---|
| **Facebook** | Your groups · Facebook search | Uses your own exported cookies |
| **Google results** | SearXNG · SerpApi · SearchApi · Serper · Firecrawl | Looks for posts on Facebook and Reddit and X. Serper stops at its 2500 free searches |
| **AI search** | Tavily · Exa · You.com · Jina · context.dev | Tavily reads only Facebook group posts. The others read the open web inside the free tier |
| **Open networks** | Bluesky · Mastodon · Lemmy · Hacker News · Stack Exchange | Read public feeds, including recent English Language Learners questions. Observe API backoff. |
| **Procurement** | Tenders Electronic Daily (TED) | Look back 7 days for open competitions. Keep English training requests up to 14 days from publication or the earliest submission deadline, whichever comes first. |
| **Apify** | Facebook posts · Facebook groups · Reddit learner communities · Reddit search | Reddit search looks for learners' own words in 12 languages and for speaking or study partners. A batch that reads 40 posts without a lead runs a quarter as often. Spending is spread over the month's free credit unless `APIFY_PACING` is false |
| **Your own data** | CSV import · manual URL · website enquiries | For leads you already have |

Supported web engines alternate broader searches with Facebook group searches. A direct Facebook session is separate from search engine results. WordReference stays disabled. YouTube is excluded.

Treat forum questions and tender notices as leads for review. Use only the stated submission channel. A single identifiable TED buyer email can be reviewed, and email addresses embedded in tender prose do not receive permission.

---

## Drafting replies

| Route | Used for |
|---|---|
| Gemini · Groq · OpenRouter free tiers | An optional review checks redacted public excerpts for learner intent. The separate writing step selects from approved localized replies without receiving the original post. |
| Offline rule writer | Approved wording for all 77 languages. Available offline. If a cloud writer is required and configured, the worker retries for up to 12 hours before using this fallback. |

---

## Rules it always keeps

- **Manual sending.** Gmail Drafts holds only email drafts and each one is addressed to the learner. Post and WhatsApp replies stay in the dashboard where you copy them and open the post or chat. Mailbox checks distinguish drafts still present, possible matches in Sent and missing drafts. A Sent match prevents a duplicate save. Check Sent yourself before marking a contact. Cleanup targets withdrawn drafts by their application message ID. Sending stays manual.
- **Contact review.** Keep permission evidence for each channel. Ignore contact details in comments or disconnected search fragments. For child lessons, verify the adult parent or guardian and their permission. A minor’s own post cannot authorize a draft.
- **Opt-outs.** Suppressed contacts stay blocked, including recognized aliases of the same profile. A grant on one request does not grant permission on another.
- **Fresh posts only.** Up to 7 days for social posts and 14 days for web pages.
- **Free tiers only.** Configure free allowances and check the provider account before enabling a route. Keep paid usage disabled at the provider.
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
