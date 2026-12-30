"""Loopback-only local caption processing. Video files never leave this machine."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from importlib.util import find_spec
import json
import math
import os
import shutil
import subprocess
import threading
import sys
import webbrowser
from urllib.parse import urlsplit, parse_qs
from roman import romanize

BASE = Path(__file__).resolve().parent
HOST, PORT = "127.0.0.1", 8767
MAX_UPLOAD = 512 * 1024 * 1024
MODEL = None
MODEL_LOCK = threading.Lock()
VERSION = '2.3'
JOB_LOCK = threading.BoundedSemaphore(1)

def group_words(words):
    """Group actual speech timings into readable caption cues."""
    result, chunk = [], []
    def flush():
        if chunk:
            result.append({"text": " ".join(w["text"] for w in chunk),
                           "start": chunk[0]["start"], "end": chunk[-1]["end"],
                           "words": chunk.copy()})
            chunk.clear()
    for word in words:
        text = str(word["text"]).strip()
        start, end = float(word["start"]), float(word["end"])
        if not text or not math.isfinite(start) or not math.isfinite(end) or end <= start:
            continue
        if chunk and (start - chunk[-1]["end"] > .6 or len(chunk) >= 5 or
                      end - chunk[0]["start"] > 3.3 or
                      len(" ".join(w["text"] for w in chunk)) + len(text) > 42):
            flush()
        chunk.append({"text": text, "start": start, "end": end})
        if text.endswith((".", "!", "?")) and len(chunk) >= 2:
            flush()
    flush()
    return result

def transcribe(path, mode='en'):
    global MODEL
    from faster_whisper import WhisperModel
    with MODEL_LOCK:
        if MODEL is None:
            MODEL = WhisperModel(os.environ.get("CAPTION_MODEL", "small"),
                                 device="cpu", compute_type="int8")
        language = {"en":"en","hi":"hi","ur":"ur","hinglish":None}[mode]
        # Transcribe rather than translate. The multilingual model preserves spoken language;
        # a Roman output prompt encourages code-switching, with a deterministic fallback below.
        prompt = None if mode == "en" else "Aaj hum ek AI tool use karenge. Yeh video editing aur business ke liye useful hai."
        segments, info = MODEL.transcribe(str(path), language=language, task="transcribe",
                                         initial_prompt=prompt, word_timestamps=True, vad_filter=True)
        words = [dict(text=w.word, start=w.start, end=w.end)
                 for segment in segments for w in (segment.words or [])
                 if w.start is not None and w.end is not None]
    if mode != "en":
        for w in words:
            w["text"] = romanize(w["text"])
    return {"cues": group_words(words), "language": info.language, "caption_mode": mode}

def ffmpeg_path():
    """Use a system FFmpeg or the known Python wheel's bundled binary."""
    ff = shutil.which("ffmpeg")
    if ff:
        return ff
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except (ImportError, RuntimeError, OSError):
        return None

def convert(input_path, output_path):
    ff = ffmpeg_path()
    if not ff:
        raise RuntimeError("FFmpeg unavailable. Run the Studio launcher to install imageio-ffmpeg, or install system FFmpeg.")
    subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-y", "-i", str(input_path),
                    "-map", "0:v:0", "-map", "0:a:0?", "-c:v", "libx264", "-preset", "fast",
                    "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", str(output_path)],
                   check=True, timeout=1800, capture_output=True)

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE / "dist"), **kwargs)
    def setup(self):
        self.request.settimeout(45)
        super().setup()
    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        super().end_headers()
    def list_directory(self, path):
        self.send_error(404, "Not found")
        return None
    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)
    def trusted(self):
        host = self.headers.get("Host", "")
        origin = self.headers.get("Origin")
        fetch_site = self.headers.get("Sec-Fetch-Site", "")
        return host in (f"127.0.0.1:{PORT}", f"localhost:{PORT}") and (
            not origin or origin == f"http://{host}") and fetch_site not in ("cross-site", "same-site")
    def do_GET(self):
        if not self.trusted():
            return self.reply(403, {"error":"Loopback requests only."})
        if self.path == "/api/health":
            return self.reply(200, {"local":True, "whisper":find_spec("faster_whisper") is not None,
                                    "ffmpeg":ffmpeg_path() is not None, "version":VERSION, "model_loaded":MODEL is not None})
        return super().do_GET()
    def do_HEAD(self):
        if not self.trusted():
            return self.send_error(403, "Loopback requests only")
        return super().do_HEAD()
    def do_POST(self):
        if not self.trusted():
            return self.reply(403, {"error":"Loopback requests only."})
        if self.headers.get("Transfer-Encoding"):
            return self.reply(400, {"error":"Unsupported transfer encoding."})
        content_type = self.headers.get("Content-Type")
        if content_type and content_type.split(";", 1)[0].lower() != "application/octet-stream":
            return self.reply(415, {"error":"Unsupported request content type."})
        if not JOB_LOCK.acquire(blocking=False):
            return self.reply(429, {"error":"Studio is busy. Wait for the current job."})
        try:
            return self.process_post()
        finally:
            JOB_LOCK.release()
    def process_post(self):
        if not self.trusted():
            return self.reply(403, {"error":"Loopback requests only."})
        route = urlsplit(self.path)
        if route.path not in ("/api/transcribe", "/api/convert"):
            return self.reply(404, {"error":"Unknown endpoint."})
        mode = parse_qs(route.query).get("language", ["en"])[0]
        if route.path == "/api/transcribe":
            if mode not in ("en", "hinglish", "hi", "ur"):
                return self.reply(400, {"error":"Unknown caption language."})
            if find_spec("faster_whisper") is None:
                return self.reply(503, {"error":"Run the Studio launcher to install the speech model package."})
        if route.path == "/api/convert" and not ffmpeg_path():
            return self.reply(503, {"error":"FFmpeg unavailable. Run the Studio launcher."})
        try:
            length = int(self.headers.get("Content-Length", "-1"))
            if length <= 0 or length > MAX_UPLOAD:
                return self.reply(413, {"error":"Choose a video smaller than 512 MB."})
            with TemporaryDirectory(prefix="zyvone-") as tmp:
                path = Path(tmp) / "input.media"
                with path.open("wb") as f:
                    remaining = length
                    while remaining:
                        data = self.rfile.read(min(remaining, 1024 * 1024))
                        if not data:
                            raise ValueError("Incomplete upload.")
                        f.write(data)
                        remaining -= len(data)
                if route.path == "/api/transcribe":
                    return self.reply(200, transcribe(path, mode))
                out = Path(tmp) / "captioned.mp4"
                convert(path, out)
                self.send_response(200)
                self.send_header("Content-Type", "video/mp4")
                self.send_header("Content-Length", str(out.stat().st_size))
                self.end_headers()
                with out.open("rb") as f:
                    shutil.copyfileobj(f, self.wfile)
        except (BrokenPipeError, ConnectionResetError):
            return
        except subprocess.TimeoutExpired:
            self.reply(504, {"error":"Video conversion timed out; try a shorter clip."})
        except subprocess.CalledProcessError:
            self.reply(422, {"error":"FFmpeg could not convert the recording."})
        except (ValueError, TimeoutError):
            self.reply(400, {"error":"Invalid or incomplete upload."})
        except Exception:
            self.reply(500, {"error":"Local processing failed. Check the media and try again."})

if __name__ == "__main__":
    url = f"http://{HOST}:{PORT}"
    with ThreadingHTTPServer((HOST, PORT), Handler) as httpd:
        print(f"ZYVONE Caption Studio v{VERSION}: {url}", flush=True)
        if "--open" in sys.argv:
            threading.Timer(.35, lambda: webbrowser.open(url)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("Studio closed.")
