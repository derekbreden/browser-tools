"""compose.py <out-dir> <label=frames-dir> ... : lays each frame of several filmed screens side by side on a dark wall."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
for old in out.glob("*.png"):
    old.unlink()
items = [a.split("=", 1) for a in sys.argv[2:]]
W, H, GAP, PAD, LABEL, R = 300, 650, 22, 22, 40, 26
font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 17)
sets = [(label, sorted(Path(d).glob("*.png"))) for label, d in items]
n = min(len(frames) for _, frames in sets)
mask = Image.new("L", (W * 2, H * 2), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, W * 2 - 1, H * 2 - 1), R * 2, fill=255)
mask = mask.resize((W, H), Image.LANCZOS)
size = (PAD * 2 + W * len(sets) + GAP * (len(sets) - 1), PAD + H + LABEL + 8)
for i in range(n):
    sheet = Image.new("RGB", size, (23, 24, 26))
    draw = ImageDraw.Draw(sheet)
    for k, (label, frames) in enumerate(sets):
        x = PAD + k * (W + GAP)
        sheet.paste(Image.open(frames[i]).convert("RGB").resize((W, H), Image.LANCZOS), (x, PAD), mask)
        draw.text((x + 4, PAD + H + 14), label, font=font, fill=(236, 234, 228))
    sheet.save(out / f"{i:03d}.png")
print(n, "frames", size)
