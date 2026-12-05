"""Fetch NBA and NFL game schedules and scores from API-Sports."""

sports = {
    "nba": "https://v2.nba.api-sports.io",
    "nfl": "https://v1.american-football.api-sports.io",
}

import requests
import json
import argparse
import sys
from datetime import date as datetime_date

API_KEY = ""

def make_request(endpoint, params):
    '''Send an HTTP GET request to an external API, check for the response status, and return the response as a Python dictionary.'''
    if not API_KEY:
        print("SPORTS_API_KEY is not set.", file=sys.stderr)
        return None

    try:
        response = requests.get(endpoint,
                                headers={"x-apisports-key": API_KEY},
                                params=params,
                                timeout=10
        )
        response.raise_for_status()

        data = response.json()
        if data.get("errors"):
            print(f"API error: {data['errors']}", file=sys.stderr)
            return None
        
        return data
    
    except requests.exceptions.HTTPError as e:
        if e.response.status_code == 400:
            print("Invalid input entered.", file=sys.stderr)
        elif e.response.status_code == 401:
            print("Invalid API key.", file=sys.stderr)
        else:
            print(f"API error: {e.response.status_code}", file=sys.stderr)
        return None
    
    except requests.exceptions.RequestException as e:
        print(f"Request error: {e}", file=sys.stderr)
        return None

def get_nfl_league_id():
    data = make_request(
        f"{sports['nfl']}/leagues",
        {"current": "true"},
    )
    if not data:
        raise RuntimeError("Unable to list NFL leagues")

    for item in data.get("response", []):
        nested_league = item.get("league")
        league = nested_league if isinstance(nested_league, dict) else item
        name = str(
            league.get("name")
            or item.get("name")
            or league.get("shortName")
            or item.get("shortName")
            or ""
        ).casefold()
        if any(alias in name for alias in ("nfl", "national football league", "american football")):
            league_id = league.get("id")
            if league_id is None:
                league_id = item.get("id")
            if league_id is not None:
                return league_id

    raise RuntimeError("Could not find the NFL league")


def get_games(sport, league_id, game_date, season):
    return make_request(
        f"{sports[sport]}/games",
        {"league": league_id, "date": game_date, "season": season},
    )


FRONTEND_LEAGUES = {
    "NFL": "nfl",
    "NBA": "nba",
}

FINAL_STATUSES = {"FT", "AET", "PEN", "FINAL", "FINISHED", "ENDED"}
SCHEDULED_STATUSES = {"NS", "TBD", "SCHEDULED", "NOT STARTED"}


def get_league_id(sport):
    return "standard" if sport == "nba" else get_nfl_league_id()


def _number(value):
    if isinstance(value, dict):
        value = value.get("total", value.get("current"))
    try:
        return int(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _normalize_game(item, selected_league):
    game = item.get("fixture") or item.get("game") or {}
    teams = item.get("teams") or {}
    home = teams.get("home") or {}
    away = teams.get("away") or {}
    scores = item.get("scores") or item.get("goals") or {}
    status_data = game.get("status") or item.get("status") or {}
    status_code = str(
        status_data.get("short", status_data.get("long", ""))
        if isinstance(status_data, dict)
        else status_data
    ).upper()

    if status_code in FINAL_STATUSES or status_code.startswith("FT"):
        status = "final"
    elif status_code in SCHEDULED_STATUSES or not status_code:
        status = "scheduled"
    else:
        status = "live"

    start_time = game.get("date") or item.get("date") or item.get("timestamp") or ""
    home_name = str(home.get("name") or home.get("nickname") or "Home")
    away_name = str(away.get("name") or away.get("nickname") or "Away")
    normalized = {
        "id": str(game.get("id") or item.get("id") or f"{start_time}-{away_name}-{home_name}"),
        "league": selected_league,
        "home": home_name,
        "away": away_name,
        "status": status,
        "startTime": str(start_time),
    }
    for side in ("home", "away"):
        score = _number(scores.get(side))
        if score is not None:
            normalized[f"{side}Score"] = score
    return normalized


def get_frontend_games(leagues, game_date):
    games = []
    for selected_league in leagues:
        league_key = selected_league.upper()
        league_config = FRONTEND_LEAGUES.get(league_key)
        if league_config is None:
            raise RuntimeError(f"Unsupported sports league: {selected_league}")

        sport = league_config
        league_id = get_league_id(sport)
        result = None
        for season_year in range(2024, 2021, -1):
            candidate = get_games(sport, league_id, game_date, str(season_year))
            if candidate and candidate.get("response"):
                result = candidate
                break
            if candidate is not None:
                result = candidate
        if result is None:
            raise RuntimeError(
                f"Unable to retrieve {league_key} games for seasons 2022-2024"
            )

        games.extend(
            _normalize_game(item, league_key)
            for item in result.get("response", [])
        )

    return {"games": games}


def parse_arguments():
    parser = argparse.ArgumentParser(description="Fetch NBA and NFL games")
    parser.add_argument(
        "--frontend-league",
        action="append",
        choices=FRONTEND_LEAGUES,
        required=True,
    )
    parser.add_argument(
        "--frontend-date",
        default=datetime_date.today().isoformat(),
    )
    return parser.parse_args()

def main():
    args = parse_arguments()

    try:
        output = get_frontend_games(args.frontend_league, args.frontend_date)
    except (RuntimeError, ValueError) as error:
        print(f"Sports poller failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error
    print(json.dumps(output))

if __name__ == "__main__":
    main()