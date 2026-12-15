# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-12-14: Round 1, Q1 to Q6 with charts

- **Asked:** "同意" (approving the plan the agent wrote first, as AGENTS.md requires for large changes).
- **Agent produced:** `index.html`, `js/analysis.js` and `css/style.css`. The page computes Q1 to Q6 in the browser from the CSV, with a bar chart, scatter chart and line chart, and a Data and methods section. Commit `a01afd2`.
- **Checked or changed:** I compared the page's answers with a separate Python calculation: Davis, CA at $889,000 for Q1, Athens, GA at 32.8% for Q2, and the Q4 and Q6 campus results. They matched. The agent had written tie wording that used "is" when several campus areas tied, so I flagged it for the next round.

## 2026-12-14: Round 2, Q7 to Q10 with inputs

- **Asked:** "同意，开始第 2 轮" (after I reviewed the plan for Q7 to Q10).
- **Agent produced:** `js/interactive.js`, with a bedroom selector (Q7), price-range inputs (Q8), city and year selectors (Q9), and campus, budget and bedroom inputs (Q10). Commits `b9801eb` and `6c0c6fe`.
- **Checked or changed:** When I changed the Q10 budget on the live page, the answer did not update. The cause was an error in the chart code for empty results, which stopped the later questions from running. I fixed the chart code and ran each question separately, so one error cannot stop the others (commit `5f1e1a2`). I then tested several input combinations and compared them with Python.

## 2026-12-14: Round 3, filters, sliders and sortable table

- **Asked:** "同意，开始第 3 轮" (after I approved a plan that split the round into two commits).
- **Agent produced:** Explore filters with a living-area slider and number inputs, a basement filter, shareable links, a sortable city table, a Leaflet map, a comparison of two places, and light and dark modes. Commits `cf17466`, `5d6cb86` and `e772c02`.
- **Checked or changed:** The living-area slider's maximum did not match its number box, because the slider step (50) could not reach the data's largest value. The agent changed the step to 1. The first publish of that commit failed with a temporary GitHub error, so I pushed an empty commit to publish it again. I checked the filter results against Python, including a combined filter that returned 979 sales with a median of $335,000.

## 2026-12-14: Round 4, typography, palette and chart polish

- **Asked:** "同意，开始第 4 轮" (after I chose Source Serif 4 with Inter and kept the existing palette).
- **Agent produced:** Fonts, a single palette in `css/style.css`, a jump navigation bar, styled controls, chart tooltips, value labels on highlighted bars, and a loading spinner. Commits `55b193e`, `80d65c2`, `17b0187`, `20652f9`, `a472101`, `68fdb6d` and `bbcab8d`.
- **Checked or changed:** On the live page, the horizontal bar charts showed the numbers 0 to 17 instead of city names. The agent had set the category axis type wrongly and passed an undefined callback that replaced the default labels. I saw it in a screenshot and fixed it. The value-label plugin also threw an error on one kind of call, which I fixed with a guard. After these changes I checked that all ten charts drew, and the key numbers still matched the earlier results.

## 2026-12-14: Round 5, Insights, README and this log

- **Asked:** "同意，开始第 5 轮" (after I approved a plan that puts the Insights P2 answer in my own words).
- **Agent produced:** An Insights section with a blank-date table computed in the browser (`js/insights.js`), a rewritten README, and this log. The P2 answer was written from a draft and completed with my own view.
- **Checked or changed:** I compared the table with Python. Pittsboro, NC has 38.0% of sales missing a date, and its median falls from 38 days to 4 days if blanks are counted as zero. The overall share of 20.8% also matched. The P2 draft uses placeholders where my own experience belongs, and I will replace them before submission.
