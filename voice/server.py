"""Loopback-only Mandarin demo, no remote services and no audio storage."""
import os,sys,secrets,threading,json,array,struct,math
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from recognize import Engine
MAX = 32000 * 120
TOKEN = secrets.token_hex(24)
LOCK = threading.Lock()
def segments(pcm):
    # 20 ms RMS. Close after a 340 ms pause, keep neighbouring soft phonemes.
    values=array.array('h',pcm)
    blocks=[values[i:i+320] for i in range(0,len(values),320)]
    levels=[math.sqrt(sum(v*v for v in b)/max(1,len(b))) for b in blocks]
    start=last=None
    threshold=max(75,min(320,max(levels,default=0)*.026))
    for i,v in enumerate(levels+[0]*18):
        if v>=threshold:
            if start is None:start=i
            last=i
        if start is not None and (i-last>=17 or i-start>1020):
            if last-start>=4:
                a=max(0,start-5);b=min(len(blocks),last+7)
                yield a/50,b/50,pcm[a*640:b*640]
            start=last=None

def transcribe(model,pcm):
    arr=[]
    for a,b,chunk in segments(pcm):
        line=model.transcribe(chunk).strip()
        if line:arr.append([a,b,line])
    return arr

class Voice(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def setup(self):
        super().setup()
        self.connection.settimeout(12)
    def reply(self,status,body,mime='text/plain; charset=utf-8'):
        if isinstance(body,str):body=body.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; connect-src 'self'; script-src 'self' 'unsafe-inline' blob:; worker-src blob:; img-src 'self' data: blob:; font-src data:; media-src 'self' blob: data:; style-src 'unsafe-inline'")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.headers.get('Host')!=self.server.host:return self.reply(403,b'')
        if self.path=='/':
            page=self.server.html.replace('</head>',f'<meta name="lj-voice" content="{TOKEN}"></head>')
            return self.reply(200,page,'text/html; charset=utf-8')
        self.reply(404,b'')
    def do_POST(self):
        if self.path!='/listen' or self.headers.get('Host')!=self.server.host or self.headers.get('Origin')!=f'http://{self.server.host}' or self.headers.get('X-Lingjing')!=TOKEN:return self.reply(403,b'')
        if self.headers.get('Content-Type')!='application/octet-stream':return self.reply(415,b'')
        try:n=int(self.headers.get('Content-Length',''))
        except ValueError:return self.reply(400,b'')
        if n>MAX or n<2 or n%2:return self.reply(413,b'')
        pcm=self.rfile.read(n)
        if len(pcm)!=n:return self.reply(400,b'')
        try:
            with LOCK:result=transcribe(self.server.model,pcm)
        except Exception:return self.reply(500,'音频解码失败')
        self.reply(200,json.dumps(result,ensure_ascii=False),'application/json; charset=utf-8')

def main():
    os.chdir(HERE)
    web=HERE.parent/'灵镜体验台.html'
    if not web.exists():web=HERE.parent/'dist'/'灵镜体验台.html'
    with ThreadingHTTPServer(('127.0.0.1',0),Voice) as http:
        http.host='127.0.0.1:%d'%http.server_port
        http.html=web.read_text('utf8')
        http.model=Engine()
        url='http://'+http.host+'/#pitch'
        print(url,flush=True)
        print('灵镜 · 投资人模式　关闭此窗口即可停止本地语音服务。',flush=True)
        if '--no-browser' not in sys.argv:
            import webbrowser
            webbrowser.open(url)
        try:http.serve_forever()
        except KeyboardInterrupt:pass
if __name__=='__main__':main()

