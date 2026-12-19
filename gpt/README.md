# 可选文字问答

在仓库根目录运行 `python build.py` 后，双击生成的 HTML 已可体验本地功能。下面的服务只在本机运行，使用标准库，推荐 Python 3.12。

1. 需要试用在线问答时，先在你信任的本机进程配置环境变量 `OPENAI_API_KEY`。请勿把密钥发给别人、粘贴到网页或写入工程。未配置也可以启动服务，只使用离线功能。
2. 在仓库根目录运行 `python -I -B gpt/lens_gpt.py`，保留命令行窗口，浏览器打开 [本机体验台](http://127.0.0.1:18753/)。直接打开 HTML 文件无法使用在线问答。
3. 已配置时，提交文字会向 OpenAI API 发送当前问题和固定提示，并可能产生费用。服务不会自动重试。请确认你的账户有可用额度和模型权限。状态“已配置”只表示进程收到了密钥。
4. 完成后按 Ctrl+C 停止。修改环境变量后需重启服务。其他设备无法通过局域网使用本机问答。

以下是 PowerShell 中临时输入密钥的示例，请在新开的终端执行，完成后关闭该终端。

```powershell
$secret = Read-Host 'OpenAI API key' -AsSecureString
$env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
try { python -I -B gpt/lens_gpt.py } finally { Remove-Item Env:OPENAI_API_KEY }
```

## 数据与边界

- 默认使用 gpt-4.1-mini，可用环境变量 `OPENAI_MODEL` 选择你有权限使用且支持 Responses API 的文本模型。问题最多 400 个字符，显示回复最多四行、120 个字符。联网服务只收当前一条文字，不读取摄像头、图片或语音，不上传骰子结果或本机文件。
- 本机程序未实现会话记忆和请求内容日志，API 请求使用 store=false。此参数不代表服务端绝无数据留存，详情请查阅官方数据政策。避免发送敏感信息。
- 本地服务仅监听 IPv4 127.0.0.1 的 18753 端口，限制 Host、Origin 及 JSON 类型，不开放跨域请求。仅限个人可信电脑。该机制不能隔离同一电脑上运行的其他程序。
- 调试验证可在此目录运行 `python -B test_gpt.py`。六组测试仅使用本机临时回环端口、模拟密钥和模拟上游服务。未实际联网验证回答质量、费用或模型权限。

## 官方资料

[API 入门](https://developers.openai.com/api/docs/quickstart) · [模型说明](https://developers.openai.com/api/docs/models/gpt-4.1-mini) · [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/) · [计费](https://openai.com/api/pricing/) · [数据控制](https://developers.openai.com/api/docs/guides/your-data/)
