# MarketPulse India

An educational economic research dashboard for exploring how macroeconomic factors may affect Indian market sectors.

**[Open MarketPulse India](https://harshvardhankhatri2-star.github.io/MarketPulse-India/)**

## v3.1 Research Edition

Read the [Product Guide](PRODUCT_GUIDE.md) for a walkthrough of each feature, refresh behaviour, units and scenario interpretation. The website also includes a quick guide in Data & Methodology.

- Overview: six published economic series with source, observation date, change and availability.
- Impact Intelligence: qualitative sector relationships and illustrative companies.
- Scenario Lab: single- and multi-factor hypothetical shocks, with mixed and conditional effects explicitly identified.
- Data & Methodology: public data coverage and comparison with the previous observation.
- Local research: historical charts, sensitivity matrix and eligible company-level conditional estimates.

### Data sources and cadence

| Indicator | Provider | Unit |
|---|---|---|
| Brent crude spot | [EIA](https://www.eia.gov/dnav/pet/hist/RBRTED.htm) | USD/barrel |
| Henry Hub gas spot | [EIA](https://www.eia.gov/dnav/ng/hist/RNGWHHDd.htm) | USD/MMBtu |
| USD/INR | [Federal Reserve](https://www.federalreserve.gov/releases/h10/hist/dat00_in.htm) | INR/USD |
| US 10-year Treasury yield | [US Treasury](https://home.treasury.gov/resource-center/data-chart-center/interest-rates) | % |
| India policy rate | [BIS](https://data.bis.org/topics/CBPOL/BIS,WS_CBPOL,1.0/D.IN) | % |
| India CPI inflation | [BIS](https://data.bis.org/topics/CPI/BIS,WS_LONG_CPI,1.0/M.IN.771) | % year-on-year |

Data are published observations, not live exchange quotes. The browser checks the latest published snapshot every 60 seconds while visible, on return, on reconnection and when either refresh button is pressed. All public views use a single shared request. On a failed request the last downloaded snapshot is retained with a warning. The GitHub workflow attempts source collection every four hours and on release deployment. Refreshing the browser does not accelerate the provider's publication schedule or trigger a GitHub workflow. If data are stale or unavailable, the public impact analyzer suppresses movement-based impact conclusions for that indicator. BIS data are attributed to BIS, subject to its [terms of use](https://data.bis.org/help/legal). MarketPulse is independently developed; no provider endorsement is implied.

## Local setup

Use Python 3.12 and Node.js for the tests.

```bash
python -m pip install -r requirements.txt
python -m unittest discover -s tests
node tests/test_public_refresh.js
node tests/test_public_quality.js
node tests/test_public_impact.js
node tests/test_public_coverage.js
node tests/test_scenario_lab.js
```

Set EIA_API_KEY in your terminal or GitHub Actions secrets. Never commit the key. In a Bash terminal, the following securely prompts for it without echoing it:

```bash
read -rsp "EIA API key: " EIA_API_KEY; echo
export EIA_API_KEY
python engine/public_data.py
python -m http.server 8000
```

For local historical research, use the existing historical-data collection and import scripts, then run `python engine/sensitivity_engine.py`. The optional `engine/expand_universe.py --limit 50` uses a locally supplied Nifty 500 constituents CSV. Private datasets and model outputs are ignored by Git and excluded from the public build. Review provider licensing before sharing them.

### Public build

`python engine/build_public.py` creates a fresh `_site` directory containing an explicit allowlist of public assets. To preview the public variant, serve that directory with `python -m http.server 8000 --directory _site`. The GitHub Pages workflow builds and deploys from the `public-preview-v1.6` branch. A completely failed source refresh prevents replacement of the previously deployed snapshot.

### Deployment and maintenance checklist

1. Use the GitHub repository's Settings → Pages → Build and deployment → Source: GitHub Actions.
2. Confirm `public-preview-v1.6` is the default release branch. The workflow's deployment job is limited to that branch.
3. Add the EIA key as an Actions repository secret named `EIA_API_KEY` under Settings → Secrets and variables → Actions.
4. Test on the development branch, review changes, then merge into the release branch. Do not force-push.
5. In Actions → MarketPulse Public Deployment, choose Run workflow on the release branch to request source collection immediately. Wait for both build and deploy to succeed.
6. Verify the public site shows the new version and a snapshot timestamp. If a run fails, inspect the step's logs without disclosing secrets.

The schedule is `17 */4 * * *` (UTC), six attempts per day; GitHub may delay a run. Scheduled workflows require the workflow on the default branch, and GitHub can disable them after 60 days of inactivity in a public repository. See [GitHub scheduled workflow documentation](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Your own computer does not need to remain on.

### Troubleshooting

| Symptom | Check |
|---|---|
| Refresh seems to do nothing | Check the Checked timestamp. An unchanged Snapshot timestamp means no newer deployment is available. |
| Snapshot not available | Run the public-data engine or check the latest Actions run. |
| Only some factors are recent | Review source dates and quality labels in Data & Methodology; provider publication delays are normal. |
| Local page shows old code/data | Rebuild the public preview and reload the browser. If serving `_site`, changes in the repository root won't appear until rebuilt. |
| EIA missing or unavailable | Set `EIA_API_KEY` in the active terminal or repository Actions secrets and run again. |

To rebuild a local public preview without deleting the previous build (from a Bash terminal in the repo):

```bash
if [ -d _site ]; then mv _site "$(mktemp -d)/_site"; fi
python engine/build_public.py
```

If the earlier server is still running, reload its page; otherwise run `python -m http.server 8001 --directory _site` and open port 8001. The local preview reads the local snapshot; it does not silently download the GitHub Pages snapshot.

## Research methodology

- Qualitative relationships are economic hypotheses. A positive or negative direction does not imply a guaranteed stock return. Company examples are not rankings.
- Multi-factor scenarios compare the direction of mapped relationships without averaging percentages, basis points and percentage points.
- Local models use multivariate OLS with HAC coefficient uncertainty, lagged economic factors and contemporaneous NIFTY returns as a control. Chronological holdout and expanding-window tests compare errors to market-only and zero-return baselines.
- This is conditional historical attribution, not a trading-strategy backtest or evidence of causation. The confidence intervals reflect coefficient uncertainty only, and current constituent lists can introduce survivorship bias.
- Public spot energy observations and historical futures regressors are different instruments; public numerical estimates are disabled. Licensed public stock/index quotes and public statistical estimates remain future work.

## Developer

Harshvardhan Khatri · B.Tech Computer Science and Engineering · Mahindra University

For research and education. This project does not provide investment recommendations.
