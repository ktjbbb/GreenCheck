# GreenCheck
Not sure if information regarding sustainability is correct? Check the legitimacy of claims with GreenCheck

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

## How We Built It

* **Frontend:** HTML, CSS (with CSS variables and responsive styling), and vanilla JavaScript.
* **Backend:** Python with Flask, `json`, `urllib`, `time`, `torch`, `transformers`, and `ddgs`.

### How It Works

1. **Keywords & Caching:** GreenCheck scans the claim and extracts key words and important nouns while filtering out filler words like *"a"*, *"the"*, or *"of"*. Results are cached to speed up repeated queries and avoid search rate limits.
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
