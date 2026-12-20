"""From the project root: python tests/check.py [--vision] [--browser]."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
PY = sys.executable
os.chdir(ROOT)


def run(*args, cwd=ROOT):
    command = args[1:] if args[0] == PY else args
    print(">", *command, flush=True)
    subprocess.run(args, cwd=cwd, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vision", action="store_true", help="Render synthetic dice fixtures with numpy and Pillow")
    parser.add_argument("--browser", action="store_true", help="Run the web smoke test with Playwright")
    options = parser.parse_args()
    run(PY, "-B", "build.py")
    html = (ROOT / "dist" / "灵镜体验台.html").read_text("utf8")
    assert html.count("<button data-mode=") == 11
    assert html.count("data:font/woff2;base64,") == 2
    assert "SIL OPEN FONT LICENSE" in html and "three.js authors" in html
    assert "REFCSV" not in html and "/*LOGIC*/" not in html
    run(PY, "-B", "gpt/test_gpt.py")
    run(PY, "-B", "voice/test_voice.py")
    run("node", "tests/public.cjs")
    run("node", "audit/test.js")
    run("node", "risks/test.js")
    run(PY, "-B", "rtl/verify.py")
    run("node", "tests/pitch.cjs")
    run("node", "tests/dice.cjs")
    run("node", "tests/bj/engine.cjs")
    run(PY, "-B", "tests/bj/faircheck.py")
    run("node", "tests/mj/test.cjs")
    run("node", "tests/mj/rounds.cjs", "300")
    if options.vision:
        work = ROOT / ".cache" / "vision"
        work.mkdir(parents=True, exist_ok=True)
        run(PY, "-B", ROOT / "vision" / "render.py", cwd=work)
        run("node", ROOT / "vision" / "test.cjs", cwd=work)
    if options.browser:
        run("node", "tests/browser.cjs")


if __name__ == "__main__":
    main()
