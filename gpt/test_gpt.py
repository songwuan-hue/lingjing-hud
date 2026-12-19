"""Offline self-test. Loopback HTTP; the upstream HTTPS transport is replaced.
No real API key, internet access, camera permission or payment needed.
"""
import json
import threading
import unittest
import http.client
from unittest.mock import patch
import lens_gpt as app


class Stub:
    calls = []
    status = 200
    def __init__(self, hostname, timeout):
        self.hostname = hostname

    def request(self, verb, path, body, headers):
        Stub.calls.append((self.hostname, verb, path, json.loads(body), headers))

    def getresponse(self):
        return self

    def read(self, limit):
        return app.to_json({'status': 'completed', 'output': [
            {'type': 'reasoning'},
            {'type': 'message', 'role': 'assistant', 'content': [
                {'type': 'output_text', 'text': '第一行\n第二行\n第三行\n第四行\n第五行'}]}]})

    def close(self):
        pass


class Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mocked = patch.object(app.http.client, 'HTTPSConnection', Stub)
        cls.mocked.start()
        cls.app = app.Server(('127.0.0.1', 0), app.Handler)
        cls.app.one_at_a_time = threading.Lock()
        cls.app.model = app.DEFAULT_MODEL
        cls.app.api_key = ''
        cls.thread = threading.Thread(target=cls.app.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.app.shutdown()
        cls.app.server_close()
        cls.thread.join()
        cls.mocked.stop()

    def setUp(self):
        Stub.calls.clear()
        Stub.status = 200
        self.app.api_key = 'fake-test-value'

    def try_http(self, path='/api/ask', verb='POST', body=None, extra=None):
        fields = {'Host': app.HOST, 'Origin': app.ORIGIN, 'Content-Type': 'application/json'}
        if extra:
            fields.update(extra)
        data = app.to_json({'question': '怎样计算？'}) if body is None else body
        conn = http.client.HTTPConnection(*self.app.server_address, timeout=4)
        try:
            conn.request(verb, path, body=data if verb == 'POST' else None,
                         headers={k: v for k, v in fields.items() if v is not None})
            response = conn.getresponse()
            self.assertIsNone(response.getheader('Access-Control-Allow-Origin'))
            raw = response.read()
            self.assertNotIn(b'fake-test-value', raw)
            return response.status, raw
        finally:
            conn.close()

    def test_offline(self):
        self.app.api_key = ''
        self.assertEqual(self.try_http('/api/status','GET'), (200,b'{"enabled":false}'))
        self.assertEqual(self.try_http()[0], 503)
        self.assertFalse(Stub.calls)

    def test_same_origin(self):
        for headers, expected in [
            ({'Origin': None},403), ({'Origin':'null'},403), ({'Host':'localhost'},403),
            ({'Origin':'https://example.org'},403), ({'Sec-Fetch-Site':'cross-site'},403),
            ({'Content-Type':'text/plain'},415), ({'Content-Type':'text/html'},415)]:
            self.assertEqual(self.try_http(extra=headers)[0], expected)
        self.assertEqual(self.try_http('/api/ask','OPTIONS')[0], 501)
        self.assertEqual(self.try_http('/api/ask','GET')[0], 404)
        self.assertEqual(self.try_http('/lens_gpt.py','GET')[0], 404)
        self.assertEqual(self.try_http('/?x','GET')[0], 404)
        self.assertFalse(Stub.calls)

    def test_only_page(self):
        with patch.object(type(app.PAGE), 'read_bytes', return_value=b'demo'):
            self.assertEqual(self.try_http('/','GET',extra={'Origin':None}), (200,b'demo'))

    def test_input(self):
        for data in [b'1',b'{}',b'[]',b'\xff',b'{"question":"x","question":"y"}',
                     b'{"question":"\\ud800"}',b'{"question":" ","more":1}',
                     app.to_json({'question':'空'*401})]:
            self.assertEqual(self.try_http(body=data)[0],400)
        self.assertEqual(self.try_http(body=b'1'*6400)[0],413)
        with self.app.one_at_a_time:
            self.assertEqual(self.try_http()[0],429)
        self.assertFalse(Stub.calls)

    def test_ask(self):
        self.assertEqual(self.try_http('/api/status','GET'), (200,b'{"enabled":true}'))
        status, raw = self.try_http(body=app.to_json({'question':'问'*400}))
        self.assertEqual(status,200)
        self.assertEqual(json.loads(raw)['answer'],'第一行\n第二行\n第三行\n第四行…')
        self.assertEqual(len(Stub.calls),1)
        self.assertEqual(Stub.calls[0][0:3], ('api.openai.com','POST','/v1/responses'))
        self.assertFalse(Stub.calls[0][3]['store'])
        self.assertEqual(Stub.calls[0][3]['input'],'问'*400)
        self.assertEqual(Stub.calls[0][4]['Authorization'],'Bearer fake-test-value')

    def test_failure(self):
        for code in (301,400,401,403,404,429,500):
            Stub.status=code
            self.assertEqual(self.try_http()[0],502)
        self.assertEqual(len(Stub.calls),7)


if __name__ == '__main__':
    unittest.main(verbosity=2)
