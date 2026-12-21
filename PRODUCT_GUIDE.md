# MarketPulse India — Product Guide

**Version 3.1 · Research Edition**

[Open the dashboard](https://harshvardhankhatri2-star.github.io/MarketPulse-India/)

MarketPulse helps students, researchers and market enthusiasts investigate the relationship between macroeconomic changes and Indian business sectors. It is an educational research tool, not a stock recommendation or a real-time trading terminal.

## Quick start

1. Open **Overview** and select an economic indicator.
2. Read its value, unit, change and observation date. Check the source and data-quality label.
3. Open **Impact Intelligence**, select the same factor, and choose a sector to see the economic explanation and illustrative companies.
4. Open **Scenario Lab** to explore a hypothetical shock. Select **Single factor** or **Multi-factor**; **Try a sample** fills in an example.
5. Open **Data & Methodology** to compare observations and check limitations.

## What each section does

| Section | Purpose | What it cannot establish |
|---|---|---|
| Overview | Latest published macroeconomic observations and their changes | Live NSE/BSE prices |
| Impact Intelligence | Possible sector exposures to economic factors | Guaranteed direction or exact size of stock returns |
| Scenario Lab | Explore hypothetical single and combined shocks | Predict a future price or assign probabilities |
| Data & Methodology | Inspect dates, sources, coverage and analytical assumptions | Certify that every indicator is current |

## Reading the six public indicators

| Factor | What the observation measures | Change unit |
|---|---|---|
| Brent crude oil spot | USD per barrel of crude oil | % |
| Henry Hub natural gas spot | USD per MMBtu of US natural gas | % |
| USD/INR | Rupees per US dollar; a rise means a weaker rupee | % |
| US 10-year Treasury yield | Annualized yield as a percentage | bps |
| RBI repo rate | Indian policy interest rate as a percentage | bps |
| Consumer price inflation | India CPI year-over-year growth rate | pp |

Percentage change is relative to the previous published observation. A basis point (bps) is 0.01 percentage points: a rate that moves from 5.50% to 5.75% has increased by 25 bps. Inflation moving from 5% to 6% has increased by 1 percentage point (pp), not 1%.

## How to interpret a scenario

**Illustrative example only:** enter a crude oil increase of 10% and USD/INR increase of 2%. For aviation and oil-import-dependent businesses, higher dollar-denominated input costs and a weaker rupee can both create cost pressure. The size and direction of the eventual effect depend on fuel hedges, pricing, demand and other factors.

An export-oriented IT company could receive more rupees per dollar, but hedges, overseas costs and demand may offset this. Opposing mapped relationships in a combined scenario remain **mixed**. The system does not add dissimilar units or claim a quantitative price forecast.

## Refreshing and interpreting data

| Action | What happens |
|---|---|
| Refresh data / Refresh Analysis | Both request the latest deployed JSON snapshot and synchronize the views. |
| Automatic browser refresh | Checks every 60 seconds while the tab is visible; checks again on return or reconnection. |
| Scheduled GitHub Actions run | Attempts to collect public source data and deploy a new site snapshot every four hours. |
| Manual GitHub Actions run | Repository maintainer may trigger immediate source collection and deployment. |

**Checked** is the time the browser last completed a successful snapshot request. **Snapshot** is when the data engine collected the published dataset. The individual **observation date** or reference month is the age of the underlying financial series. These dates are not interchangeable.

A successful browser refresh may return exactly the same observations. Publication schedules differ among providers and may be delayed, revised or affected by holidays. MarketPulse does not manufacture observations for missing dates.

A failed network refresh retains the last successfully downloaded snapshot for that page session and displays a warning. A fresh page without a downloadable snapshot instead displays unavailable data. Data-quality rules still apply: recent values are eligible for qualitative change analysis; stale, invalid or missing observations are not. The recent observation counter measures freshness, not the number of tab buttons or the number of numeric values.

## Public vs. local edition

The public edition serves six economic series when providers supply them. It does not publish private constituent CSVs, licensed price history, or unvalidated statistical forecasts. The local research engine can be configured with additional datasets and historical sensitivity models. Read the [repository README](Readme.md) for setup, methodology and the deployment checklist.

## Feedback and limitations

If an observation is missing, check Data & Methodology and the GitHub Actions run before assuming the provider has no data. Record the indicator name, observation date, last checked time and relevant error text when reporting a problem. Do not share API keys.

Current limitations: data provider delays, incomplete observations, qualitative relationships that vary by company, separate stock-index feed not yet implemented, and no guarantee of out-of-sample prediction quality. The tool is independent of its data providers, NSE and BSE.
