"""アプリのアイコン（PNG）を作る： python3 scripts/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "app" / "icons"
FONT = "/System/Library/Fonts/ヒラギノ丸ゴ ProN W4.ttc"

def make(size: int) -> None:
    s = 4  # 大きく描いて縮小（なめらかにする）
    W = size * s
    img = Image.new("RGB", (W, W), "#FF8A3D")
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([W * .08, W * .08, W * .92, W * .92], radius=W * .18, fill="#FFF8EC")
    font = ImageFont.truetype(FONT, int(W * .5))
    d.text((W / 2, W / 2 + W * .02), "学", font=font, fill="#FF8A3D", anchor="mm")
    img.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png")

for sz in (180, 192, 512):
    make(sz)
print("OK", sorted(p.name for p in OUT.glob("*.png")))
