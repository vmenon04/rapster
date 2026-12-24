"""
Simple in-memory rate limiter for development.
"""
import time
from typing import Optional, Any
from collections import defaultdict
from fastapi import HTTPException, status, Request
from app.logger import get_logger

logger = get_logger("rate_limiter")

# In-memory store for rate limiting
_memory_store = defaultdict(list)


class AsyncRateLimiter:
    """Simple async rate limiter using in-memory storage."""
    
    def __init__(self, max_requests: int = 100, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._last_cleanup = 0
        self._cleanup_interval = 300  # Cleanup memory store every 5 minutes
    
    async def _cleanup_memory_store(self):
        """Periodic cleanup of memory store to prevent memory leaks."""
        current_time = time.time()
        if current_time - self._last_cleanup > self._cleanup_interval:
            expired_keys = []
            for key, timestamps in _memory_store.items():
                # Clean old entries
                _memory_store[key] = [
                    req_time for req_time in timestamps
                    if current_time - req_time < self.window_seconds
                ]
                # Mark empty keys for removal
                if not _memory_store[key]:
                    expired_keys.append(key)
            
            # Remove empty keys
            for key in expired_keys:
                del _memory_store[key]
            
            self._last_cleanup = current_time
            if expired_keys:
                logger.debug(f"Cleaned up {len(expired_keys)} expired rate limit entries")
    
    async def check_rate_limit(self, client_id: str) -> bool:
        """Check if rate limit is exceeded."""
        current_time = time.time()
        key = f"rate_limit:{client_id}"
        
        # Periodic cleanup
        await self._cleanup_memory_store()
        
        # Clean old entries for this specific key
        _memory_store[key] = [
            req_time for req_time in _memory_store[key]
            if current_time - req_time < self.window_seconds
        ]
        
        # Check limit
        if len(_memory_store[key]) >= self.max_requests:
            return True
        
        # Add current request
        _memory_store[key].append(current_time)
        return False


def async_rate_limit(max_requests: int = 100, window_seconds: int = 60):
    """Async rate limiting dependency factory."""
    limiter = AsyncRateLimiter(max_requests, window_seconds)
    
    async def _rate_limit_dependency(request: Request):
        # Get client IP with proxy support
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            client_ip = forwarded_for.split(",")[0].strip()
        else:
            client_ip = request.client.host if request.client else "unknown"
        
        # Check rate limit
        if await limiter.check_rate_limit(client_ip):
            logger.warning(f"Rate limit exceeded for IP: {client_ip}")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please try again later.",
                headers={"Retry-After": str(window_seconds)}
            )
    
    return _rate_limit_dependency


def async_user_rate_limit(max_requests: int = 1000, window_seconds: int = 3600):
    """User-specific rate limiting (higher limits for authenticated users)."""
    limiter = AsyncRateLimiter(max_requests, window_seconds)
    
    async def _user_rate_limit_dependency(request: Request, current_user: Optional[Any] = None):
        # Use user ID if authenticated, otherwise fall back to IP
        if current_user and hasattr(current_user, 'id'):
            client_id = f"user:{current_user.id}"
        else:
            forwarded_for = request.headers.get("X-Forwarded-For")
            if forwarded_for:
                client_ip = forwarded_for.split(",")[0].strip()
            else:
                client_ip = request.client.host if request.client else "unknown"
            client_id = f"ip:{client_ip}"
        
        # Check rate limit
        if await limiter.check_rate_limit(client_id):
            user_info = f"user {current_user.id}" if current_user and hasattr(current_user, 'id') else f"IP {client_id}"
            logger.warning(f"User rate limit exceeded for {user_info}")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please try again later.",
                headers={"Retry-After": str(window_seconds)}
            )
    
    return _user_rate_limit_dependency


# Common rate limit configurations
rate_limit_normal = async_rate_limit(max_requests=100, window_seconds=60)  # 100 requests per minute
rate_limit_upload = async_rate_limit(max_requests=10, window_seconds=60)   # 10 uploads per minute
rate_limit_strict = async_rate_limit(max_requests=30, window_seconds=60)   # 30 requests per minute
rate_limit_user_normal = async_user_rate_limit(max_requests=1000, window_seconds=3600)  # 1000 per hour
rate_limit_user_upload = async_user_rate_limit(max_requests=50, window_seconds=3600)    # 50 uploads per hour
