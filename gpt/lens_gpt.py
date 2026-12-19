"""Optional single-user loopback gateway for 灵镜体验台. Python 3.9+, stdlib."""
import http.client
import json
import os
from pathlib import Path
import re
import socket
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote

ADDRESS = ('127.0.0.1', 18753)
HOST = '%s:%d' % ADDRESS
ORIGIN = 'http://' + HOST
PAGE = Path(__file__).resolve().parents[1] / 'dist' / '灵镜体验台.html'
DEFAULT_MODEL = 'gpt-4.1-mini'
PROMPT = (
    '你是智能眼镜上的简明文字助手。默认用简体中文，直接回答。'
    '只输出纯文本，最多四行，每行不超过20个汉字，不使用表格或Markdown。'
    '只看到当前这一条文字，没有图像、麦克风、定位或历史。'
    '不能凭声音、摇动或历史猜出公平骰盅内的点数，不许承诺命中。'
    '涉及三骰时，三同号单列为围骰，其余4到10算小，11到17算大。'
    '计算概率时说明假设，不要推荐下注。'
)


class RequestFailure(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def to_json(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')


def short_text(text):
    lines = [' '.join(x.split()) for x in text.splitlines() if x.strip()]
    if not lines:
        raise RequestFailure(502, '没有可显示的文本，请换个简短的问题。')
    text = '\n'.join(lines[:4])
    if len(lines) > 4 or len(text) > 120:
        text = text[:119].rstrip() + '…'
    return text


def ask(question, key, model):
    # No redirects, configurable URLs, tools, files, history or automatic retries.
    body = to_json({'model': model, 'instructions': PROMPT, 'input': question,
                    'max_output_tokens': 300, 'store': False})
    conn = http.client.HTTPSConnection('api.openai.com', timeout=25)
    try:
        conn.request('POST', '/v1/responses', body=body, headers={
            'Authorization': 'Bearer ' + key,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        })
        reply = conn.getresponse()
        if reply.status != 200:
            msg = {
                400: '请确认模型支持 Responses API 和当前请求参数。',
                401: '请检查本机 API 密钥是否有效。',
                403: '请检查 API 访问权限与服务可用地区。',
                404: '请检查所选模型名称与访问权限。',
                429: '请检查 API 额度或稍后再试。',
            }.get(reply.status, '问答服务暂时不可用。')
            raise RequestFailure(502, msg)
        raw = reply.read(256 * 1024 + 1)
        if len(raw) > 256 * 1024:
            raise RequestFailure(502, '回复过长，请缩短问题。')
        result = json.loads(raw)
        if result.get('status') != 'completed':
            raise RequestFailure(502, '回复未完成，请简化问题或检查模型设置。')
        texts = []
        for item in result.get('output', []):
            if item.get('type') != 'message' or item.get('role') != 'assistant':
                continue
            for part in item.get('content', []):
                name = {'output_text': 'text', 'refusal': 'refusal'}.get(part.get('type'))
                if name and isinstance(part.get(name), str):
                    texts.append(part[name])
        return short_text('\n'.join(texts))
    except (OSError, http.client.HTTPException):
        raise RequestFailure(502, '连接超时或失败，请检查网络后再试。') from None
    except (ValueError, AttributeError, TypeError):
        raise RequestFailure(502, '服务回复格式有误。') from None
    finally:
        conn.close()


def unique_fields(items):
    if len(items) != len(dict(items)):
        raise ValueError
    return dict(items)


class Handler(BaseHTTPRequestHandler):
    server_version = 'Lens'
    sys_version = ''

    def log_message(self, *args):
        pass

    def respond(self, status, payload, mime='application/json; charset=utf-8'):
        data = payload if isinstance(payload, bytes) else to_json(payload)
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Content-Security-Policy',
                         "frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(data)

    def dispatch(self):
        if (self.client_address[0] != ADDRESS[0] or
                self.headers.get_all('Host') != [HOST] or
                self.headers.get_all('Origin', [ORIGIN]) != [ORIGIN] or
                self.headers.get('Sec-Fetch-Site', 'none') not in ('same-origin', 'none')):
            raise RequestFailure(403, '仅允许本机同源访问。')
        if self.command == 'GET':
            if self.path in ('/', '/' + quote(PAGE.name)):
                return self.respond(200, PAGE.read_bytes(), 'text/html; charset=utf-8')
            if self.path == '/api/status':
                return self.respond(200, {'enabled': bool(self.server.api_key)})
            raise RequestFailure(404, '未找到页面。')
        if self.path != '/api/ask':
            raise RequestFailure(404, '未找到接口。')
        if self.headers.get_all('Origin') != [ORIGIN]:
            raise RequestFailure(403, '请从问答服务主页提问。')
        types = self.headers.get_all('Content-Type', [])
        if (len(types) != 1 or not re.fullmatch(
                r'application/json(?:\s*;\s*charset\s*=\s*utf-8)?', types[0], re.I)):
            raise RequestFailure(415, '需要 UTF-8 JSON。')
        sizes = self.headers.get_all('Content-Length', [])
        if ('Transfer-Encoding' in self.headers or len(sizes) != 1
                or not re.fullmatch(r'[0-9]{1,4}', sizes[0]) or not 0 < int(sizes[0]) <= 6144):
            raise RequestFailure(413, '提交的内容过长或缺失。')
        try:
            raw = self.rfile.read(int(sizes[0]))
            if len(raw) != int(sizes[0]):
                raise ValueError
            obj = json.loads(raw.decode('utf-8'), object_pairs_hook=unique_fields)
            if not isinstance(obj, dict) or set(obj) != {'question'}:
                raise ValueError
            question = obj['question']
            if (not isinstance(question, str) or not question.strip() or len(question) > 400
                    or re.search(r'[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]', question)):
                raise ValueError
        except (ValueError, RecursionError):
            raise RequestFailure(400, '请输入 1 到 400 个字符的问题。') from None
        if not self.server.api_key:
            raise RequestFailure(503, '未配置 API 密钥，离线功能仍可使用。')
        if not self.server.one_at_a_time.acquire(blocking=False):
            raise RequestFailure(429, '请等当前回答结束。')
        try:
            answer = ask(question.strip(), self.server.api_key, self.server.model)
        finally:
            self.server.one_at_a_time.release()
        return self.respond(200, {'answer': answer})

    def handle_one(self):
        try:
            self.dispatch()
        except RequestFailure as exc:
            self.respond(exc.status, {'error': str(exc)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            self.respond(500, {'error': '本机问答发生错误。'})

    do_POST = do_GET = handle_one


class Server(ThreadingHTTPServer):
    allow_reuse_address = False

    def server_bind(self):
        if os.name == 'nt':
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

    def get_request(self):
        conn, address = super().get_request()
        conn.settimeout(6)
        return conn, address

    def handle_error(self, request, client_address):
        pass


def main():
    if not PAGE.is_file():
        sys.exit('请先在项目根目录运行 python build.py。')
    try:
        app = Server(ADDRESS, Handler)
    except OSError:
        sys.exit('未能打开本机 18753 端口。请先关闭其他问答窗口再重试。')
    with app:
        app.api_key = os.getenv('OPENAI_API_KEY', '').strip()
        if app.api_key and not re.fullmatch(r'[\x21-\x7e]+', app.api_key):
            sys.exit('本机 API 密钥格式异常，请检查环境变量。')
        app.model = os.getenv('OPENAI_MODEL', '').strip() or DEFAULT_MODEL
        app.one_at_a_time = threading.Lock()
        print('浏览器打开', ORIGIN + '/')
        print('已配置密钥，提问会联网并可能产生 API 费用。' if app.api_key else
              '没有配置密钥，只能使用离线功能。')
        print('按 Ctrl+C 停止服务。')
        try:
            app.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
