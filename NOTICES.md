# 第三方素材与工具

仓库中的原创代码采用 MIT。下列第三方资源及工具各自遵循上游条款。构建出的离线 HTML 在文末保留了 Three.js 和字体许可全文，G2 的 SDK 许可单独保存在插件网页目录。

## 思源黑体

- 原始字型为 Adobe 思源黑体简体中文 2.005，Regular 和 Bold。Copyright 2014–2025 Adobe。原始字体保留名为 Source。
- 两个 WOFF2 子集位于 `assets`，以衍生字体名 **Lingjing UI** 分发，沿用 [SIL OFL 1.1](assets/SourceHanSans-OFL.txt)。子集覆盖静态界面，输入的其他文字可回退至系统字体。字体以外的代码许可不影响字体许可。
- [Adobe 固定版本目录](https://github.com/adobe-fonts/source-han-sans/tree/a4f7cf94edfb9d7ffbdfc4841de276358bd7e0f2/OTF/SimplifiedChinese) · [原版许可](https://github.com/adobe-fonts/source-han-sans/blob/a4f7cf94edfb9d7ffbdfc4841de276358bd7e0f2/LICENSE.txt)

如果更新界面后需要重做子集，请从上方目录下载 `SourceHanSansSC-Regular.otf` 与 `SourceHanSansSC-Bold.otf`，放在仓库下的 `.cache/fonts`，然后在隔离的 Python 3.12 环境执行

```sh
python -m pip install fonttools==4.69.1 brotli==1.2.1
python tools/fonts.py .cache/fonts
python build.py
```

脚本校验上游 OTF 的 SHA-256，保留字体版权及许可记录，将名称表和 CFF 中的字体名称统一改为 Lingjing UI。常规构建无需这些步骤。

## 浏览器三维库

`assets/three.min.js` 使用 [Three.js r160](https://github.com/mrdoob/three.js/tree/r160)，见 [MIT 许可](assets/LICENSE.three)。该库保留旧版浏览器入口以支持直接打开本地单页。其上游在控制台打印弃用提示。

## G2 工具

- [Even Hub SDK 0.0.16](https://www.npmjs.com/package/@evenrealities/even_hub_sdk/v/0.0.16) 由 npm 安装，在构建时并入插件网页。请随构建产物保留 [SDK 的原 MIT 许可](g2/web/LICENSE-Even-SDK.txt)。
- G2 构建与测试另使用 [esbuild 0.28.2](https://www.npmjs.com/package/esbuild/v/0.28.2) 和 [@evenrealities/pretext 0.1.4](https://www.npmjs.com/package/@evenrealities/pretext/v/0.1.4)，版本由 lockfile 固定。两者仅在开发时使用。
- 厂商 EvenHub CLI 是另行许可的专有工具。仓库未附带或默认安装该工具，构建网页与运行测试均无需它。生成设备安装包时，请依据厂商许可使用独立取得的 CLI。

## 示例与可选开发环境

`体验台内置骰子图` 为 `tools/sample.py` 程序绘制的合成图，听提示的样音由代码合成。无需下载真人照片、录音或拍摄素材。可选测试使用 [NumPy](https://numpy.org/)、[Pillow](https://python-pillow.org/) 和 [Playwright](https://playwright.dev/)。电路网表来自 [Yosys](https://yosyshq.net/yosys/) 综合。上述工具本身未打包。

## 语音识别

路演示例是原创的虚构文字时间轴。仓库不含配音、影视素材、真人录音或业务数据。语音识别服务需要另行准备 Vosk Windows x64 运行库和中文模型，[可选依赖与许可](voice/licenses/SOURCES.txt)列出上游地址和相关许可。用户自行导入内容的使用权限由用户确认。

投前核验中的企业、合同、流水、客户编号与现金数据均属虚构，专门用于验证计算。未包含银行回单扫描件。
