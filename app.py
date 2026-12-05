import json
from pathlib import Path
from flask import Flask, jsonify, render_template, request
from fact_checker import check_claim

app = Flask(__name__)

VERIFY_CACHE_FILE = Path(__file__).with_name("verify_cache.json")


def load_verify_cache() -> dict[str, dict]:
    if not VERIFY_CACHE_FILE.exists():
        return {}
    try:
        data = json.loads(VERIFY_CACHE_FILE.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    return {}


def save_verify_cache(cache_data: dict[str, dict]) -> None:
    try:
        VERIFY_CACHE_FILE.write_text(
            json.dumps(cache_data, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
    except Exception:
        pass


VERIFICATION_CACHE: dict[str, dict] = load_verify_cache()


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/how-it-works")
def how_it_works():
    return render_template("how_it_works.html")


@app.post("/api/verify")
def verify():
    data = request.get_json(silent=True) or {}
    claim = (data.get("claim") or "").strip()
    if not claim:
        return jsonify({"error": "Please enter a claim to verify."}), 400

    cache_key = claim.lower()
    if cache_key in VERIFICATION_CACHE:
        return jsonify(VERIFICATION_CACHE[cache_key])

    result = check_claim(claim)
    VERIFICATION_CACHE[cache_key] = result
    save_verify_cache(VERIFICATION_CACHE)
    return jsonify(result)


if __name__ == "__main__":
    # use_reloader=False prevents reloading ./nli_model twice on startup
    app.run(host="127.0.0.1", port=5000, debug=True, use_reloader=False)