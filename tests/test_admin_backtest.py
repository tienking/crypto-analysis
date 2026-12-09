"""Admin "run backtest now": systemctl is faked, nothing is started for real."""
import os

os.environ.setdefault("MONGODB_URL", "mongodb://localhost:1")
os.environ.setdefault("JWT_SECRET", "test-secret")

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

import api
from auth import create_token

URL = "/api/crypto-analysis/admin/backtest"


@pytest.fixture
def fake(monkeypatch):
    calls, state = [], {"is-active": (3, "inactive"), "start": (0, ""), "is-enabled": (0, "enabled"),
                        # real systemd 255 output (next/left/last in µs since the epoch)
                        "list-timers": (0, '[{"next":1795306500000000,"left":1795306500000000,'
                                           '"last":1794702307000000,"passed":0,'
                                           '"unit":"crypto-analysis-reweight.timer",'
                                           '"activates":"crypto-analysis-reweight.service"}]'), "enable": (0, ""), "disable": (0, "")}

    async def systemctl(*args):
        calls.append(args)
        if args[0] in ("enable", "disable"):  # what systemd would now report
            state["is-enabled"] = (0 if args[0] == "enable" else 1, args[0] + "d")
        return state[args[0]]
    monkeypatch.setattr(api, "_systemctl", systemctl)
    app = FastAPI()
    app.include_router(api.router)
    c = TestClient(app)
    c.headers["Authorization"] = "Bearer " + create_token("admin")
    return c, calls, state


def test_needs_an_admin_token(fake):
    c, calls, _ = fake
    assert TestClient(c.app).post(URL + "/run").status_code in (401, 403)
    assert calls == []


def test_starts_the_systemd_unit_without_blocking(fake):
    c, calls, _ = fake
    r = c.post(URL + "/run")
    assert r.status_code == 200 and r.json() == {"state": "running"}
    assert calls[-1] == ("start", "--no-block", api.REWEIGHT_UNIT)


@pytest.mark.parametrize("out,state", [("activating", "running"), ("inactive", "idle"), ("failed", "failed")])
def test_state_maps_systemd(fake, out, state):
    c, _, st = fake
    st["is-active"] = (0 if out == "activating" else 3, out)
    assert c.get(URL).json()["state"] == state


def test_refuses_a_second_run(fake):
    c, calls, st = fake
    st["is-active"] = (0, "activating")
    r = c.post(URL + "/run")
    assert r.status_code == 409 and not any(a[0] == "start" for a in calls)


def test_without_systemd_it_says_so(fake):
    c, _, st = fake
    st["is-active"] = (-1, "No such file or directory")
    st["is-enabled"] = (-1, "No such file or directory")
    assert c.get(URL).json() == {"state": "unavailable", "schedule": {"enabled": None, "next": None}}
    assert c.post(URL + "/run").status_code == 503


def test_a_failed_start_is_reported(fake):
    c, _, st = fake
    st["start"] = (1, "Access denied")
    r = c.post(URL + "/run")
    assert r.status_code == 503 and "Access denied" in r.json()["detail"]


def test_state_includes_the_schedule(fake):
    c, _, _ = fake
    assert c.get(URL).json()["schedule"] == {"enabled": True, "next": "2026-11-22T00:15:00Z"}


def test_turns_the_weekly_run_off_and_on(fake):
    c, calls, _ = fake
    r = c.put(URL + "/schedule", json={"enabled": False})
    assert r.status_code == 200 and r.json() == {"schedule": {"enabled": False, "next": None}}
    assert ("disable", "--now", api.REWEIGHT_TIMER) in calls
    r = c.put(URL + "/schedule", json={"enabled": True})
    assert r.json()["schedule"]["enabled"] is True
    assert ("enable", "--now", api.REWEIGHT_TIMER) in calls
    # Only the timer is touched: a running backtest is never stopped.
    assert not any(a[0] in ("stop", "kill") or api.REWEIGHT_UNIT in a for a in calls if a[0] != "is-active")


def test_schedule_needs_an_admin_token(fake):
    c, calls, _ = fake
    assert TestClient(c.app).put(URL + "/schedule", json={"enabled": False}).status_code in (401, 403)
    assert calls == []


def test_schedule_without_a_timer(fake):
    c, calls, st = fake
    st["is-enabled"] = (1, "Failed to get unit file state: No such file")
    assert c.get(URL).json()["schedule"] == {"enabled": None, "next": None}
    assert c.put(URL + "/schedule", json={"enabled": False}).status_code == 503
    assert not any(a[0] == "disable" for a in calls)


def test_a_failed_schedule_change_is_reported(fake):
    c, _, st = fake
    st["disable"] = (1, "Access denied")
    r = c.put(URL + "/schedule", json={"enabled": False})
    assert r.status_code == 503 and "Access denied" in r.json()["detail"]


def test_state_changes_go_through_sudo_when_not_root():
    # The service runs as its own user: start/enable/disable need sudo (exact commands
    # allowed in /etc/sudoers.d/crypto-analysis); reads stay plain systemctl.
    assert api._systemctl_cmd(("start", "--no-block", api.REWEIGHT_UNIT), euid=999) == \
        ["sudo", "-n", "systemctl", "start", "--no-block", api.REWEIGHT_UNIT]
    assert api._systemctl_cmd(("enable", "--now", api.REWEIGHT_TIMER), euid=999)[:3] == \
        ["sudo", "-n", "systemctl"]
    assert api._systemctl_cmd(("is-active", api.REWEIGHT_UNIT), euid=999) == \
        ["systemctl", "is-active", api.REWEIGHT_UNIT]
    assert api._systemctl_cmd(("start", "--no-block", api.REWEIGHT_UNIT), euid=0)[0] == "systemctl"


def test_no_next_run_when_systemd_lists_none(fake):
    # Enabled but nothing due (list-timers prints []), or output that is not JSON at all:
    # the schedule still answers, without a next run.
    c, _, st = fake
    for out in ("[]", "Sun 2026-12-13 00:15:00 UTC", '[{"unit":"crypto-analysis-reweight.timer","next":0}]'):
        st["list-timers"] = (0, out)
        assert c.get(URL).json()["schedule"] == {"enabled": True, "next": None}
