"""Use Redis when available and a local SQLite cache otherwise."""

from contextlib import closing
from fnmatch import fnmatchcase
import json
import sqlite3
import time

import redis

from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)


class Cache:
    def __init__(self):
        self.client = None
        self.path = settings.data_directory / "cache.sqlite3"
        if settings.redis_url.strip():
            try:
                client = redis.from_url(
                    settings.redis_url.strip(),
                    decode_responses=True,
                    socket_connect_timeout=2,
                    socket_timeout=2,
                )
                client.ping()
                self.client = client
            except (redis.RedisError, ValueError):
                logger.warning("Redis unavailable; using local SQLite storage.")

    @property
    def is_connected(self):
        return self.client is not None

    def _open(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self.path)
        connection.execute(
            "CREATE TABLE IF NOT EXISTS cache "
            "(key TEXT PRIMARY KEY, value TEXT NOT NULL, expires REAL NOT NULL)"
        )
        return connection

    def set(self, key, value, ttl_seconds=300):
        encoded = json.dumps(value)
        if self.client is not None:
            return bool(self.client.setex(key, ttl_seconds, encoded))
        with closing(self._open()) as connection, connection:
            connection.execute("DELETE FROM cache WHERE expires <= ?", (time.time(),))
            connection.execute(
                "INSERT OR REPLACE INTO cache VALUES (?, ?, ?)",
                (key, encoded, time.time() + ttl_seconds),
            )
        return True

    def get(self, key):
        if self.client is not None:
            value = self.client.get(key)
        else:
            with closing(self._open()) as connection:
                row = connection.execute(
                    "SELECT value FROM cache WHERE key = ? AND expires > ?", (key, time.time())
                ).fetchone()
            value = row[0] if row else None
        return json.loads(value) if value is not None else None

    def keys(self, pattern):
        if self.client is not None:
            return list(self.client.scan_iter(match=pattern))
        with closing(self._open()) as connection:
            rows = connection.execute("SELECT key FROM cache WHERE expires > ?", (time.time(),))
            return [key for (key,) in rows if fnmatchcase(key, pattern)]

    def delete(self, key):
        if self.client is not None:
            return bool(self.client.delete(key))
        with closing(self._open()) as connection, connection:
            return bool(connection.execute("DELETE FROM cache WHERE key = ?", (key,)).rowcount)

    def delete_pattern(self, pattern):
        return sum(self.delete(key) for key in self.keys(pattern))


cache = Cache()
