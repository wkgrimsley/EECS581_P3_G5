'''
Backend for handling pollers

Requests from frontend call REST API endpoints which then call the appropriate poller to gather data from the appropriate source

Author: Bill Grimsley
Creation Date: 2026-10-28
'''


import json
import subprocess
import sys
from datetime import date
from pathlib import Path

from flask import Flask, jsonify, request
#Create a Flask app to handle API requests and run pollers
app = Flask(__name__)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
POLLER_DIRECTORY = Path(__file__).resolve().parent / "pollers"  # pollers live in backend/pollers
POLLER_FILES = {
    "news": "news_poller.py",
    "weather": "weather_poller.py",
    "sports": "sports_poller.py",
    "stocks": "stock_poller.py",
    "wordofday": "word_poller.py",
}


def build_poller_command(poller_name, preferences):
    """Translate frontend preferences into the selected poller's CLI arguments."""
    poller_file = POLLER_FILES.get(poller_name)
    if poller_file is None:
        return None

    command = [sys.executable, str(POLLER_DIRECTORY / poller_file)]

    if poller_name == "news":
        for keyword in _values(preferences.get("keywords")):
            command.extend(["--keyword", str(keyword)])
        for source in _values(preferences.get("sources")):
            command.extend(["--source", str(source)])
    elif poller_name == "weather":
        locations = _values(preferences.get("locations"))
        city = preferences.get("location") or preferences.get("city")
        if not city and locations:
            city = locations[0]
        if city:
            command.extend(["--city", str(city)])
    elif poller_name == "sports":
        for league in _values(preferences.get("leagues")):
            command.extend(["--frontend-league", str(league)])
        command.extend([
            "--frontend-date",
            str(preferences.get("date") or date.today().isoformat()),
        ])
    elif poller_name == "stocks":
        for symbol in _values(preferences.get("symbols")):
            command.extend(["--symbol", str(symbol)])

    return command


def _values(value):
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


#code for run_poller adapted from GitHub Copilot
def run_poller(poller_name, preferences):
    """Run the specified poller with the given preferences and return the result."""
    poller_file = POLLER_FILES.get(poller_name)
    if poller_file is None:
        return None, "Unknown poller", 400

    poller_path = POLLER_DIRECTORY / poller_file
    if not poller_path.is_file():
        return None, f"Poller not found: {poller_file}", 404

    if poller_name == "sports" and not _values(preferences.get("leagues")):
        return {"games": []}, None, 200

    if poller_name == "weather" and not (
        preferences.get("location")
        or preferences.get("city")
        or _values(preferences.get("locations"))
    ):
        return None, "Weather poller requires a location", 400

    command = build_poller_command(poller_name, preferences)

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        timeout=60,
        cwd=str(PROJECT_ROOT),
    )

    if result.returncode != 0:
        return None, result.stderr.strip() or "Poller failed", 500

    try:
        return json.loads(result.stdout), None, 200
    except json.JSONDecodeError:
        return None, "Poller returned invalid JSON", 500

#get api health to check if the backend is running
@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})

#Poll specific poller based on the poller name and preferences provided in the request body
@app.post("/api/poll")
def poll():
    data = request.get_json(silent=True) or {}
    poller_name = data.get("poller")

    if poller_name not in POLLER_FILES:
        return jsonify({"error": "Unknown poller"}), 400

    data, error, status = run_poller_cached(poller_name, data)
    if error:
        return jsonify({"error": error}), status

    return jsonify(data)

#poll specific news data
@app.post("/api/news")
def news():
    data, error, status = run_poller("news", request.get_json(silent=True) or {})
    if error:
        return jsonify({"error": error}), status

    return jsonify(data)

DAILY_POLLERS = {"wordofday"}
daily_cache = {}  # poller name -> {"day": "YYYY-MM-DD", "data": {...}}

def run_poller_cached(poller_name, preferences):
    """Run a poller, reusing today's result for pollers in DAILY_POLLERS."""
    if poller_name not in DAILY_POLLERS:
        return run_poller(poller_name, preferences)

    today = date.today().isoformat()
    cached = daily_cache.get(poller_name)
    if cached and cached["day"] == today:
        return cached["data"], None, 200

    data, error, status = run_poller(poller_name, preferences)
    if error:
        if cached:  # the pull failed, so keep showing the last good result
            return cached["data"], None, 200
        return None, error, status

    daily_cache[poller_name] = {"day": today, "data": data}
    return data, None, 200

#backend runs on local host and port 5000, debug mode is enabled for development purposes
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
