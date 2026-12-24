if __name__ == "__main__" and not __package__:
    import sys
    from pathlib import Path

    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from threading import RLock
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Cookie
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import (
    ACCESS_TOKEN_MINUTES,
    APP_ENV,
    FRONTEND_ORIGIN,
    validate_settings,
)
from app.database import Base, SessionLocal, engine, get_db
from app.models import AlertRecord, SensorRecord, User, utc_now
from app.schemas import LoginInput, RegisterInput, SensorInput
from app.security import (
    create_access_token,
    decode_access_token,
    decrypt_json,
    encrypt_json,
    hash_password,
    verify_password,
)
from app.structures import (
    ActionStack,
    AlertQueue,
    CircularArray,
    LinkedSensorList,
    binary_search,
    linear_search,
    merge_sort,
)

METRICS = {
    "moisture": "Kelembapan",
    "water_level": "Tinggi air",
    "ph": "pH tanah",
    "nitrogen": "Nitrogen",
}
STATUS_ORDER = {"Penting": 0, "Waspada": 1, "Normal": 2}
COOKIE_NAME = "niskala_session"


class UserState:
    def __init__(self) -> None:
        self.sensors: LinkedSensorList[dict] = LinkedSensorList()
        self.alerts: AlertQueue[dict] = AlertQueue()
        self.actions: ActionStack[dict] = ActionStack(50)


states: dict[int, UserState] = {}
state_lock = RLock()


def _associated_data(kind: str, record_id: str, owner_id: int) -> str:
    return f"{kind}:{record_id}:owner:{owner_id}"


def _read_sensor(record: SensorRecord) -> dict:
    return decrypt_json(
        record.encrypted_data, _associated_data("sensor", record.id, record.owner_id)
    )


def _read_alert(record: AlertRecord) -> dict:
    return decrypt_json(
        record.encrypted_data, _associated_data("alert", record.id, record.owner_id)
    )


def _load_states(db: Session) -> None:
    states.clear()
    for record in db.scalars(select(SensorRecord).order_by(SensorRecord.created_at, SensorRecord.id)):
        state = states.setdefault(record.owner_id, UserState())
        state.sensors.append(_read_sensor(record))
    for record in db.scalars(
        select(AlertRecord)
        .where(AlertRecord.state == "queued")
        .order_by(AlertRecord.created_at, AlertRecord.id)
    ):
        state = states.setdefault(record.owner_id, UserState())
        state.alerts.enqueue(_read_alert(record))


def _state_for(user_id: int) -> UserState:
    return states.setdefault(user_id, UserState())


def _sensor_status(sensor: dict) -> str:
    value = sensor["value"]
    minimum = sensor["threshold_min"]
    maximum = sensor["threshold_max"]
    margin = (maximum - minimum) * 0.1
    if sensor["battery"] <= 10 or value < minimum - margin or value > maximum + margin:
        return "Penting"
    if (
        sensor["battery"] <= 20
        or value < minimum
        or value > maximum
        or value - minimum <= margin
        or maximum - value <= margin
    ):
        return "Waspada"
    return "Normal"


def _serialize_sensor(sensor: dict) -> dict:
    values = {**sensor, "status": _sensor_status(sensor)}
    values["trend"] = CircularArray(values=values.get("history", [])).trend()
    return values


def _normalize_sensor(data: SensorInput, sensor_id: str | None = None) -> dict:
    history = CircularArray(values=data.history)
    history.append(data.value)
    return {
        "id": sensor_id or f"NF-{uuid4().hex[:8].upper()}",
        "name": data.name.strip(),
        "plot_name": data.plot_name.strip(),
        "metric": data.metric,
        "metric_label": METRICS[data.metric],
        "value": data.value,
        "unit": data.unit.strip(),
        "threshold_min": data.threshold_min,
        "threshold_max": data.threshold_max,
        "battery": data.battery,
        "history": history.to_list(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


def _save_sensor(db: Session, owner_id: int, sensor: dict) -> SensorRecord:
    record = db.get(SensorRecord, sensor["id"])
    encrypted = encrypt_json(
        sensor, _associated_data("sensor", sensor["id"], owner_id)
    )
    if record is None:
        record = SensorRecord(
            id=sensor["id"],
            owner_id=owner_id,
            encrypted_data=encrypted,
        )
        db.add(record)
    else:
        if record.owner_id != owner_id:
            raise HTTPException(status_code=404, detail="Sensor tidak ditemukan.")
        record.encrypted_data = encrypted
        record.updated_at = utc_now()
    return record


def _queue_alert(db: Session, owner_id: int, sensor: dict) -> dict | None:
    severity = _sensor_status(sensor)
    if severity == "Normal":
        return None
    alert_id = uuid4().hex
    suggestion = {
        "Penting": "Periksa sensor dan kondisi lahan sekarang.",
        "Waspada": "Pantau kembali kondisi lahan pada pemeriksaan berikutnya.",
    }[severity]
    alert = {
        "id": alert_id,
        "sensor_id": sensor["id"],
        "sensor_name": sensor["name"],
        "plot_name": sensor["plot_name"],
        "severity": severity,
        "message": f"{sensor['metric_label']} {sensor['value']} {sensor['unit']} berada di luar atau dekat batas.",
        "suggestion": suggestion,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "channel_status": "Kanal eksternal belum dikonfigurasi",
    }
    db.add(
        AlertRecord(
            id=alert_id,
            owner_id=owner_id,
            sensor_id=sensor["id"],
            encrypted_data=encrypt_json(
                alert, _associated_data("alert", alert_id, owner_id)
            ),
        )
    )
    return alert


def _current_user(
    access_token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: Session = Depends(get_db),
) -> User:
    if not access_token:
        raise HTTPException(status_code=401, detail="Silakan masuk terlebih dahulu.")
    try:
        claims = decode_access_token(access_token)
        user_id = int(claims["sub"])
    except (ValueError, KeyError, TypeError):
        raise HTTPException(status_code=401, detail="Sesi tidak valid atau telah berakhir.")
    user = db.get(User, user_id)
    if user is None or claims.get("role") != user.role:
        raise HTTPException(status_code=401, detail="Sesi tidak valid atau telah berakhir.")
    return user


def _require_admin(user: User = Depends(_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Akses khusus administrator.")
    return user


def _set_session_cookie(response: Response, user: User) -> None:
    token = create_access_token(user.id, user.role)
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        secure=APP_ENV == "production",
        samesite="strict",
        max_age=ACCESS_TOKEN_MINUTES * 60,
        path="/",
    )


@asynccontextmanager
async def lifespan(_: FastAPI):
    validate_settings()
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        with state_lock:
            _load_states(db)
    yield


app = FastAPI(title="NiskalaFarm Monitor API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterInput, response: Response, db: Session = Depends(get_db)):
    email = str(payload.email).strip().lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Email sudah terdaftar.")
    user = User(email=email, password_hash=hash_password(payload.password), role="farmer")
    db.add(user)
    db.commit()
    db.refresh(user)
    with state_lock:
        states[user.id] = UserState()
    _set_session_cookie(response, user)
    return {"id": user.id, "email": user.email, "role": user.role}


@app.post("/api/auth/login")
def login(payload: LoginInput, response: Response, db: Session = Depends(get_db)):
    email = str(payload.email).strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(user.password_hash, payload.password):
        raise HTTPException(status_code=401, detail="Email atau kata sandi tidak sesuai.")
    _set_session_cookie(response, user)
    return {"id": user.id, "email": user.email, "role": user.role}


@app.post("/api/auth/logout")
def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/", samesite="strict")
    return {"message": "Anda telah keluar."}


@app.get("/api/auth/me")
def me(user: User = Depends(_current_user)):
    return {"id": user.id, "email": user.email, "role": user.role}


@app.get("/api/admin/users")
def list_users(
    _: User = Depends(_require_admin), db: Session = Depends(get_db)
):
    users = db.scalars(select(User).order_by(User.id)).all()
    return [{"id": user.id, "email": user.email, "role": user.role} for user in users]


@app.get("/api/dashboard")
def dashboard(user: User = Depends(_current_user)):
    with state_lock:
        state = _state_for(user.id)
        sensors = [_serialize_sensor(sensor) for sensor in state.sensors.to_list()]
        return {
            "sensor_count": len(sensors),
            "critical_count": sum(sensor["status"] == "Penting" for sensor in sensors),
            "warning_count": sum(sensor["status"] == "Waspada" for sensor in sensors),
            "normal_count": sum(sensor["status"] == "Normal" for sensor in sensors),
            "queued_alerts": state.alerts.size,
            "undo_available": len(state.actions) > 0,
            "sensors": sensors,
        }


@app.get("/api/sensors")
def list_sensors(
    sort_by: str = Query(default="latest", pattern="^(status|name|latest|battery)$"),
    direction: str = Query(default="asc", pattern="^(asc|desc)$"),
    q: str | None = Query(default=None, max_length=100),
    user: User = Depends(_current_user),
):
    with state_lock:
        sensors = _state_for(user.id).sensors.to_list()
        if q:
            matches = linear_search(sensors, q)
            if q.upper().startswith("NF-"):
                found = binary_search(merge_sort(sensors, lambda item: item["id"]), q.upper())
                sensors = [found] if found else matches
            else:
                sensors = matches
        keys = {
            "status": lambda item: STATUS_ORDER[_sensor_status(item)],
            "name": lambda item: item["name"].casefold(),
            "latest": lambda item: item["updated_at"],
            "battery": lambda item: item["battery"],
        }
        sensors = merge_sort(sensors, keys[sort_by])
        if direction == "desc":
            sensors.reverse()
        return [_serialize_sensor(sensor) for sensor in sensors]


@app.get("/api/sensors/{sensor_id}")
def get_sensor(sensor_id: str, user: User = Depends(_current_user)):
    with state_lock:
        sensors = merge_sort(
            _state_for(user.id).sensors.to_list(), lambda item: item["id"]
        )
        sensor = binary_search(sensors, sensor_id.upper())
        if sensor is None:
            raise HTTPException(status_code=404, detail="Sensor tidak ditemukan.")
        return _serialize_sensor(sensor)


@app.post("/api/sensors", status_code=status.HTTP_201_CREATED)
def create_sensor(
    payload: SensorInput,
    user: User = Depends(_current_user),
    db: Session = Depends(get_db),
):
    sensor = _normalize_sensor(payload)
    with state_lock:
        state = _state_for(user.id)
        if state.sensors.get(sensor["id"]) is not None:
            raise HTTPException(status_code=409, detail="ID sensor sudah digunakan.")
        try:
            _save_sensor(db, user.id, sensor)
            alert = _queue_alert(db, user.id, sensor)
            db.commit()
        except Exception:
            db.rollback()
            raise
        state.sensors.append(sensor)
        state.actions.push({"kind": "create", "sensor": sensor})
        if alert:
            state.alerts.enqueue(alert)
    return _serialize_sensor(sensor)


@app.put("/api/sensors/{sensor_id}")
def update_sensor(
    sensor_id: str,
    payload: SensorInput,
    user: User = Depends(_current_user),
    db: Session = Depends(get_db),
):
    sensor_id = sensor_id.upper()
    with state_lock:
        state = _state_for(user.id)
        current = state.sensors.get(sensor_id)
        if current is None:
            raise HTTPException(status_code=404, detail="Sensor tidak ditemukan.")
        updated = _normalize_sensor(
            payload.model_copy(update={"history": current["history"]}), sensor_id
        )
        history = CircularArray(values=current["history"])
        history.append(payload.value)
        updated["history"] = history.to_list()
        try:
            _save_sensor(db, user.id, updated)
            alert = _queue_alert(db, user.id, updated)
            db.commit()
        except Exception:
            db.rollback()
            raise
        index, previous = state.sensors.replace(sensor_id, updated)
        state.actions.push(
            {"kind": "update", "sensor": previous, "index": index}
        )
        if alert:
            state.alerts.enqueue(alert)
    return _serialize_sensor(updated)


@app.delete("/api/sensors/{sensor_id}")
def delete_sensor(
    sensor_id: str,
    user: User = Depends(_current_user),
    db: Session = Depends(get_db),
):
    sensor_id = sensor_id.upper()
    with state_lock:
        state = _state_for(user.id)
        current = state.sensors.get(sensor_id)
        if current is None:
            raise HTTPException(status_code=404, detail="Sensor tidak ditemukan.")
        try:
            record = db.get(SensorRecord, sensor_id)
            if record is None or record.owner_id != user.id:
                raise HTTPException(status_code=404, detail="Sensor tidak ditemukan.")
            db.delete(record)
            db.commit()
        except Exception:
            db.rollback()
            raise
        index, removed = state.sensors.remove(sensor_id)
        state.actions.push(
            {"kind": "delete", "sensor": removed, "index": index}
        )
    return {"message": "Sensor berhasil dihapus.", "id": sensor_id}


@app.post("/api/undo")
def undo(user: User = Depends(_current_user), db: Session = Depends(get_db)):
    with state_lock:
        state = _state_for(user.id)
        if len(state.actions) == 0:
            raise HTTPException(status_code=409, detail="Tidak ada aksi untuk dibatalkan.")
        action = state.actions.pop()
        sensor = action["sensor"]
        try:
            if action["kind"] == "create":
                record = db.get(SensorRecord, sensor["id"])
                if record is not None and record.owner_id == user.id:
                    db.delete(record)
            elif action["kind"] == "update":
                _save_sensor(db, user.id, sensor)
            elif action["kind"] == "delete":
                _save_sensor(db, user.id, sensor)
            db.commit()
        except Exception:
            db.rollback()
            state.actions.push(action)
            raise
        if action["kind"] == "create":
            state.sensors.remove(sensor["id"])
        elif action["kind"] == "update":
            state.sensors.replace(sensor["id"], sensor)
        else:
            state.sensors.insert(action["index"], sensor)
    return {"message": "Aksi terakhir berhasil dibatalkan.", "action": action["kind"]}


@app.get("/api/alerts")
def list_alerts(user: User = Depends(_current_user)):
    with state_lock:
        return _state_for(user.id).alerts.to_list()


@app.post("/api/alerts/process-next")
def process_next_alert(user: User = Depends(_current_user), db: Session = Depends(get_db)):
    with state_lock:
        state = _state_for(user.id)
        if state.alerts.size == 0:
            raise HTTPException(status_code=409, detail="Antrean peringatan kosong.")
        alert = state.alerts.front.value
        record = db.get(AlertRecord, alert["id"])
        if record is None or record.owner_id != user.id or record.state != "queued":
            raise HTTPException(status_code=409, detail="Antrean peringatan tidak sinkron.")
        record.state = "processed"
        db.commit()
        processed = state.alerts.dequeue()
    return {"message": "Peringatan ditandai telah ditinjau.", "alert": processed}


@app.post("/api/demo/seed", status_code=status.HTTP_201_CREATED)
def seed_demo(user: User = Depends(_current_user), db: Session = Depends(get_db)):
    examples = [
        ("Sensor Kelembapan Utara", "Petak Utara", "moisture", 38, "%", 40, 70, 82, [52, 49, 47, 44, 41]),
        ("Sensor Tinggi Air", "Sawah Timur", "water_level", 15, "cm", 20, 45, 76, [34, 30, 26, 22]),
        ("Sensor pH Tanah", "Petak Tengah", "ph", 6.4, "pH", 5.5, 7.0, 94, [6.1, 6.2, 6.3, 6.4]),
        ("Sensor Nitrogen", "Petak Selatan", "nitrogen", 28, "mg/kg", 20, 45, 68, [25, 26, 27, 28]),
        ("Sensor Kelembapan Barat", "Petak Barat", "moisture", 56, "%", 40, 70, 19, [59, 58, 57, 56]),
        ("Sensor Kelembapan Timur", "Petak Timur", "moisture", 61, "%", 40, 70, 88, [58, 59, 60, 61]),
    ]
    with state_lock:
        state = _state_for(user.id)
        if state.sensors.size:
            raise HTTPException(status_code=409, detail="Data contoh hanya dapat dimuat ke lahan kosong.")
        sensors = [
            _normalize_sensor(
                SensorInput(
                    name=name,
                    plot_name=plot,
                    metric=metric,
                    value=value,
                    unit=unit,
                    threshold_min=minimum,
                    threshold_max=maximum,
                    battery=battery,
                    history=history,
                )
            )
            for name, plot, metric, value, unit, minimum, maximum, battery, history in examples
        ]
        alerts = []
        try:
            for sensor in sensors:
                _save_sensor(db, user.id, sensor)
                alert = _queue_alert(db, user.id, sensor)
                if alert:
                    alerts.append(alert)
            db.commit()
        except Exception:
            db.rollback()
            raise
        for sensor in sensors:
            state.sensors.append(sensor)
            state.actions.push({"kind": "create", "sensor": sensor})
        for alert in alerts:
            state.alerts.enqueue(alert)
    return {"message": "Enam sensor simulasi ditambahkan.", "count": len(sensors)}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
