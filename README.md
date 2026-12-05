<img width="888" height="497" alt="Screenshot 2026-12-05 171112" src="https://github.com/user-attachments/assets/c42df8cb-d3a6-4f69-b8a3-7a432e96e2a8" />

# GreenCheck

GreenCheck is a full-stack Flask web application that verifies sustainability and greenwashing claims using live search evidence and a local Natural Language Inference (NLI) model.

## Inspiration

With the rise of AI in recent days, misinformation is everywhere, making it hard to be sure what is fact and what is fiction. Around sustainability, there is plenty of information about city projects, environmental facts, and public claims—much of it misleading. When people believe misinformation (for example, that protected bike lanes are bad for small businesses), it can delay projects that improve cities. GreenCheck was built to help check the legitimacy of sustainability claims quickly and transparently.

## What It Does

* Takes a sustainability or greenwashing claim in the web UI (for example, *"Airplanes emit CO2"* or *"Oakville Transit added electric buses to reduce emissions"*).
* Evaluates claims into clear verdicts:
  * **Supported by Evidence**
  * **Contradicted / Misleading**
  * **Greenwashing / Exaggerated**
  * **Needs Context / Unverified**
  * **Needs More Evidence**
* Displays a confidence percentage, ordered visual breakdown scores (with supported factual evidence first), and linked sources for further reading.
* Includes a **How It Works** page and a **Copy Verdict** button for quick sharing during demos.

## Tech Stack (Languages, Libraries & APIs)

### Languages
* **Python 3:** Core backend logic, search pipeline, NLI inference, and caching.
* **HTML5 (with Jinja2 templating):** Semantic page structure (`index.html`, `how_it_works.html`).
* **CSS3:** Custom CSS variables, responsive layouts, progress bars, skeleton loading animations, and mobile breakpoints (`style.css`).
* **JavaScript (ES6+):** Async `fetch` API calls, DOM rendering, clipboard copy, loading states, and timeout/error handling (`app.js`).

### Python Libraries & Frameworks
* **Flask:** Lightweight web server, routing (`/` and `/how-it-works`), and JSON REST API (`/api/verify`).
* **PyTorch (`torch`):** Tensor execution backend for running the local NLI model.
* **Hugging Face `transformers`:** Loading and running the local zero-shot NLI classifier (`./nli_model`).
* **DDGS (`ddgs`):** Live DuckDuckGo web search for gathering claim evidence.
* **Python Standard Library:**
  * `json` — Reading/writing persistent disk caches (`cache.json`, `verify_cache.json`) and parsing API responses.
  * `pathlib` — Safe cross-platform file path handling for local model and cache files.
  * `urllib` (`urllib.request`, `urllib.parse`) — Fallback HTTP requests to the Wikipedia API and URL encoding.
  * `re` — Regular expressions for keyword extraction, entity matching, and text cleaning.
  * `time` — Request pacing and timing utilities.

### Models, APIs & Fonts
* **Local NLI Model:** `MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33` stored locally in `./nli_model`.
* **Wikipedia REST / MediaWiki API:** Secondary evidence fallback when live web search returns no results.
* **Google Fonts (`Inter`):** Clean, readable UI typography.

## How We Built It

1. **Keywords & Caching:** GreenCheck scans the claim and extracts key words and important nouns while filtering out filler words like *"a"*, *"the"*, or *"of"*. Results are cached in memory and on disk (`cache.json` and `verify_cache.json`) to speed up repeated queries and avoid search rate limits.
2. **Evidence Retrieval:** It searches the web with `ddgs` first, falling back to the Wikipedia API if live web search returns nothing. Results are filtered against key words from the claim so unrelated topics do not pollute the evidence.
3. **Local NLI Scoring:** A Natural Language Inference (NLI) model classifies the logical relationship between phrases by comparing the claim against fetched evidence locally from `./nli_model` using PyTorch and `MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33`.
4. **Greenwashing Signals:** GreenCheck checks phrases in the claim against common greenwashing language—marketing tactics that make something appear more environmentally friendly than it actually is.
5. **Verdict Generation:** Finally, GreenCheck combines the NLI scores and greenwashing checks to assign the final verdict, confidence level, and source list.

## Project Structure

```text
greencheck/
├── app.py
├── fact_checker.py
├── cache.json
├── verify_cache.json
├── nli_model/
├── templates/
│   ├── index.html
│   └── how_it_works.html
└── static/
    ├── style.css
    └── app.js
