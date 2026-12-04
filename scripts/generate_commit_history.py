import http.client
import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

USERNAME = "nasibullo03"
API_ROOT = "https://api.github.com"
OUTPUT_PATH = Path("assets/commit-history.svg")


def github_request(url, payload=None):
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "nasibullo03-all-time-commit-chart",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    request_body = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        request_body = json.dumps(payload).encode("utf-8")

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    request = urllib.request.Request(url, data=request_body, headers=headers)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.loads(response.read())
        except (http.client.IncompleteRead, urllib.error.URLError, TimeoutError) as error:
            if attempt == 2:
                print(f"GitHub API request failed for {url}: {error}", file=sys.stderr)
                raise
            time.sleep(attempt + 1)


def get_account_creation_year():
    account = github_request(f"{API_ROOT}/users/{USERNAME}")
    return int(account["created_at"][:4])


def collect_yearly_commits(first_year, current_year):
    query = """
    query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          commitContributionsByRepository {
            repository { isPrivate }
            contributions { totalCount }
          }
        }
      }
    }
    """
    commits_by_year = Counter()
    for year in range(first_year, current_year + 1):
        result = github_request(
            "https://api.github.com/graphql",
            {
                "query": query,
                "variables": {
                    "login": USERNAME,
                    "from": f"{year}-01-01T00:00:00Z",
                    "to": f"{year}-12-31T23:59:59Z",
                },
            },
        )
        if result.get("errors"):
            raise RuntimeError(f"GitHub GraphQL query failed for {year}: {result['errors']}")

        user = result.get("data", {}).get("user")
        if user is None:
            raise RuntimeError(f"GitHub user {USERNAME} was not found.")

        contributions = user["contributionsCollection"]["commitContributionsByRepository"]
        commits_by_year[year] = sum(
            repository["contributions"]["totalCount"]
            for repository in contributions
            if not repository["repository"]["isPrivate"]
        )
    return commits_by_year


def create_svg(commits_by_year):
    current_year = datetime.now(timezone.utc).year
    first_year = min(commits_by_year)
    years = list(range(first_year, current_year + 1))
    counts = [commits_by_year[year] for year in years]
    total = sum(counts)

    width, height = 1000, 360
    left, right, top, bottom = 64, 32, 94, 285
    plot_width = width - left - right
    plot_height = bottom - top
    slot_width = plot_width / len(years)
    bar_width = min(42, slot_width * 0.62)
    maximum = max(counts) or 1
    grid = []

    for step in range(5):
        y = bottom - plot_height * step / 4
        value = round(maximum * step / 4)
        grid.append(
            f'<line x1="{left}" y1="{y:.1f}" x2="{width - right}" y2="{y:.1f}" '
            f'stroke="#263449" stroke-width="1" />'
            f'<text x="{left - 12}" y="{y + 4:.1f}" text-anchor="end" '
            f'fill="#94a3b8" font-size="11">{value}</text>'
        )

    bars = []
    for index, (year, count) in enumerate(zip(years, counts)):
        x = left + index * slot_width + (slot_width - bar_width) / 2
        bar_height = plot_height * count / maximum if count else 2
        y = bottom - bar_height
        bars.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{bar_width:.1f}" '
            f'height="{bar_height:.1f}" rx="5" fill="url(#bar-gradient)" opacity="0.92">'
            f'<title>{year}: {count} public commits</title></rect>'
        )
        bars.append(
            f'<text x="{x + bar_width / 2:.1f}" y="{bottom + 24}" text-anchor="middle" '
            f'fill="#cbd5e1" font-size="11">{year}</text>'
        )
        if count:
            bars.append(
                f'<text x="{x + bar_width / 2:.1f}" y="{max(top - 8, y - 8):.1f}" '
                f'text-anchor="middle" fill="#e2e8f0" font-size="11">{count}</text>'
            )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title description">
  <title id="title">Public GitHub commits by year</title>
  <desc id="description">{total} public GitHub commit contributions attributed to {USERNAME}, from {first_year} through {current_year}.</desc>
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1220" />
      <stop offset="100%" stop-color="#111c32" />
    </linearGradient>
    <linearGradient id="bar-gradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" rx="18" fill="url(#background)" />
  <text x="32" y="42" fill="#f8fafc" font-size="18" font-weight="700" font-family="Segoe UI, Arial, sans-serif">PUBLIC COMMITS · ALL TIME</text>
  <text x="{width - 32}" y="42" text-anchor="end" fill="#c4b5fd" font-size="15" font-weight="600" font-family="Segoe UI, Arial, sans-serif">{total:,} commits</text>
  {''.join(grid)}
  {''.join(bars)}
  <text x="32" y="{height - 18}" fill="#94a3b8" font-size="11" font-family="Segoe UI, Arial, sans-serif">Public GitHub commit contributions across repositories · Updated by GitHub Actions</text>
</svg>
'''


def main():
    first_year = get_account_creation_year()
    current_year = datetime.now(timezone.utc).year
    commits_by_year = collect_yearly_commits(first_year, current_year)
    if not any(commits_by_year.values()):
        raise RuntimeError(f"No public GitHub commit contributions found for {USERNAME}.")

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(create_svg(commits_by_year), encoding="utf-8")
    print(
        f"Generated {OUTPUT_PATH}: {sum(commits_by_year.values())} public commit contributions "
        f"from {first_year} through {current_year}."
    )


if __name__ == "__main__":
    main()
