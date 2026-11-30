#!/usr/bin/env python3
"""Fetch official MLB team and player season stats from statsapi.mlb.com.

Usage:
    python pipeline/fetch_mlb_stats.py --seasons 2023 2024 2025 2026
"""
from __future__ import annotations

import argparse
import json
import urllib.request
from pathlib import Path

BASE = "https://statsapi.mlb.com/api/v1"
ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "docs" / "data"


def get_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "PennantMath/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def to_float(val):
    if val is None or val == "":
        return None
    try:
        return float(str(val).strip())
    except (ValueError, TypeError):
        return None


def to_int(val):
    if val is None or val == "":
        return None
    try:
        return int(float(str(val).strip()))
    except (ValueError, TypeError):
        return None


def fetch_group_splits(season: int, group: str, player_pool: str = ""):
    pool_q = f"&playerPool={player_pool}" if player_pool else ""
    url = (
        f"{BASE}/stats?stats=season&group={group}&season={season}"
        f"&sportId=1&gameType=R&limit=200{pool_q}"
    )
    data = get_json(url)
    stats_list = data.get("stats") or []
    if not stats_list:
        return []
    return stats_list[0].get("splits") or []


def build_season_payload(season: int) -> dict:
    hit_teams = fetch_group_splits(season, "hitting")
    pit_teams = fetch_group_splits(season, "pitching")
    fld_teams = fetch_group_splits(season, "fielding")

    teams_by_id: dict[int, dict] = {}

    for sp in hit_teams:
        tid = (sp.get("team") or {}).get("id")
        if not tid:
            continue
        st = sp.get("stat") or {}
        gp = to_int(st.get("gamesPlayed")) or 0
        hr = to_int(st.get("homeRuns")) or 0
        so = to_int(st.get("strikeOuts")) or 0
        ab = to_int(st.get("atBats")) or 0
        pa = to_int(st.get("plateAppearances")) or 0
        teams_by_id[tid] = {
            "team_id": tid,
            "team_name": (sp.get("team") or {}).get("name"),
            "games": gp,
            "avg": to_float(st.get("avg")),
            "obp": to_float(st.get("obp")),
            "slg": to_float(st.get("slg")),
            "ops": to_float(st.get("ops")),
            "hr": hr,
            "hr_per_game": round(hr / gp, 2) if gp else None,
            "k_pct": round((so / pa) * 100, 1) if pa else None,
            "hits": to_int(st.get("hits")),
            "runs": to_int(st.get("runs")),
            "stolen_bases": to_int(st.get("stolenBases")),
            "at_bats": ab,
            "pa": pa,
        }

    for sp in pit_teams:
        tid = (sp.get("team") or {}).get("id")
        if not tid:
            continue
        st = sp.get("stat") or {}
        row = teams_by_id.setdefault(
            tid, {"team_id": tid, "team_name": (sp.get("team") or {}).get("name")}
        )
        row.update({
            "era": to_float(st.get("era")),
            "whip": to_float(st.get("whip")),
            "saves": to_int(st.get("saves")),
        })

    for sp in fld_teams:
        tid = (sp.get("team") or {}).get("id")
        if not tid:
            continue
        st = sp.get("stat") or {}
        row = teams_by_id.setdefault(
            tid, {"team_id": tid, "team_name": (sp.get("team") or {}).get("name")}
        )
        row.update({
            "fielding_pct": to_float(st.get("fielding")),
            "errors_official": to_int(st.get("errors")),
            "double_plays": to_int(st.get("doublePlays")),
        })

    team_rows = list(teams_by_id.values())
    hr_pg_vals = [r["hr_per_game"] for r in team_rows if r.get("hr_per_game") is not None]
    avg_vals = [r["avg"] for r in team_rows if r.get("avg") is not None]
    k_pct_vals = [r["k_pct"] for r in team_rows if r.get("k_pct") is not None]
    era_vals = [r["era"] for r in team_rows if r.get("era") is not None]

    league_summary = {
        "hr_per_game": round(sum(hr_pg_vals) / len(hr_pg_vals), 2) if hr_pg_vals else None,
        "avg": round(sum(avg_vals) / len(avg_vals), 3) if avg_vals else None,
        "k_pct": round(sum(k_pct_vals) / len(k_pct_vals), 1) if k_pct_vals else None,
        "era": round(sum(era_vals) / len(era_vals), 2) if era_vals else None,
    }

    hit_players_raw = fetch_group_splits(season, "hitting", player_pool="qualified")
    pit_players_raw = fetch_group_splits(season, "pitching", player_pool="qualified")

    hitters = []
    for sp in hit_players_raw:
        pl = sp.get("player") or {}
        tm = sp.get("team") or {}
        st = sp.get("stat") or {}
        hitters.append({
            "player": pl.get("fullName"),
            "team": tm.get("name"),
            "team_id": tm.get("id"),
            "avg": to_float(st.get("avg")),
            "ops": to_float(st.get("ops")),
            "hr": to_int(st.get("homeRuns")),
            "rbi": to_int(st.get("rbi")),
            "sb": to_int(st.get("stolenBases")),
        })

    pitchers = []
    for sp in pit_players_raw:
        pl = sp.get("player") or {}
        tm = sp.get("team") or {}
        st = sp.get("stat") or {}
        pitchers.append({
            "player": pl.get("fullName"),
            "team": tm.get("name"),
            "team_id": tm.get("id"),
            "era": to_float(st.get("era")),
            "whip": to_float(st.get("whip")),
            "so": to_int(st.get("strikeOuts")),
            "wins": to_int(st.get("wins")),
        })

    return {
        "season": season,
        "league": league_summary,
        "teams": teams_by_id,
        "leaders": {
            "top_ops": sorted([h for h in hitters if h.get("ops") is not None], key=lambda x: -x["ops"])[:5],
            "top_hr": sorted([h for h in hitters if h.get("hr") is not None], key=lambda x: -x["hr"])[:5],
            "best_era": sorted([p for p in pitchers if p.get("era") is not None], key=lambda x: x["era"])[:5],
            "top_so": sorted([p for p in pitchers if p.get("so") is not None], key=lambda x: -x["so"])[:5],
        },
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--seasons", nargs="+", type=int, required=True)
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    latest_payload = None
    for s in sorted(args.seasons):
        payload = build_season_payload(s)
        out_path = OUT_DIR / f"mlb_stats_{s}.json"
        out_path.write_text(json.dumps(payload, indent=2))
        print(f"Wrote {out_path}")
        latest_payload = payload

    if latest_payload is not None:
        (OUT_DIR / "mlb_stats.json").write_text(json.dumps(latest_payload, indent=2))


if __name__ == "__main__":
    main()
