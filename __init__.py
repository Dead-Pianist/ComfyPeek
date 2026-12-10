__version__ = "1.5.0"
NODE_CLASS_MAPPINGS = {}
WEB_DIRECTORY = "./web"
__all__ = ["NODE_CLASS_MAPPINGS", "WEB_DIRECTORY"]

import json
from pathlib import Path
from aiohttp import web
from server import PromptServer

_path = Path(__file__).with_name("settings.json")
_defaults = {"enabled": True, "shortcut": "Alt", "hover": True, "dim": True, "opacity": 0.5, "sensitivity": 1.6, "bypass": "Control"}

def _clean(data):
    if not isinstance(data, dict):
        raise ValueError("Expected object")
    result = dict(_defaults)
    for k in ("enabled", "hover", "dim"):
        if isinstance(data.get(k), bool): result[k] = data[k]
    for k, lo, hi in (("opacity", 0, 1), ("sensitivity", .5, 3)):
        v = data.get(k)
        if isinstance(v, (int, float)) and not isinstance(v, bool) and lo <= v <= hi: result[k] = v
    for k in ("shortcut", "bypass"):
        v = data.get(k)
        if isinstance(v, str) and 0 < len(v) <= 32: result[k] = v
    return result

@PromptServer.instance.routes.get('/comfypeek/settings')
async def get_settings(request):
    try:
        return web.json_response({"settings": _clean(json.loads(_path.read_text(encoding='utf-8'))) if _path.exists() else None}, headers={'Cache-Control':'no-store'})
    except (OSError, ValueError):
        return web.json_response({"error":"Settings file unreadable"}, status=500)

@PromptServer.instance.routes.post('/comfypeek/settings')
async def save_settings(request):
    try:
        data = _clean(await request.json())
        tmp = _path.with_suffix('.tmp')
        tmp.write_text(json.dumps(data, indent=2), encoding='utf-8')
        tmp.replace(_path)
        return web.json_response({"ok": True})
    except (ValueError, TypeError):
        return web.json_response({"error":"Invalid settings"}, status=400)
    except OSError:
        return web.json_response({"error":"Settings folder is not writable"}, status=500)
