from __future__ import annotations

import subprocess
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
TITLE = ROOT / "public" / "img" / "SoundsOfTheWorld-title.png"


def restore_from_git() -> Image.Image:
    blob = subprocess.check_output(
        ["git", "show", "HEAD:public/img/SoundsOfTheWorld-title.png"],
        cwd=ROOT,
    )
    TITLE.write_bytes(blob)
    return Image.open(TITLE).convert("RGBA")


def thicken_outline(src: Image.Image, extra: int = 3) -> Image.Image:
    """Keep white glyphs + existing black outline, thicken outline, drop the rest."""
    pixels = list(src.getdata())
    w, h = src.size

    letter = Image.new("L", (w, h))
    outline = Image.new("L", (w, h))
    letter_data = []
    outline_data = []
    for r, g, b, a in pixels:
        if a < 20:
            letter_data.append(0)
            outline_data.append(0)
            continue
        bright = (r + g + b) / 3
        if bright > 150:
            letter_data.append(a)
            outline_data.append(0)
        else:
            # existing dark outline / fill near glyphs
            letter_data.append(0)
            outline_data.append(a)

    letter.putdata(letter_data)
    outline.putdata(outline_data)

    # Expand outline around both letters and existing stroke
    base = ImageChops_lighter(letter, outline)
    thick = base
    for _ in range(extra):
        thick = thick.filter(ImageFilter.MaxFilter(3))

    black = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    black.putalpha(thick)

    white = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    white.putalpha(letter)
    white_rgb = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    white = Image.composite(white_rgb, Image.new("RGBA", (w, h), (0, 0, 0, 0)), letter)

    return Image.alpha_composite(black, white)


def ImageChops_lighter(a: Image.Image, b: Image.Image) -> Image.Image:
    from PIL import ImageChops

    return ImageChops.lighter(a, b)


def main() -> None:
    src = restore_from_git()
    out = thicken_outline(src, extra=2)
    out.save(TITLE)
    data = list(out.getdata())
    opaque = sum(1 for p in data if p[3] > 200)
    trans = sum(1 for p in data if p[3] < 20)
    whites = sum(1 for r, g, b, a in data if a > 200 and (r + g + b) / 3 > 200)
    blacks = sum(1 for r, g, b, a in data if a > 200 and (r + g + b) / 3 < 40)
    print("saved", TITLE)
    print("opaque", opaque, "trans", trans, "white", whites, "black", blacks)
    # corner must stay transparent
    print("corner", out.getpixel((0, 0)))


if __name__ == "__main__":
    main()
