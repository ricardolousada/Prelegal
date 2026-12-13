from pathlib import Path
from typing import Any

from app.db import connect


def query(
    database_path: Path, sql: str, params: tuple[Any, ...] = ()
) -> list[tuple[Any, ...]]:
    """Runs one statement in its own connection, commits, and returns all rows."""
    connection = connect(database_path)
    try:
        rows = connection.execute(sql, params).fetchall()
        connection.commit()
        return rows
    finally:
        connection.close()


def insert_user(database_path: Path, email: str) -> None:
    query(
        database_path,
        "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
        (email, "Ada", "not-a-real-hash"),
    )


def count_users(database_path: Path) -> int:
    return int(query(database_path, "SELECT COUNT(*) FROM users")[0][0])
