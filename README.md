# College-Town Home Sales: findings and explorer

A public website that answers ten questions about 35,442 home sales near 11 university campuses, and lets visitors explore the sales themselves.

**Live site:** https://yifan0071.github.io/campustown-home-sales-final/

## What the site answers

- **Q1 to Q6** use the full dataset, with the price rule applied (sales from $10,000 to $5,000,000, inclusive):
  - Q1: which city has the highest median sale price;
  - Q2: which city's mean sale price is furthest above its median;
  - Q3: which cities change rank when sales outside the price range are removed;
  - Q4: how the median sale price changed by campus area from 2024 to 2025;
  - Q5: the median days on market by campus area;
  - Q6: annual property tax as a percent of sale price, by campus area.
- **Q7 to Q10** are interactive. Each has its own inputs: bedroom count (Q7), price range (Q8), city and year (Q9), and campus area, budget and bedrooms (Q10). The answers and charts update as the inputs change.
- **Explore sales** has filters for campus area, city, year, bedrooms, basement, price and living area. It shows the median price and number of matching sales, a sortable city table, a map of cities, and a side-by-side comparison of two places. Filter settings are saved in the page address, so a copied link shows the same view.
- **Insights** explains how blank list dates change days on market, with a table for every city.

Light and dark modes are available, and the layout works on phones.

## How it was built

- Plain HTML, CSS and JavaScript, with no build step. Charts use Chart.js, the map uses Leaflet with OpenStreetMap tiles, and the fonts are Source Serif 4 and Inter from Google Fonts.
- Every number on the site is computed in the browser from `data/college_town_home_sales.csv`. Nothing is typed in by hand.
- The site was built with Claude Code, running locally, using the Haiku 5.5 model. Work was done in rounds, one commit per round, and each change was checked on the live site.
- Several answers were checked against a separate Python calculation of the same rules.

## Data notes

- **Price rule.** Q1, Q4, Q5, Q6, the explorer and the comparison use sales with a sale price from $10,000 to $5,000,000, inclusive. Q2 and the all-rows ranking in Q3 use every row, as the questions ask. Q9 uses every row with a sale date.
- **Days on market** is the number of days from list date to contract date. Rows with a blank list date or contract date are left out. A blank is not treated as zero, as the data description sheet explains.
- **Cities** are a city and state together, for example "Champaign, IL". **Campus areas** are the `university` column.
- **Duplicate addresses** are kept. Each sale is identified by `listing_id`, because several units in one building can share a street address.
- **Living area** of 0 is treated as missing. A blank basement value is shown as "Unknown".
- Medians are used unless a question asks for a mean. When two places tie, all of them are reported.

The data is as collected in March 2026 and has not been checked against county records. See `docs/data_description_sheet.md` for the columns and known problems.

## Repository contents

| Path | What it is |
|---|---|
| `index.html` | The page: all sections, controls and charts |
| `css/style.css` | Layout, palette, and light and dark themes |
| `js/analysis.js` | Loads the data and answers Q1 to Q6 |
| `js/interactive.js` | Q7 to Q10 |
| `js/filters.js`, `js/explore.js` | Explore filters and key numbers |
| `js/results.js`, `js/map.js` | The city table, comparison and map |
| `js/insights.js` | The blank-date table in Insights |
| `js/theme.js` | Light and dark mode |
| `data/` | The dataset, in five formats. Only the CSV is used by the site. |
| `docs/data_description_sheet.md` | What every column means, and known data problems |
| `AGENTS.md` | Project instructions for the coding agent |
| `AGENT_LOG.md` | Record of work with the coding agent |
| `.github/workflows/pages.yml` | Publishes the site to GitHub Pages on each push to `main` |

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
