"""Export the Race Tracker replay and lap metrics for the static portfolio.

Run with Race Tracker's FastAPI service active and psycopg 3 installed.
PostgreSQL uses standard libpq settings (PGHOST, PGDATABASE, PGUSER, etc.).
No tables are created or updated. Only the exported JSON goes to the browser.
"""

import argparse
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb


DESTINATION = Path(__file__).resolve().parents[1] / "frontend/public/f1/carrera.json"
DRIVERS = [1, 3, 16, 11]


def metrics(drivers):
    laps = []
    for driver in drivers:
        pits = {stop["vuelta"] for stop in driver["pits"]}
        for lap in driver["vueltas"]:
            if lap["n"] not in pits:
                laps.append({"pilot": driver["numero"], "duration": lap["duracion"]})

    with psycopg.connect(row_factory=dict_row) as conn:
        conn.read_only = True
        return conn.execute(
            """
            SELECT pilot, count(*) AS laps, avg(duration) AS average, min(duration) AS fastest
            FROM jsonb_to_recordset(%s) AS lap(pilot int, duration double precision)
            WHERE duration > 0
            GROUP BY pilot
            ORDER BY average, pilot
            """,
            (Jsonb(laps),),
        ).fetchall()


def export(api, session):
    def get(route, **params):
        url = f"{api.rstrip('/')}/api/{route}?{urlencode(params)}"
        with urlopen(url, timeout=150) as response:
            return json.load(response)

    race = get("sesion", session_key=session)
    if race["sesion"] != "Race":
        raise ValueError("Selecciona una sesión de carrera.")
    key = race["session_key"]
    numbers = ",".join(map(str, DRIVERS))
    drivers = get("pilotos", session_key=key, numeros=numbers)
    if {d["numero"] for d in drivers} != set(DRIVERS):
        raise ValueError("La carrera no contiene a los cuatro pilotos de la demo.")
    positions = get("posiciones", session_key=key, numeros=numbers)
    for driver in drivers:
        number = driver["numero"]
        driver["posiciones"] = positions[str(number)]
        driver.update(get("vueltas", session_key=key, driver_number=number))
        gps = get("recorrido", session_key=key, driver_number=number)
        if not (len(gps["t"]) == len(gps["x"]) == len(gps["y"]) > 0 and driver["vueltas"]):
            raise ValueError(f"Telemetría incompleta para el piloto {number}.")
        driver["recorrido"] = gps

    data = {
        "sesion": race,
        "pilotos": drivers,
        "pista": get("pista", session_key=key, driver_number=11),
        "mensajes": get("mensajes", session_key=key),
        "metricas": metrics(drivers),
    }
    if not data["pista"] or len(data["metricas"]) != len(drivers):
        raise ValueError("Faltan datos para la repetición.")
    DESTINATION.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf8")
    print(race["gran_premio"], key, data["metricas"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="http://127.0.0.1:8001")
    parser.add_argument("--session", default="11436")
    args = parser.parse_args()
    export(args.api, args.session)
