from fastapi import FastAPI

from app.api.learning import router as learning_router
from app.api.interview import router as interview_router


app = FastAPI(
    title="PrepareWise ML Service",
    description=(
        "FastAPI service for PrepareWise Learning Mode "
        "and Interview Mode."
    ),
    version="1.0.0",
)


app.include_router(
    learning_router,
    prefix="/learning",
    tags=["Learning Mode"],
)

app.include_router(
    interview_router,
    prefix="/interview",
    tags=["Interview Mode"],
)


@app.get(
    "/",
    summary="Health check",
    description="Check whether the PrepareWise ML service is running.",
)
def health_check():
    """Return the service status."""

    return {
        "status": "ok",
        "service": "PrepareWise ML Service",
    }