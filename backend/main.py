"""Loopback API. Only named providers, no user-supplied fetch URLs."""
import asyncio
import csv
import io
import json
import os
import sqlite3
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
DB = ROOT / ".local" / "series.sqlite"
DB.parent.mkdir(exist_ok=True)
app = FastAPI(title="AURORA")
from .copilot import router
app.include_router(router)
with sqlite3.connect(DB) as db:
    db.execute("create table if not exists datasets(id text primary key, saved real, body text)")


async def observations(name: str):
    async with httpx.AsyncClient(timeout=9, follow_redirects=True) as client:
        if name == "fx":
            url = "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A"
            r = await client.get(url, params={"lastNObservations": 260, "format": "csvdata"})
            r.raise_for_status()
            series = sorted([[row["TIME_PERIOD"], float(row["OBS_VALUE"])]
                             for row in csv.DictReader(io.StringIO(r.text)) if row.get("OBS_VALUE")])
            source = "ECB · EXR.D.USD.EUR.SP00.A"
            desc = "European Central Bank reference rate, USD per EUR"
            unit, frequency, level = "USD/EUR", "business day", "currency area"
        else:
            url = "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD"
            async def country(code):
                r = await client.get(f"https://api.worldbank.org/v2/country/{code}/indicator/NY.GDP.MKTP.CD?format=json")
                r.raise_for_status()
                return [[row["date"], float(row["value"]), code] for row in r.json()[1]
                        if row["value"] is not None and int(row["date"]) >= 2010]
            groups = await asyncio.gather(*(country(c) for c in ("AUS", "CHN", "USA")))
            series = sorted(sum(groups, []))
            source = "World Bank · World Development Indicators · NY.GDP.MKTP.CD"
            desc = "GDP in current USD, unadjusted for inflation"
            unit, frequency, level = "USD", "annual", "country"
    if not series:
        raise ValueError("empty series")
    return dict(source=source, timestamp=series[-1][0], frequency=frequency, unit=unit,
                geographicLevel=level, currency="USD", dataStatus="HISTORICAL", url=url,
                lastUpdated=datetime.now(timezone.utc).isoformat(), methodology=desc, series=series)


async def dataset(name: str):
    with sqlite3.connect(DB) as db:
        cached = db.execute("select saved,body from datasets where id=?", (name,)).fetchone()
    if not cached or time.time() - cached[0] > 21600:
        try:
            data = await observations(name)
            with sqlite3.connect(DB) as db:
                db.execute("insert or replace into datasets values(?,?,?)", (name, time.time(), json.dumps(data)))
            return data
        except (httpx.HTTPError, ValueError, TypeError, KeyError, IndexError):
            pass
    if cached:
        return {**json.loads(cached[1]), "dataStatus": "CACHED"}
    return dict(dataStatus="UNAVAILABLE", series=[], source="ECB" if name == "fx" else "World Bank")


@app.get("/api/data")
async def data():
    fx, gdp = await asyncio.gather(dataset("fx"), dataset("gdp"))
    return {"fx": fx, "gdp": gdp}


@app.get("/api/health")
def health():
    return {"ok": True, "assistant": bool(os.getenv("OPENAI_API_KEY"))}


if os.getenv("AURORA_STATIC") == "1":
    app.mount("/", StaticFiles(directory=ROOT / "dist", html=True), name="static")
