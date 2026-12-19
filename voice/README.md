# 可选的普通话转写

公开版的路演时间轴只显示虚构文字，无录音。使用以下可选服务后，才会出现「导入录音」与「开始收音」。此服务与在线文字问答相互独立。

## 运行环境

需要 Windows x64、64 位 Python 3.12。请自行从[依赖与许可说明](licenses/SOURCES.txt)所列上游获取文件，核对来源与许可。仓库未附带 DLL 或模型。

1. 从 Vosk 0.3.45 的 Windows x64 wheel 中取出 `vosk` 目录内的原生运行库，保留文件名，放在 `voice/lib/vosk/`。需要 `libvosk.dll`、`libgcc_s_seh-1.dll`、`libstdc++-6.dll` 和 `libwinpthread-1.dll`。
2. 将中文小模型解压到 `voice/vosk-model-small-cn-0.22/`。确认存在 `voice/vosk-model-small-cn-0.22/am/final.mdl`。可选文件均已列入仓库忽略规则。
3. 在项目根目录执行下列命令。访问终端打印的本机地址，在路演页试用。按 Ctrl+C 停止。

```sh
python build.py
python -I -B voice/server.py --no-browser
```

服务只监听 127.0.0.1 的临时端口。浏览器将主动导入的文件或授权后的麦克风输入转为单声道、16 kHz、16 位小端 PCM，发送给本地识别服务。文件上限 32 MB，单段最长 120 秒。服务不保留录音。请先获得录音许可，只在可信电脑上使用。关闭网页无法代替关闭本机服务。

## 验证范围

`python -B voice/test_voice.py` 使用合成信号和替代识别器验证分段与输入格式，不需要模型。真实识别的效果受噪声、语速和模型影响。务必复核金额、客户数与同音词。
