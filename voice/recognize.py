"""Offline Mandarin ASR for Windows x64. PCM must be 16 kHz s16le mono."""
import ctypes as C
from pathlib import Path
import json
import os
from array import array
import re

_HOME = Path(__file__).resolve().parent

def _library():
    folder = _HOME / 'lib' / 'vosk'
    with os.add_dll_directory(str(folder)):
        lib = C.CDLL(str(folder / 'libvosk.dll'))
    P, S, I, F = C.c_void_p, C.c_char_p, C.c_int, C.c_float
    for name,ret,args in [
        ('vosk_set_log_level',None,[I]),('vosk_model_new',P,[S]),
        ('vosk_model_free',None,[P]),('vosk_recognizer_new',P,[P,F]),
        ('vosk_recognizer_accept_waveform',I,[P,S,I]),
        ('vosk_recognizer_result',S,[P]),('vosk_recognizer_final_result',S,[P]),
        ('vosk_recognizer_free',None,[P])]:
        f=getattr(lib,name)
        f.restype, f.argtypes=ret,args
    lib.vosk_set_log_level(-1)
    return lib

class Engine:
    """Load a shared read-only acoustic model, isolate state per utterance."""
    def __init__(self):
        self._api = _library()
        path = _HOME/'vosk-model-small-cn-0.22'
        if not (path/'am'/'final.mdl').is_file():
            raise FileNotFoundError("缺少 Vosk 中文模型")
        self._model = self._api.vosk_model_new(str(path).encode('mbcs','strict'))
        if not self._model:
            raise RuntimeError("Vosk 中文模型加载失败")

    def transcribe(self,pcm):
        if not isinstance(pcm,bytes):
            raise TypeError("pcm 必须为 bytes")
        if len(pcm)%2:
            raise ValueError("s16le 字节长度须为偶数")
        if not pcm:
            return ""
        # Split actual pauses to reduce cross-speaker errors. No word substitution.
        start=0
        gap=0
        parts=[]
        for i in range(0,len(pcm),640):
            block=array("h",pcm[i:i+640])
            if max(map(abs,block),default=0)<145:
                gap+=1
            else:
                if gap>=19:
                    end=i-gap*640+3200
                    if end-start>=6400:
                        parts.append(self._segment(pcm[start:end]))
                    start=max(start,i-3200)
                gap=0
        end=min(len(pcm),len(pcm)-gap*640+3200)
        if end>start:
            parts.append(self._segment(pcm[start:end]))
        return "。".join(s for s in parts if s)

    def _segment(self,pcm):
        lib=self._api
        rec=lib.vosk_recognizer_new(self._model,16000.)
        if not rec:
            raise RuntimeError("无法创建语音识别器")
        parts=[]
        try:
            for start in range(0,len(pcm),4000):
                block=pcm[start:start+4000]
                rc=lib.vosk_recognizer_accept_waveform(rec,block,len(block))
                if rc < 0:
                    raise RuntimeError("音频解码失败")
                if rc:
                    parts.append(json.loads(lib.vosk_recognizer_result(rec))['text'])
            parts.append(json.loads(lib.vosk_recognizer_final_result(rec))['text'])
        finally:
            lib.vosk_recognizer_free(rec)
        return '。'.join(re.sub(r'(?<=[\u3400-\u9fff]) +(?=[\u3400-\u9fff])','',s.strip()) for s in parts if s.strip())

    def __del__(self):
        if getattr(self,'_model',None):
            self._api.vosk_model_free(self._model)
            self._model = None

