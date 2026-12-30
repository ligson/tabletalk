"""Build the standalone offline client from the shared Blood rules."""
import base64
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "tabletalk-app"
WEB = APP / "platform/web"
OUT = ROOT / "dist/web"
OUT.mkdir(parents=True, exist_ok=True)
blood = shutil.which("blood") or shutil.which("blood-dev")
if not blood:
    raise SystemExit("Blood compiler was not found on PATH")
with tempfile.TemporaryDirectory() as tmp:
    folder = Path(tmp)
    for source in (APP / "core").rglob("*.blood"):
        if source.name == "model.blood" or source.stem.endswith("_tests"):
            continue
        shutil.copy(source, folder / (source.parent.name + "_" + source.name))
    shutil.copy(WEB / "bridge.blood.in", folder / "bridge.blood")
    (folder / "package.blood").write_text("""Package {
    name: "tabletalk"
    version: "0.0.1"
    entry: "tabletalk.main"
    ffi: .Some { value: Ffi {
        symbols: ["tt_step"]
        common: Link { ld_flags: ["--export-memory"] }
    } }
}
""")
    subprocess.run([blood, "build", "tabletalk.main", "--target", "wasm32-unknown-unknown",
                    "--emit", "cdylib", "-o", str(OUT / "rules.wasm")], cwd=tmp, check=True)

def encode(data):
    return base64.b64encode(data).decode("ascii")


def atlas(game, layout):
    from io import BytesIO
    from PIL import Image
    images = []
    with (APP / "assets" / game / "table.rgba").open("rb") as data:
        for count, width, height in layout:
            for _ in range(count):
                raw = data.read(width * height * 4)
                png = BytesIO()
                Image.frombytes("RGBA", (width, height), raw).save(png, "PNG")
                images.append("data:image/png;base64," + encode(png.getvalue()))
        assert not data.read(1)
    return images


sounds = [f"mahjong/{i}" for i in range(68)] + [None, "xiangqi/select", "xiangqi/move", "xiangqi/capture"]
actions = {
    name: encode((APP / "assets" / "mahjong" / f"action-{name}.wav").read_bytes())
    for name in ("peng", "minggang", "angang", "bugang", "hu", "pass")
}
def felt():
    from PIL import Image
    from io import BytesIO
    data = BytesIO()
    with Image.open(APP / "assets/mahjong/velvet.jpg") as texture:
        texture.convert("L").resize((768,768)).save(data,"JPEG",quality=87)
    return "data:image/jpeg;base64," + encode(data.getvalue())

media = {
    "felt": felt(),
    "wasm": encode((OUT / "rules.wasm").read_bytes()),
    "icon": encode((APP / "assets" / "brand" / "tabletalk-icon.svg").read_bytes()),
    "xq": atlas("xiangqi", [(1, 1000, 1104), (14, 104, 104)]),
    "mj": atlas("mahjong", [(34, 64, 92), (1, 1604, 784), (1, 52, 72)]),
    "sounds": [encode((APP / "assets" / (s + ".wav")).read_bytes()) if s else "" for s in sounds],
    "actions": actions,
}
page = (WEB / "index.html").read_text().replace("/*MEDIA*/", json.dumps(media))
page = page.replace("/*TABLE*/", (WEB / "table.css").read_text())
page = page.replace("/*ICON*/", media["icon"])
page = page.replace("/*APP*/", (WEB / "api.js").read_text() + "\n" + (WEB / "app.js").read_text() + "\n" + (WEB / "table.js").read_text())
(OUT / "index.html").write_text(page, encoding="utf-8")
