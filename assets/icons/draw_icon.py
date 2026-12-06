"""Draws Mercury's app icon: a flat silver planet and ring on graphite.

Run from the repo root: python3 assets/icons/draw_icon.py
Writes icon.png, sizes/*.png, icon.icns, icon.ico, and the website's logo,
favicon and social card (built around website/static/img/screenshot.png).
Needs Pillow.
"""
import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).parent
S = 4096  # drawn large, then downscaled, so edges stay smooth
GRAPHITE = (24, 24, 27, 255)  # theme.rs DARK.card
SILVER = (217, 217, 222, 255)  # theme.rs DARK.accent


def ring_layer(color, width):
    """The ring as an ellipse outline, tilted; plus a mask of its front half."""
    layer = Image.new("RGBA", (S, S))
    front = Image.new("L", (S, S))
    w, h = S * 0.66, S * 0.20
    box = [S / 2 - w / 2, S / 2 - h / 2, S / 2 + w / 2, S / 2 + h / 2]
    ImageDraw.Draw(layer).ellipse(box, outline=color, width=width)
    ImageDraw.Draw(front).rectangle([0, S / 2, S, S], fill=255)
    return layer.rotate(18, resample=Image.BICUBIC), front.rotate(18, resample=Image.BICUBIC)


def draw():
    img = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(img)
    # macOS icon grid: the tile is ~80% of the canvas, corner radius ~22%
    pad = S * 0.098
    d.rounded_rectangle([pad, pad, S - pad, S - pad], radius=S * 0.18, fill=GRAPHITE)

    ring, front = ring_layer(SILVER, int(S * 0.03))
    img.alpha_composite(ring)
    r = S * 0.18
    # a graphite halo cuts the ring where it passes behind the planet's edge
    halo = r + S * 0.025
    d.ellipse([S / 2 - halo, S / 2 - halo, S / 2 + halo, S / 2 + halo], fill=GRAPHITE)
    d.ellipse([S / 2 - r, S / 2 - r, S / 2 + r, S / 2 + r], fill=SILVER)
    # the front half of the ring crosses the planet, with a graphite gap around it
    gap, _ = ring_layer(GRAPHITE, int(S * 0.03 + S * 0.045))
    img.paste(gap, (0, 0), Image.composite(gap, Image.new("RGBA", (S, S)), front).getchannel("A"))
    img.paste(ring, (0, 0), Image.composite(ring, Image.new("RGBA", (S, S)), front).getchannel("A"))
    return img


def social_card(icon, site):
    """1280x640 card: name and three plain lines on graphite, app on the right."""
    fonts = ROOT.parent / "fonts"
    card = Image.new("RGBA", (1280, 640), (17, 17, 19, 255))
    d = ImageDraw.Draw(card)
    card.alpha_composite(icon.resize((88, 88), Image.LANCZOS), (56, 96))
    semi = ImageFont.truetype(str(fonts / "Inter-SemiBold.subset.ttf"), 64)
    reg = ImageFont.truetype(str(fonts / "Inter-Regular.subset.ttf"), 26)
    d.text((64, 212), "Mercury", font=semi, fill=(237, 237, 239))
    lines = ["A native API client.", "Requests are plain JSON files.", "No account, no cloud."]
    for i, line in enumerate(lines):
        d.text((64, 316 + i * 40), line, font=reg, fill=(166, 166, 174))
    d.text((64, 556), "github.com/Harry-kp/mercury", font=reg, fill=(135, 135, 144))
    shot = Image.open(site / "screenshot.png").convert("RGBA")
    shot = shot.resize((shot.width * 520 // shot.height, 520), Image.LANCZOS)
    frame = Image.new("RGBA", (shot.width + 2, shot.height + 2), (54, 54, 60, 255))
    frame.alpha_composite(shot, (1, 1))
    card.alpha_composite(frame, (548, 120))
    return card.convert("RGB")


def main():
    icon = draw()
    sizes = ROOT / "sizes"
    for n in (16, 32, 64, 128, 256, 512, 1024):
        icon.resize((n, n), Image.LANCZOS).save(sizes / f"{n}.png")
    big = icon.resize((1024, 1024), Image.LANCZOS)
    big.resize((512, 512), Image.LANCZOS).save(ROOT / "icon.png")
    big.save(ROOT / "icon.icns")
    big.save(ROOT / "icon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    site = ROOT.parent.parent / "website" / "static" / "img"
    big.resize((200, 200), Image.LANCZOS).save(site / "logo.png")
    big.save(site / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    card = social_card(big, site)
    card.save(site / "mercury-social-card.png")
    card.save(ROOT.parent / "media" / "mercury-social-card.png")


if __name__ == "__main__":
    main()
