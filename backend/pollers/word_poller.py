'''
This poller will get the Merriam-Webster Word of the Day

Source: Merriam-Webster's Word of the Day RSS feed.
The poller selects the link dated today, then optionally adds definitions from a dictionary API.
This should only be run about once a day.

Architecture:
Polls the Merriam-Webster calendar page (no API key needed)
Data is parsed and passed as a JSON payload to the backend for further processing
Backend will then send the processed data to the front end for display to the user

Author: Riley Backus
Creation Date: 2026-11-20
'''
import json
import logging
import re
import xml.etree.ElementTree as ET
from datetime import date
from urllib.parse import quote

import requests

#general site URL and the page that lists the words
SITE_URL = "https://www.merriam-webster.com"
RSS_URL = f"{SITE_URL}/wotd/feed/rss2"
#matches e.g. /word-of-the-day/ruthless-2026-11-20 (the first match is today's word)
WORD_LINK_PATTERN = re.compile(r"/word-of-the-day/([a-z0-9-]+?)-(\d{4}-\d{2}-\d{2})")
#identify ourselves politely to the site
HEADERS = {"User-Agent": "MorningDose/1.0 (personal project)"}
DICT_API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en"
MAX_DEFINITIONS = 3  # How many definitions to keep

def create_retry_session(retries=3, backoff_factor=0.3, status_forcelist=(500, 502, 504)):
    '''
    create requests session with retry session for handling inconsequential errors
    '''
    session = requests.Session()
    retry = requests.adapters.Retry(
        total=retries,
        read=retries,
        connect=retries,
        backoff_factor=backoff_factor,
        status_forcelist=status_forcelist,
    )
    adapter = requests.adapters.HTTPAdapter(max_retries=retry)
    session.mount('http://', adapter)
    session.mount('https://', adapter)
    return session

def pull_word_of_the_day():
    """Pull today's Merriam-Webster word of the day.
        Returns the word, its date, and a link to its page as a JSON string."""
    session = create_retry_session()
    today = date.today().isoformat()

    try:
        response = session.get(RSS_URL, headers=HEADERS, timeout=10)
        response.raise_for_status()
        feed = ET.fromstring(response.content)
    except (requests.exceptions.RequestException, ET.ParseError) as e:
        logging.error("Error fetching Word of the Day RSS feed: %s", e)
        return json.dumps({})

    match = next(
        (
            candidate
            for item in feed.findall(".//item")
            if (candidate := WORD_LINK_PATTERN.search(item.findtext("link", "")))
            and candidate.group(2) == today
        ),
        None,
    )
    if match is None:
        logging.error("No Word of the Day RSS entry found for %s", today)
        return json.dumps({})

    slug, word_date = match.groups()
    word_data = {
        "word": slug.replace("-", " "),
        "date": word_date,
        "url": f"{SITE_URL}{match.group(0)}",
    }
    word_data.update(lookup_definition(session, word_data["word"]))
    return json.dumps(word_data)

def lookup_definition(session, word):
    """Look up a word in the Free Dictionary API.
        Returns part of speech, pronunciation and short definitions, or {} if not found."""
    try:
        response = session.get(f"{DICT_API_URL}/{quote(word)}", headers=HEADERS, timeout=10)
        if response.status_code == 404:  # the API uses 404 for "no definitions found"
            logging.warning(f"No definition found for '{word}'")
            return {}
        response.raise_for_status()
        entries = response.json()
    except (requests.exceptions.RequestException, ValueError) as e:
        logging.error(f"Error looking up '{word}': {e}")
        return {}

    # use the first meaning that has definitions (usually the most common sense)
    for entry in entries:
        for meaning in entry.get("meanings", []):
            definitions = [d["definition"] for d in meaning.get("definitions", []) if d.get("definition")]
            if definitions:
                return {
                    "partOfSpeech": meaning.get("partOfSpeech"),
                    "pronunciation": entry.get("phonetic"),
                    "definitions": definitions[:MAX_DEFINITIONS],
                }

    return {}

def main():
    """Run the word of the day poller and output the result for the backend"""
    logging.basicConfig(level=logging.WARNING)

    word_data = json.loads(pull_word_of_the_day())
    if not word_data:
        raise SystemExit("Could not pull the word of the day")

    output = {
        "word_of_the_day": word_data,
    }

    with open("wotd_output.json", "w") as output_file:
        json.dump(output, output_file, indent=4)

    print(json.dumps(output))


if __name__ == "__main__":
    main()