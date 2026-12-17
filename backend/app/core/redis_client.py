import hashlib

import redis

from app.core.config import settings


redis_client = None

if settings.REDIS_URL:
    redis_client = redis.Redis.from_url(
        settings.REDIS_URL,
        decode_responses=True,
        socket_connect_timeout=3,
        socket_timeout=3,
        health_check_interval=30,
    )


def get_redis():
    return redis_client


def _login_key(ip_address: str) -> str:
    ip_hash = hashlib.sha256(
        ip_address.encode("utf-8")
    ).hexdigest()

    return f"datatrust:login:{ip_hash}"


def check_login_limit(ip_address: str) -> bool:
    if redis_client is None:
        return True

    attempts = redis_client.get(_login_key(ip_address))
    return int(attempts or 0) < settings.LOGIN_RATE_LIMIT


def record_failed_login(ip_address: str) -> None:
    if redis_client is None:
        return

    key = _login_key(ip_address)

    with redis_client.pipeline(transaction=True) as pipe:
        pipe.incr(key)
        pipe.expire(
            key,
            settings.LOGIN_RATE_WINDOW_SECONDS,
            nx=True
        )
        pipe.execute()


def reset_login_limit(ip_address: str) -> None:
    if redis_client is None:
        return

    redis_client.delete(_login_key(ip_address))
