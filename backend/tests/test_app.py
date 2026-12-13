from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.dependencies import get_app_settings
from app.main import create_app
from tests.helpers import query


def test_health_reports_ok_when_database_is_ready(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_health_reports_503_when_database_is_gone(
    client: TestClient, settings: Settings
) -> None:
    settings.database_path.unlink()

    response = client.get("/api/health")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unavailable"}


def test_startup_recreates_the_database(settings: Settings) -> None:
    settings.database_path.parent.mkdir(parents=True)
    query(settings.database_path, "CREATE TABLE leftover (id INTEGER)")

    with TestClient(create_app(settings)):
        tables = {
            row[0]
            for row in query(settings.database_path, "SELECT name FROM sqlite_master")
        }

    assert "users" in tables
    assert "leftover" not in tables


def test_serves_login_page_at_root(client: TestClient) -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert "login page" in response.text


def test_serves_app_page_as_directory_index(client: TestClient) -> None:
    response = client.get("/app/")

    assert response.status_code == 200
    assert "app page" in response.text


def test_redirects_app_without_trailing_slash(client: TestClient) -> None:
    response = client.get("/app", follow_redirects=False)

    assert response.status_code in (307, 308)
    assert response.headers["location"].endswith("/app/")


def test_unknown_page_returns_exported_404_page(client: TestClient) -> None:
    response = client.get("/does-not-exist")

    assert response.status_code == 404
    assert "not found page" in response.text


def test_unknown_api_route_returns_json_404(client: TestClient) -> None:
    response = client.get("/api/does-not-exist")

    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")
    assert "detail" in response.json()


@pytest.mark.parametrize(
    "method", ["HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
)
def test_unknown_api_route_is_json_404_for_every_method(
    client: TestClient, method: str
) -> None:
    response = client.request(method, "/api/does-not-exist")

    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")


def test_api_works_without_a_frontend_build(api_only_client: TestClient) -> None:
    assert api_only_client.get("/api/health").status_code == 200
    assert api_only_client.get("/").status_code == 404


def test_health_uses_settings_from_the_dependency(
    settings: Settings, tmp_path: Path
) -> None:
    app = create_app(settings)
    elsewhere = Settings(database_path=tmp_path / "elsewhere.db", static_dir=tmp_path)
    app.dependency_overrides[get_app_settings] = lambda: elsewhere

    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 503
