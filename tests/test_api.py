import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from backend import main


class AdapterTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        database = Path(self.tmp.name) / "test.sqlite"
        with main.sqlite3.connect(database) as db:
            db.execute("create table datasets(id text primary key, saved real, body text)")
        self.patch = patch.object(main, "DB", database)
        self.patch.start()
        self.addCleanup(self.patch.stop)

    def test_source_and_cache(self):
        sample = dict(source="test", series=[["2020", 1]], dataStatus="HISTORICAL")
        with patch.object(main, "observations", AsyncMock(return_value=sample)) as fetch:
            first = self.client.get("/api/data").json()
            second = self.client.get("/api/data").json()
            self.assertEqual(first["fx"]["dataStatus"], "HISTORICAL")
            self.assertEqual(second["fx"]["dataStatus"], "CACHED")
            self.assertEqual(fetch.await_count, 2)
        with main.sqlite3.connect(main.DB) as db:
            db.execute("update datasets set saved=0")
        with patch.object(main, "observations", AsyncMock(side_effect=ValueError())):
            stale = self.client.get("/api/data").json()
            self.assertEqual(stale["gdp"]["dataStatus"], "CACHED")

    def test_no_key(self):
        with patch.dict(main.os.environ, {"OPENAI_API_KEY": ""}):
            self.assertFalse(self.client.get("/api/health").json()["assistant"])
            body = {"history": [{"role": "user", "content": "markets"}], "context": {}}
            self.assertEqual(self.client.post("/api/copilot", json=body).status_code, 503)
            body["history"][0]["role"] = "system"
            self.assertEqual(self.client.post("/api/copilot", json=body).status_code, 422)

    def test_provider_down(self):
        with patch.object(main, "observations", AsyncMock(side_effect=ValueError())):
            data = self.client.get("/api/data").json()
            self.assertEqual(data["gdp"]["dataStatus"], "UNAVAILABLE")
            self.assertFalse(data["gdp"]["series"])
