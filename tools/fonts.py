"""Optional offline regeneration of the two Lingjing UI WOFF2 files."""
import argparse
import hashlib
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build import all_parts, text

FACES = {
    "Regular": (400, "f1d8611151880c6c336aabeac4640ef434fa13cbfbf1ffe82d0a71b2a5637256"),
    "Bold": (700, "df2b90f5bcc6d01dfc964cec5f6d535d6b6aebd26ed7fd79a9c1b3f2112fcb6b"),
}


def make_font(source, style, weight, characters):
    font = TTFont(source, recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=characters)
    subsetter.subset(font)
    # SIL OFL. Preserve original copyright and license, rename the derivative.
    family = "Lingjing UI"
    full_name = family + " " + style
    postscript = "LingjingUI-" + style
    names = {1: family, 2: style, 3: "LingjingUI-1.0-" + style, 4: full_name, 6: postscript}
    for entry in font["name"].names:
        if entry.nameID in names:
            entry.string = names[entry.nameID].encode(entry.getEncoding())
    cff = font["CFF "].cff
    cff.fontNames = [postscript]
    top = cff.topDictIndex[0]
    top.FamilyName = family
    top.FullName = full_name
    for index, item in enumerate(top.FDArray):
        item.FontName = postscript + "-" + str(index)
    font.flavor = "woff2"
    target = ROOT / "assets" / f"LingjingUI-{weight}.woff2"
    font.save(target)
    font.close()
    print(target.name, hashlib.sha256(target.read_bytes()).hexdigest())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fonts", type=Path, help="Path to two official Simplified Chinese OTF files")
    folder = parser.parse_args().fonts
    content = text("src/shell.html") + "".join(
        value for name, value in all_parts().items() if name != "THREE"
    )
    for name in ("page.html", "deck.html", "style.css", "audit.js", "ui.js", "demo.json"):
        content += text("audit/" + name)
    content += text("assets/pitch-story.json")
    content += "".join(chr(i) for i in range(32, 127))
    characters = "".join(sorted(set(content + "开始时分秒镜片预览")))
    for style, (weight, expected) in FACES.items():
        source = folder / f"SourceHanSansSC-{style}.otf"
        if hashlib.sha256(source.read_bytes()).hexdigest() != expected:
            raise ValueError(f"Unexpected input font: {source.name}. Check the revision in NOTICES.md.")
        make_font(source, style, weight, characters)


if __name__ == "__main__":
    main()
