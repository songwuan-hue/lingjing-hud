"""Build portable demos using the Python standard library. No network calls."""
import base64
import csv
import json
from pathlib import Path

from tools.sample import sample

ROOT = Path(__file__).resolve().parent
DEST = ROOT / "dist"
EXTRAS = (
    "src/mj-engine.js", "src/mahjong.js", "src/blackjack.js", "src/steps.js",
    "vision/delta.js", "src/quote.js", "gpt/ear.js", "src/pitch.js", "src/pitch-audio.js",
)


def text(name):
    return (ROOT / name).read_text(encoding="utf-8-sig")


def encode(name):
    return base64.b64encode((ROOT / name).read_bytes()).decode("ascii")


def json_for_html(name):
    data = json.loads(text(name))
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


def all_parts():
    extras = "\n".join(";\n" + text(name) for name in EXTRAS)
    extras = extras.replace("/*TIMELINE*/[]", json_for_html("assets/pitch-story.json"))
    return {
        "STYLES": text("src/theme.css"),
        "THREE": text("assets/three.min.js"),
        "VISION": text("vision/vision.js"),
        "MATH": text("src/math.js"),
        "SCENE": text("src/scene.js"),
        "LOGIC": extras + "\n;\n" + text("src/app.js"),
    }


def render():
    html = text("src/shell.html")
    parts = all_parts()
    for weight in (400, 700):
        parts["STYLES"] = parts["STYLES"].replace(
            f"FONT{weight}", encode(f"assets/LingjingUI-{weight}.woff2")
        )
    data = text("rtl/counts.csv").splitlines()[1:]
    if len(data) != 343:
        raise ValueError("Expected 343 unique legal dice inputs.")
    parts["LOGIC"] = (
        parts["LOGIC"].replace("REFCSV", "|".join(data))
        .replace("SAMPLE", base64.b64encode(sample()).decode("ascii"))
    )
    for tag, content in parts.items():
        slot = f"/*{tag}*/"
        if html.count(slot) != 1:
            raise ValueError(f"Missing or duplicated template slot {slot}")
        html = html.replace(slot, content.replace("</script", r"<\/script"))
    notices = "\n\n".join(text(n) for n in ("LICENSE", "assets/LICENSE.three", "assets/SourceHanSans-OFL.txt"))
    footer = '<script type="text/plain" id="third-party-notices">\n' + notices + "\n</script>"
    return html.replace("</body>", footer + "</body>")


def render_audit():
    fonts = "\n".join(
        "@font-face{font-family:'Lingjing UI';font-style:normal;font-weight:" + str(weight) +
        ";font-display:swap;src:url(data:font/woff2;base64," + encode(f"assets/LingjingUI-{weight}.woff2")
        + ") format('woff2')}" for weight in (400, 700)
    )
    notices = text("LICENSE") + "\n" + text("assets/SourceHanSans-OFL.txt")
    app = (text("audit/page.html").replace("/*CSS*/", text("audit/style.css"))
           .replace("/*CORE*/", text("audit/audit.js")).replace("/*UI*/", text("audit/ui.js"))
           .replace("/*DATA*/", json_for_html("audit/demo.json")))
    deck = text("audit/deck.html")
    for name, source in [("灵镜-投前核验.html", app), ("材料/01_融资材料.html", deck)]:
        save(name, source.replace("/*FONTS*/", fonts).replace("/*LICENSE*/", notices))
    # Only the fictitious demonstration fixture is exported; browser input stays in memory.
    data = json.loads(text("audit/demo.json"))
    for key, name, labels in [
        ("contracts", "02_合同台账", "记录编号,客户编号,记录性质,日期"),
        ("payments", "03_回款与退款明细", "流水编号,日期,客户编号,合同编号,收支类型,金额（元）,原回款编号"),
        ("cashflow", "04_月度资金表", "月份,期初可用资金（元）,客户回款（元）,退款支出（元）,其他经营支出（元）,期末可用资金（元）")
    ]:
        columns = {"contracts": ("id", "client", "type", "date"),
                   "payments": ("id", "date", "client", "contract", "kind", "amount", "original"),
                   "cashflow": ("month", "opening", "receipts", "refunds", "expenses", "closing")}
        names = {"intent": "渠道意向", "contract": "正式合同", "receipt": "收款", "refund": "退款"}
        with (DEST / "材料" / (name + ".csv")).open("w", encoding="utf-8-sig", newline="") as f:
            out = csv.writer(f)
            out.writerow(labels.split(","))
            for row in data[key]:
                values = [names.get(row[k], row[k]) for k in columns[key]]
                out.writerow(["'" + v if isinstance(v, str) and v.lstrip().startswith(("=", "@", "+", "-"))
                              else v for v in values])


def save(name, html):
    path = DEST / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(html.encode("utf-8"))
    print("Built", path.relative_to(ROOT))


def main():
    app = render()
    save("灵镜体验台.html", app)
    route = "location.hash.slice(1)||'blackjack'"
    if app.count(route) != 1:
        raise ValueError("Default route changed")
    save("灵镜-投资人版.html", app.replace(route, "location.hash.slice(1)||'pitch'"))
    render_audit()


if __name__ == "__main__":
    main()
