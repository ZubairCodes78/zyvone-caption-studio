"""Best-effort offline Hindi/Urdu transliteration. Not translation.
English Latin tokens are preserved; unvocalized Urdu requires editorial review.
"""
import json
import re
import unicodedata
from pathlib import Path

DATA=json.loads((Path(__file__).resolve().parent/"dist"/"roman-map.json").read_text(encoding="utf-8"))
TOKENS=re.compile(r"[\u0900-\u0963\u0966-\u097f]+|[\u0620-\u065f\u0660-\u0669\u0670-\u06d3\u06f0-\u06f9]+")
PUNCT=str.maketrans({"।":".","॥":".","،":",","۔":".","؟":"?"})

def romanize(text):
    def convert(match):
        token=match.group()
        lang="hi" if "\u0900" <= token[0] <= "\u097f" else "ur"
        d=DATA[lang]
        if token in d["words"]:
            return d["words"][token]
        if lang=="ur":
            return "".join(d["letters"].get(c,c) for c in token)
        out=[]
        i=0
        while i<len(token):
            ch=token[i]
            nxt=token[i+1:i+2]
            if ch in d["consonants"]:
                out.append(d["consonants"][ch])
                if nxt=="़":
                    i+=1
                    nxt=token[i+1:i+2]
                if nxt and nxt!="्" and nxt not in d["marks"]:
                    out.append("a")
            elif ch not in ("्","़"):
                out.append(d["marks"].get(ch,d["letters"].get(ch,ch)))
            i+=1
        return "".join(out)
    return TOKENS.sub(convert,unicodedata.normalize("NFC",text)).translate(PUNCT)
