from fastapi import APIRouter
from datetime import datetime, timezone

router = APIRouter(tags=["Health"])

@router.get("/health")
def health_check():
    """Health status check for Python data processing microservice."""
    return {
        "status": "ok",
        "service": "clientsync-python-service",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "capabilities": [
            "data_profiling",
            "schema_validation",
            "transformation_pipeline",
            "duplicate_detection"
        ]
    }
