from uuid import uuid4

from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import SensorRecord


def test_auth_sensor_crud_undo_and_alert_queue():
    email = f"farmer-{uuid4().hex[:8]}@example.com"
    with TestClient(app) as client:
        response = client.post(
            "/api/auth/register",
            json={"email": email, "password": "panen-aman-2026"},
        )
        assert response.status_code == 201
        assert "niskala_session" in response.cookies

        assert client.get("/api/auth/me").json()["role"] == "farmer"
        seeded = client.post("/api/demo/seed")
        assert seeded.status_code == 201
        assert seeded.json()["count"] == 6
        overview = client.get("/api/dashboard").json()
        assert overview["critical_count"] == 1
        assert overview["warning_count"] == 2

        alerts = client.get("/api/alerts").json()
        assert len(alerts) >= 1
        first_alert = alerts[0]["id"]
        processed = client.post("/api/alerts/process-next")
        assert processed.status_code == 200
        assert processed.json()["alert"]["id"] == first_alert

        sensor = {
            "name": "Sensor Kelembapan Uji",
            "plot_name": "Petak Uji",
            "metric": "moisture",
            "value": 55,
            "unit": "%",
            "threshold_min": 35,
            "threshold_max": 75,
            "battery": 90,
        }
        created = client.post("/api/sensors", json=sensor)
        assert created.status_code == 201
        sensor_id = created.json()["id"]
        assert client.get(f"/api/sensors/{sensor_id}").json()["name"] == sensor["name"]
        with SessionLocal() as db:
            stored = db.get(SensorRecord, sensor_id)
            assert stored is not None
            assert sensor["name"] not in stored.encrypted_data

        changed = {**sensor, "name": "Sensor Diperbarui"}
        assert client.put(f"/api/sensors/{sensor_id}", json=changed).status_code == 200
        assert client.post("/api/undo").json()["action"] == "update"
        assert client.get(f"/api/sensors/{sensor_id}").json()["name"] == sensor["name"]

        assert client.delete(f"/api/sensors/{sensor_id}").status_code == 200
        assert client.get(f"/api/sensors/{sensor_id}").status_code == 404
        assert client.post("/api/undo").status_code == 200
        assert client.get(f"/api/sensors/{sensor_id}").status_code == 200

        assert client.post("/api/auth/logout").status_code == 200
        assert client.get("/api/dashboard").status_code == 401
        second_email = f"other-{uuid4().hex[:8]}@example.com"
        assert client.post(
            "/api/auth/register",
            json={"email": second_email, "password": "panen-aman-2026"},
        ).status_code == 201
        assert client.get("/api/dashboard").json()["sensor_count"] == 0
        assert client.get(f"/api/sensors/{sensor_id}").status_code == 404
        assert client.get("/api/admin/users").status_code == 403
