import sqlite3
from pathlib import Path

import pytest

from app.db import check_connection, connect, reset_database
from tests.helpers import count_users, insert_user, query


def test_reset_creates_users_table_with_expected_columns(tmp_path: Path) -> None:
    database_path = tmp_path / "nested" / "dir" / "prelegal.db"
    reset_database(database_path)

    columns = [row[1] for row in query(database_path, "PRAGMA table_info(users)")]

    assert columns == ["id", "email", "name", "password_hash", "created_at"]


def test_reset_wipes_existing_data(tmp_path: Path) -> None:
    database_path = tmp_path / "prelegal.db"
    reset_database(database_path)
    insert_user(database_path, "ada@example.com")
    assert count_users(database_path) == 1

    reset_database(database_path)

    assert count_users(database_path) == 0


def test_reset_replaces_a_file_that_is_not_a_database(tmp_path: Path) -> None:
    database_path = tmp_path / "prelegal.db"
    database_path.write_text("garbage", encoding="utf-8")

    reset_database(database_path)

    assert count_users(database_path) == 0


def test_users_email_must_be_unique(tmp_path: Path) -> None:
    database_path = tmp_path / "prelegal.db"
    reset_database(database_path)
    insert_user(database_path, "ada@example.com")

    with pytest.raises(sqlite3.IntegrityError):
        insert_user(database_path, "ada@example.com")


def test_created_at_defaults_to_now(tmp_path: Path) -> None:
    database_path = tmp_path / "prelegal.db"
    reset_database(database_path)
    insert_user(database_path, "ada@example.com")

    created_at = query(database_path, "SELECT created_at FROM users")[0][0]

    assert created_at


def test_check_connection_passes_for_a_fresh_database(tmp_path: Path) -> None:
    database_path = tmp_path / "prelegal.db"
    reset_database(database_path)

    check_connection(database_path)


def test_check_connection_fails_for_a_missing_database_without_creating_it(
    tmp_path: Path,
) -> None:
    database_path = tmp_path / "missing.db"

    with pytest.raises(sqlite3.Error):
        check_connection(database_path)
    assert not database_path.exists()


def test_check_connection_fails_when_schema_is_missing(tmp_path: Path) -> None:
    database_path = tmp_path / "empty.db"
    connect(database_path).close()

    with pytest.raises(sqlite3.Error):
        check_connection(database_path)
