"""Runs evaluations in the background, because one takes minutes."""

import logging
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from threading import Lock
from uuid import uuid4

from fastapi import HTTPException

from api_schemas import EvaluationJob


logger = logging.getLogger("uvicorn.error")

# Older finished jobs are forgotten
MAX_JOBS = 200


class EvaluationJobs:
    """Keeps jobs in memory: they are lost when the engine restarts.

    Whoever starts a job has to save its result in the database.
    """

    def __init__(self):
        self._jobs: dict[str, EvaluationJob] = {}
        self._lock = Lock()

        # One at a time, since they would share the same rate limit
        self._pool = ThreadPoolExecutor(1)

    def start(self, file_name: str, work: Callable[[], dict]) -> EvaluationJob:
        """work returns {"information", "evaluation"}."""

        job = EvaluationJob(
            id=str(uuid4()),
            fileName=file_name,
            status="processing",
            createdAt=datetime.now(timezone.utc)
        )

        with self._lock:
            self._jobs[job.id] = job
            self._forget_old()

        self._pool.submit(self._run, job, work)

        return job

    def get(self, job_id: str) -> EvaluationJob | None:

        with self._lock:
            return self._jobs.get(job_id)

    def _run(self, job: EvaluationJob, work: Callable[[], dict]) -> None:

        try:
            result = {"status": "completed", **work()}
        except HTTPException as error:
            result = {"status": "failed", "error": error.detail}
        except Exception:
            logger.exception("Evaluation %s failed", job.id)
            result = {
                "status": "failed",
                "error": "The document could not be evaluated."
            }

        finished = EvaluationJob.model_validate({
            **job.model_dump(),
            **result,
            "finishedAt": datetime.now(timezone.utc)
        })

        # Replaced in one step, so that a reader never sees half a result
        with self._lock:
            self._jobs[job.id] = finished

    def _forget_old(self) -> None:

        finished = [
            job.id for job in self._jobs.values()
            if job.status != "processing"
        ]
        excess = max(0, len(self._jobs) - MAX_JOBS)

        for job_id in finished[:excess]:
            del self._jobs[job_id]


jobs = EvaluationJobs()
