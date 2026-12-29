# Vedant Handa — Portfolio Website

Minimal Swiss-editorial personal portfolio inspired by [harshpreet.com](https://www.harshpreet.com/), built with React, Vite, and Recharts. Every project, link, GitHub metric, and competitive programming stat is fetched live from your public profiles (`VedantHanda771`, `anonymus771`, `vedanthanda`).

## Views

- **Home (`/`)** — Single-screen editorial poster with live Chandigarh (IST) clock, asymmetric info strip, monumental `Syne` wordmark (`VEDANT HANDA`), ambient tonal wash, film grain, and a floating theme switcher.
- **Work (`#/work`)** — Two-column stack/highlights index alongside `01–08` numbered real projects with live demo and GitHub source links.
- **Activity (`#/activity`)** — Theme-aware live developer stats:
  - **GitHub**: Contribution heatmap (`Last 3M` + year switcher), Recharts activity radar, pull requests, and language breakdown.
  - **LeetCode (`@anonymus771`)**: Total solved (`501+`), Easy/Medium/Hard bar, contest rating, and earned badges.
  - **Codeforces (`@vedanthanda`)**: Current & peak rating, rank, solved count, and rated contests.
- **About (`#/about`)** — Profile overview, coding links, and one-click GitHub URL copy.

## Themes

Click the bottom-right frosted pill to switch between **Monochrome** *(default)*, **Archive**, **Sand**, **Noir**, **Paper**, and **Terminal**.

## Run Locally

```bash
npm install
npm run dev
```

## Deploy to Vercel (Recommended — Free & Zero Config)

This project includes Vercel Serverless Functions under `api/` so GitHub, LeetCode, and Codeforces proxies work automatically in production without exposing any tokens.

1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new), import your GitHub repository, and click **Deploy** (Vite is auto-detected).
3. *(Optional)* In **Vercel Project Settings → Environment Variables**, add `GITHUB_TOKEN` (no `VITE_` prefix) for higher GitHub GraphQL rate limits and private contribution counts.
