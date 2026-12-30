"""Run using python -m unittest discover -s tests -v.
Tests use a simulated speech model, not real speech inference.
"""
import json
import http.client
import shutil
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import patch
from pathlib import Path
from types import SimpleNamespace, ModuleType
import sys
import server
from roman import romanize

class TestCaptions(unittest.TestCase):
    def test_roman_hinglish(self):
        self.assertEqual(romanize("आप अपना AI सिस्टम बेहतर बनाओ।"),"aap apna AI system behtar banao.")
    def test_roman_urdu(self):
        self.assertEqual(romanize("آپ اپنا AI سسٹم بہتر بناؤ۔"),"aap apna AI system behtar banao.")
    def test_english_preserved(self):
        self.assertEqual(romanize("Hello bhai, AI editing"),"Hello bhai, AI editing")
    def test_grouping_preserves_word_timing(self):
        words=[{"text":w,"start":i*.4,"end":i*.4+.3} for i,w in enumerate(["Apna","AI","system","better","banao."])]
        cue=server.group_words(words)[0]
        self.assertEqual(cue["words"],words)
        self.assertEqual(cue["text"],"Apna AI system better banao.")
        self.assertEqual(cue["start"],0)
        self.assertAlmostEqual(cue["end"],1.9)
    def test_pause_splits_cues(self):
        self.assertEqual(len(server.group_words([{"text":"Hello","start":0,"end":.4},{"text":"world","start":1.2,"end":1.5}])),2)
    def test_invalid_words_skipped(self):
        self.assertEqual(server.group_words([{"text":"x","start":1,"end":.5},{"text":" ","start":0,"end":1}]),[])
    def test_transcribe_adapter_all_languages(self):
        # Explicitly simulated model; verifies route, romanization and timing only.
        module=ModuleType("faster_whisper")
        calls=[]
        class MockModel:
            def __init__(self,*args,**kwargs): pass
            def transcribe(self,*args,**kwargs):
                calls.append(kwargs)
                return [SimpleNamespace(words=[SimpleNamespace(word="آپ",start=0.1,end=0.3),SimpleNamespace(word="AI",start=0.4,end=0.6)])],SimpleNamespace(language="ur")
        module.WhisperModel=MockModel
        with patch.dict(sys.modules,{"faster_whisper":module}),patch.object(server,"MODEL",None):
            for mode,lang in [("en","en"),("hinglish",None),("hi","hi"),("ur","ur")]:
                result=server.transcribe("test-media",mode)
                self.assertEqual(calls[-1]["language"],lang)
                self.assertTrue(calls[-1]["word_timestamps"])
                self.assertEqual(result["cues"][0]["words"][0]["start"],.1)
                if mode!="en": self.assertEqual(result["cues"][0]["text"],"aap AI")

class TestLoopbackAndExport(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        cls.port=cls.srv.server_port
        cls.original_port=server.PORT
        server.PORT=cls.port
        cls.thread=threading.Thread(target=cls.srv.serve_forever,daemon=True)
        cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()
        server.PORT=cls.original_port
    def request(self,method,path,body=None,headers=None):
        conn=http.client.HTTPConnection("127.0.0.1",self.port,timeout=20)
        try:
            conn.request(method,path,body=body,headers=headers or {})
            r=conn.getresponse()
            return r.status,r.read(),r.getheader("Content-Type")
        finally: conn.close()
    def test_health(self):
        st,body,ct=self.request("GET","/api/health")
        self.assertEqual(st,200)
        self.assertTrue(json.loads(body)["local"])
        self.assertEqual(json.loads(body)["version"],"2.3")
    def test_foreign_origins_rejected(self):
        self.assertEqual(self.request("POST","/api/transcribe?language=en",b"x",{"Origin":"https://example.org"})[0],403)
    def test_cross_site_metadata_rejected(self):
        self.assertEqual(self.request("POST","/api/transcribe?language=en",b"x",{"Sec-Fetch-Site":"cross-site"})[0],403)
    def test_bad_media_content_type_rejected(self):
        self.assertEqual(self.request("POST","/api/transcribe?language=en",b"x",{"Content-Type":"text/html"})[0],415)
    def test_in_progress_job_rejected(self):
        server.JOB_LOCK.acquire()
        try:
            self.assertEqual(self.request("POST","/api/transcribe?language=en",b"x")[0],429)
        finally:
            server.JOB_LOCK.release()
    def test_directory_listing_disabled(self):
        self.assertEqual(self.request("GET","/fonts/")[0],404)
    def test_bad_mode(self):
        self.assertEqual(self.request("POST","/api/transcribe?language=xyz",b"x")[0],400)
    def test_missing_whisper_friendly_error(self):
        with patch.object(server,"find_spec",return_value=None):
            st,body,_=self.request("POST","/api/transcribe?language=hinglish",b"x")
            self.assertEqual(st,503)
            self.assertIn("launcher",json.loads(body)["error"])
    def test_mock_transcription_request(self):
        expected={"cues":[{"text":"apna AI","start":0,"end":1}],"language":"hi"}
        with patch.object(server,"find_spec",return_value=True),patch.object(server,"transcribe",return_value=expected) as transcribe:
            st,body,_=self.request("POST","/api/transcribe?language=hinglish",b"test input")
            self.assertEqual(st,200)
            self.assertEqual(json.loads(body),expected)
            self.assertEqual(transcribe.call_args.args[1],"hinglish")
    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"system FFmpeg and FFprobe needed")
    def test_real_mp4_conversion_with_audio(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"test.webm"
            out=Path(tmp)/"converted.mp4"
            # Video with a silent audio track, no copyrighted music.
            subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","color=c=black:s=320x568:r=30","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t","0.5","-c:v","libvpx","-c:a","libopus",str(path)],check=True,capture_output=True)
            st,body,typ=self.request("POST","/api/convert",path.read_bytes())
            self.assertEqual(st,200)
            self.assertEqual(typ,"video/mp4")
            out.write_bytes(body)
            probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(out)]))
            streams={s["codec_type"]:s for s in probe["streams"]}
            self.assertEqual(streams["video"]["codec_name"],"h264")
            self.assertEqual(streams["audio"]["codec_name"],"aac")
            self.assertEqual((streams["video"]["width"],streams["video"]["height"]),(320,568))

if __name__=="__main__":
    unittest.main()
