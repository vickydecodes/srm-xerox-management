from slowapi import Limiter
from slowapi.util import get_remote_address

# Shared limiter instance; matches Node two-tier limits:
# login: 15/15minutes, general API: 1500/15minutes
limiter = Limiter(key_func=get_remote_address, default_limits=["1500/15minutes"])
