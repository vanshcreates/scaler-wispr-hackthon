"""Single-command entrypoint for VaniKhata."""

from backend.config import PORT
from backend.server import run_server

if __name__ == "__main__":
    run_server(port=PORT)
