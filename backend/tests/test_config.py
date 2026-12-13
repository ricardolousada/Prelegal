import pytest

from app.config import get_settings, parse_origins


def test_missing_or_blank_api_key_means_not_configured(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    assert get_settings().openrouter_api_key is None

    monkeypatch.setenv("OPENROUTER_API_KEY", "   ")
    assert get_settings().openrouter_api_key is None


def test_api_key_is_read_from_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", " sk-test ")

    assert get_settings().openrouter_api_key == "sk-test"


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("", ()),
        ("http://localhost:3000", ("http://localhost:3000",)),
        (" http://a.test , ,http://b.test ", ("http://a.test", "http://b.test")),
    ],
)
def test_parse_origins_splits_on_commas_and_ignores_blanks(
    raw: str, expected: tuple[str, ...]
) -> None:
    assert parse_origins(raw) == expected
