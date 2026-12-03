import psycopg
from pydantic import BaseModel, Field
from typing import Literal
from fastapi import Request
from fastapi.responses import JSONResponse


from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.database import get_connection

app = FastAPI(title="Predictive Maintenance API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

@app.exception_handler(psycopg.OperationalError)
async def database_error_handler(
    request: Request,
    exc: psycopg.OperationalError
):
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Database temporarily unavailable"
        }
    )


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/readings")
def get_readings(
    limit: int = Query(10, ge=1, le=100),
    offset: int = Query(0, ge=0)
):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT * FROM public.machine_readings
            ORDER BY udi
            LIMIT %s OFFSET %s
            """,
            (limit, offset)
        ).fetchall()

    return {
        "count": len(rows),
        "readings": rows
    }


@app.get("/api/summary")
def get_summary():
    with get_connection() as connection:
        result = connection.execute(
            """
            SELECT
                COUNT(*) AS total_records,
                COALESCE(SUM(failure), 0) AS failure_count
            FROM public.machine_readings
            """
        ).fetchone()

    total = result["total_records"]
    failures = result["failure_count"]

    failure_rate = (
        round(failures / total * 100, 2)
        if total > 0 else 0.0
    )

    return {
        "total_records": total,
        "failure_count": failures,
        "failure_rate": failure_rate
    }

@app.get("/api/machines")
def get_machines(limit: int = Query(10, ge=1, le=100)):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT * FROM public.machine_readings
            ORDER BY udi
            LIMIT %s
            """,
            (limit,)
        ).fetchall()

    return {
        "count": len(rows),
        "machines": rows
    }

@app.get("/api/machines/{udi}")
def get_machine(udi: int):
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT * FROM public.machine_readings
            WHERE udi = %s
            """,
            (udi,)
        ).fetchone()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Machine record not found"
        )

    return row

class PredictionInput(BaseModel):
    machine_type: Literal["L", "M", "H"]
    air_temperature: float = Field(gt=0)
    process_temperature: float = Field(gt=0)
    rotational_speed: int = Field(gt=0)
    torque: float = Field(ge=0)
    tool_wear: int = Field(ge=0)

class PredictionResponse(BaseModel):
    failure_probability: float = Field(ge=0, le=1)
    predicted_failure: bool
    model_version: str
    risk_level: Literal["Low", "Medium", "High"]
    is_mock: bool


@app.post("/api/predict", response_model=PredictionResponse)
def predict_failure(data: PredictionInput):
    return {
        "failure_probability": 0.15,
        "predicted_failure": False,
        "model_version": "mock-v1",
        "risk_level": "Low",
        "is_mock": True
    }