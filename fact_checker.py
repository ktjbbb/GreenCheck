# Various Imports
import json
import urllib.parse
import urllib.request
import re
import time
from transformers import pipeline
from ddgs import DDGS


# This is our AI model, it is an NLI model, meaning that it compares a claim to various pieces of evidence. 
classifier = pipeline(
    "zero-shot-classification",
    model="./nli_model",
    tokenizer="./nli_model",
    local_files_only=True,  # This tells the program not to search the web as it is saved on the computer
)

# Example Greenwash Phrases
GREENWASH_PHRASES = [
    "reverse climate change", "forever", "end to pollution", "100% green",
    "100% eco", "zero impact", "planet-positive", "completely green",
    "saves the planet", "miracle", "eco-friendly lobby", "carbon friendly",
    "eco", "carbon-negative", "save our planet"
]

# This function takes the user's claim and splits it up to 6 key words for the AI to 
# use. This prevents it from getting stuck on filler words like "the", "a" or "of".
def make_search_query(claim: str) -> str:
    # Preserve capitalized words/proper nouns first, then fill with key content words
    # Types of filler words that will be eliminated.
    stop_words = {
        # Existing words
        "the", "a", "an", "to", "of", "in", "on", "for", "and", "or",
        "is", "are", "was", "were", "that", "this", "with", "by", "from",
        "always", "never", "every", "all",
        # Pronouns & determiners
        "i", "me", "my", "mine", "myself",
        "we", "us", "our", "ours", "ourselves",
        "you", "your", "yours", "yourself", "yourselves",
        "he", "him", "his", "himself",
        "she", "her", "hers", "herself",
        "it", "its", "itself",
        "they", "them", "their", "theirs", "themselves",
        "these", "those", "who", "whom", "whose", "which", "what",
        "any", "some", "no", "none", "each", "either", "neither", "both",
        "few", "many", "much", "more", "most", "other", "another", "such", "own", "same",
        # Prepositions & conjunctions
        "at", "as", "but", "if", "because", "while", "until", "since",
        "about", "above", "below", "under", "over", "into", "onto", "out", "off",
        "up", "down", "through", "during", "before", "after", "between", "among",
        "around", "against", "along", "across", "behind", "beside", "beyond", "within", "without",
        "though", "although", "unless", "so", "than", "nor", "yet",
        # Common verbs & auxiliaries
        "am", "be", "been", "being",
        "have", "has", "had", "having",
        "do", "does", "did", "doing",
        "will", "would", "shall", "should", "can", "could", "may", "might", "must",
        # Adverbs & other high-frequency words
        "not", "only", "just", "also", "too", "very", "even", "still",
        "again", "ever", "often", "sometimes", "usually", "almost", "already",
        "here", "there", "where", "when", "why", "how", "then", "now", "once", "further"
    }

    raw_words = claim.split()   # Returns a list of all the raw words.
    proper_nouns = []           # Array used to store proper nouns.
    other_keywords = []         # Array used to store other keywords that are not proper nouns.

    for index, raw_word in enumerate(raw_words):
        cleaned = raw_word.strip(".,!?;:\"'()“”[]{}") # Removes any leading or trailing punctuation.
        if not cleaned:                             # If the word was made solely up out of punctionation marks, skip to th next iteration of the loop.
            continue
        low = cleaned.lower() # Turn the string to lowercase
        # Gets words with a first uppercase letter and adds them to the proper nouns array.
        if cleaned[0].isupper() and index > 0 and cleaned not in proper_nouns:
            proper_nouns.append(cleaned)
        elif cleaned[0].isupper() and index == 0 and len(cleaned) > 2 and cleaned not in proper_nouns:
            proper_nouns.append(cleaned) # Only take the first word if it is longer than two letters.
        elif low not in stop_words and low not in other_keywords:
            other_keywords.append(low) # If not a proper noun nor a filler word, add it to other keywords.

    combined = proper_nouns + other_keywords
    if combined:
        return " ".join(combined[:6]) # If combined is not empty, return first six elements.
    else: 
        return claim[:80] # Else, return the first 80 characters of the orignal claim.

# This is a backup wikipedia search.
def wiki_fallback_search(query: str, max_results: int = 3) -> list[dict]:
    url = (
        "https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&utf8=1"
        f"&srlimit={max_results}&srsearch={urllib.parse.quote(query)}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "GreenCheckApp/1.0"})
    with urllib.request.urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    out = []
    for item in data.get("query", {}).get("search", []):
        title = item.get("title", "")
        clean_snippet = (
            item.get("snippet", "")
            .replace('<span class="searchmatch">', "")
            .replace("</span>", "")
        )
        out.append({
            "title": title,
            "href": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}",
            "body": clean_snippet,
        })
    return out

CACHE: dict[str, list[dict]] = {}

def has_required_entities(claim: str, item: dict) -> bool:
    text = f"{item.get('title', '')} {item.get('body', '')}".lower()
    # Extract capitalized words (excluding sentence-start filler)
    words = claim.split()

    punctuation = ".,!?;:\"'()“”[]{}"
    entities = []

    for index, word in enumerate(words):
        if not word: # Skip if word is empty.
            continue

        is_capitalized = word[0].isupper() # If first letter is capatilized.
        is_not_short_first_word = (index > 0) or (len(word) > 4) # Not a short first word, as the first word is usually capitilized.

        if is_capitalized and is_not_short_first_word: # If both conditions are true, add the word to entities.
            cleaned_word = word.strip(punctuation).lower() # Lowercase with no punctionation.
            entities.append(cleaned_word)

    # If no entities are provided, return True
    if not entities:
        return True

    # Check each individual entity, if it was in the claim, return True
    for entity in entities:
        if entity in text:
            return True
    # No required entities.
    return False


def get_evidence(claim: str) -> list[dict]:
    key = claim.strip().lower() # All lowercase claim with not leading or trailing blank.
    if key in CACHE:
        return CACHE[key] # If already found, use the CACHE.

    query = make_search_query(claim) # Returns a list of keywords associated with the claim.
    results: list[dict] = [] # A list of dictionaries storing the results.

    # Try ddgs three times with a pause in between if unable to fetch.
    # ddgs, is a tool used to fetch information based on a search query.
    for attempt in range(3):
        try:
            with DDGS(timeout=10) as ddgs:
                raw = list(ddgs.text(query, max_results=4)) # Gets a raw list of information.
            results = []
            for r in raw:
                if has_required_entities(claim, r):
                    results.append(r)
                    if len(results) == 3: # If results has three entities, break.
                        break
            if results: # If succesful, break
                break
        except Exception:
            results = []
        if attempt < 2:
            time.sleep(1.5)

    # Fallback to Wikipedia only if ddgs had nothing, and filter to matching entities
    if not results:
        try:
            wiki_raw = wiki_fallback_search(query, max_results=4)
            results = []
            for r in wiki_raw:
                if has_required_entities(claim, r):
                    results.append(r)
                    if len(results) == 3: # If results has three entities, break.
                        break
        except Exception:
            results = []

    CACHE[key] = results
    return results


# The main function to check the claim of the user. It returns a dictionary with information about the claim.
def check_claim(claim: str) -> dict:
    results = get_evidence(claim)   # Get evidence whether or not the claim is correct.
    if not results:                 # If blank return nothing for all weights.
        return format_result(claim, [], {
            "supported by factual evidence": 0.0,
            "contradicted by factual evidence": 0.0,
            "vague greenwashing marketing": 0.0,
        })

    # Score each snippet individually using the claim directly as the hypothesis, or claim and pass in our evidence.
    support_scores = []
    for r in results:
        snippet = f"{r.get('title', '')}. {r.get('body', '')}"[:400]
        res = classifier(
            snippet,
            candidate_labels=[claim],
            hypothesis_template="{}",
            multi_label=True,
        )
        support_scores.append(res["scores"][0])

    # Best snippet match = support; low match across relevant sources = contradiction
    best_support = max(support_scores)
    raw_support = best_support
    raw_refute = 1.0 - best_support

    # Check for exaggerated greenwashing buzzwords in the claim
    claim_low = claim.lower()
    gw_hits = sum(1 for p in GREENWASH_PHRASES if p in claim_low)
    gw_score = min(0.85, 0.10 + gw_hits * 0.40) if gw_hits > 0 else 0.05

    total = raw_support + raw_refute + gw_score
    scores = {
        "supported by factual evidence": round((raw_support / total) * 100, 1),
        "contradicted by factual evidence": round((raw_refute / total) * 100, 1),
        "vague greenwashing marketing": round((gw_score / total) * 100, 1),
    }

    return format_result(claim, results, scores)


def format_result(claim: str, results: list[dict], scores: dict) -> dict:
    sup = scores["supported by factual evidence"]
    con = scores["contradicted by factual evidence"]
    gw = scores["vague greenwashing marketing"]

    if len(results) == 0:
        verdict = "Needs More Evidence"
        confidence = 0.0
    elif gw >= 35.0 and sup < 55.0:
        verdict = "Greenwashing / Exaggerated"
        confidence = gw
    elif sup >= 55.0 and sup > con:
        verdict = "Supported by Evidence"
        confidence = sup
    elif con >= 55.0 and con > sup:
        verdict = "Contradicted / Misleading"
        confidence = con
    else:
        verdict = "Needs Context / Unverified"
        confidence = max(sup, con, gw)

    return {
        "claim": claim,
        "verdict": verdict,
        "confidence": confidence,
        "scores": scores,
        "sources": [
            {
                "title": r.get("title", ""),
                "url": r.get("href", ""),
                "snippet": r.get("body", "")[:200],
            }
            for r in results
        ],
    }


# if __name__ == "__main__":
#     test_claims = [
#         "Oakville Transit added electric buses to reduce emissions.",
#         "Protected bike lanes always destroy local businesses.",
#         "Apple unveils a new green protocol to reverse climate change forever and bring and end to pollution.",
#         "New Bacteria is theorized to be able to break down plastic."
#     ]

#     for c in test_claims:
#         res = check_claim(c)
#         print(json.dumps(res, indent=2))
#         print("-" * 50)