"""Fetch NBA and NFL game schedules and scores from ESPN's public scoreboard."""

import argparse
import json
import sys
from datetime import date as datetime_date

import requests

ESPN_SCOREBOARD_URLS = {
    "nba": "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard",
    "nfl": "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard",
}
DEFAULT_GAME_DATE = "2026-12-06"


def make_request(endpoint, params):
    try:
        response = requests.get(endpoint, params=params, timeout=10)
        response.raise_for_status()
        return response.json()
    except requests.exceptions.RequestException as error:
        raise RuntimeError(f"ESPN request failed: {error}") from error
    except ValueError as error:
        raise RuntimeError("ESPN returned invalid JSON") from error


FRONTEND_LEAGUES = {
    "NFL": "nfl",
    "NBA": "nba",
}


def _number(value):
    try:
        return int(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _normalize_game(item, selected_league):
    competitions = item.get("competitions") or []
    if not competitions:
        raise RuntimeError(f"ESPN event {item.get('id', 'unknown')} has no competition")

    competition = competitions[0]
    competitors = competition.get("competitors") or []
    home = next(
        (competitor for competitor in competitors if competitor.get("homeAway") == "home"),
        None,
    )
    away = next(
        (competitor for competitor in competitors if competitor.get("homeAway") == "away"),
        None,
    )
    if home is None or away is None:
        raise RuntimeError(f"ESPN event {item.get('id', 'unknown')} has incomplete teams")

    home_team = home.get("team") or {}
    away_team = away.get("team") or {}
    home_name = home_team.get("displayName") or home_team.get("name")
    away_name = away_team.get("displayName") or away_team.get("name")
    if not home_name or not away_name:
        raise RuntimeError(f"ESPN event {item.get('id', 'unknown')} has unnamed teams")

    status_data = competition.get("status") or item.get("status") or {}
    status_type = status_data.get("type") or {}
    status_code = str(status_type.get("state") or status_type.get("name") or "").upper()
    if status_type.get("completed") or status_code in {"POST", "STATUS_FINAL"}:
        status = "final"
    elif status_code in {"PRE", "STATUS_SCHEDULED"} or not status_code:
        status = "scheduled"
    else:
        status = "live"

    start_time = item.get("date") or competition.get("date") or ""
    normalized = {
        "id": str(item.get("id") or f"{start_time}-{away_name}-{home_name}"),
        "league": selected_league,
        "home": str(home_name),
        "away": str(away_name),
        "status": status,
        "startTime": str(start_time),
    }
    for side, competitor in (("home", home), ("away", away)):
        score = _number(competitor.get("score"))
        if score is not None:
            normalized[f"{side}Score"] = score
    return normalized


def get_frontend_games(leagues, game_date):
    date_param = datetime_date.fromisoformat(game_date).strftime("%Y%m%d")
    games = []
    for selected_league in leagues:
        league_key = selected_league.upper()
        sport = FRONTEND_LEAGUES.get(league_key)
        if sport is None:
            raise RuntimeError(f"Unsupported sports league: {selected_league}")

        result = make_request(ESPN_SCOREBOARD_URLS[sport], {"dates": date_param})
        if not isinstance(result, dict):
            raise RuntimeError(f"ESPN returned invalid {league_key} scoreboard data")
        events = result.get("events")
        if not isinstance(events, list):
            raise RuntimeError(f"ESPN response did not contain {league_key} events")
        games.extend(
            _normalize_game(item, league_key)
            for item in events
        )

    return {"games": games}


def parse_arguments():
    parser = argparse.ArgumentParser(description="Fetch NBA and NFL games from ESPN")
    parser.add_argument(
        "--frontend-league",
        action="append",
        choices=FRONTEND_LEAGUES,
        required=True,
    )
    parser.add_argument(
        "--frontend-date",
        default=DEFAULT_GAME_DATE,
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