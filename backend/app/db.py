"""SQLite access. The database is temporary: it is rebuilt from scratch on every startup."""

import sqlite3
from pathlib import Path

SCHEMA_SQL = """
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""


def connect(database_path: Path) -> sqlite3.Connection:
    return sqlite3.connect(database_path)


def reset_database(database_path: Path) -> None:
    """Deletes any existing database file and creates an empty one with the current schema."""
    database_path.parent.mkdir(parents=True, exist_ok=True)
    database_path.unlink(missing_ok=True)
    connection = connect(database_path)
    try:
        connection.executescript(SCHEMA_SQL)
    finally:
        connection.close()


def check_connection(database_path: Path) -> None:
    """Raises sqlite3.Error if the database is missing or its schema is not in place."""
    # Read-only URI mode so a missing file fails instead of being silently created.
    uri = f"{database_path.resolve().as_uri()}?mode=ro"
    connection = sqlite3.connect(uri, uri=True)
    try:
        connection.execute("SELECT 1 FROM users LIMIT 1").fetchall()
    finally:
        connection.close()
