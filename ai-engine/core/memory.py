"""Keep the engine inside the 512 MB of its small server.

Decoded pictures are tens of MB each. glibc keeps freed blocks per thread instead of
returning them, so memory crept up with every try-on until the server was killed.
"""
import ctypes
import logging
import threading
from contextlib import contextmanager

logger = logging.getLogger(__name__)

# Only one picture is decoded, analysed and blended at a time. Never hold this during a
# Gemini call: those are slow and need no memory, so they can overlap.
_picture_lock = threading.RLock()

M_ARENA_MAX = -8


def _libc():
    try:
        libc = ctypes.CDLL("libc.so.6")
        return libc if hasattr(libc, "malloc_trim") else None
    except OSError:  # not glibc (macOS, Alpine): nothing to tune
        return None


_glibc = _libc()


def limit_arenas(count: int = 2) -> None:
    """Share a few malloc arenas between all threads. Call once, at startup."""
    if _glibc is not None:
        _glibc.mallopt(M_ARENA_MAX, count)


@contextmanager
def picture_work():
    """Run memory-heavy picture work one at a time, then hand freed memory back."""
    with _picture_lock:
        try:
            yield
        finally:
            if _glibc is not None:
                _glibc.malloc_trim(0)
