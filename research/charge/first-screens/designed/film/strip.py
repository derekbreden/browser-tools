"""strip.py <out.jpg> <label=path> ...: a row of phone screenshots with a label under each."""
import sys
from PIL import Image, ImageDraw, ImageFont

out, items = sys.argv[1], [a.split("=", 1) for a in sys.argv[2:]]
W, GAP, PAD, LABEL = 520, 36, 40, 64
font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 26)
shots = []
for label, path in items:
    im = Image.open(path).convert("RGB")
    h = round(im.height * W / im.width)
    shots.append((label, im.resize((W, h), Image.LANCZOS)))
H = max(s.height for _, s in shots)
sheet = Image.new("RGB", (PAD * 2 + W * len(shots) + GAP * (len(shots) - 1), PAD * 2 + H + LABEL), (23, 24, 26))
draw = ImageDraw.Draw(sheet)
for i, (label, im) in enumerate(shots):
    x = PAD + i * (W + GAP)
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width, im.height), 44, fill=255)
    sheet.paste(im, (x, PAD), mask)
    draw.text((x + 4, PAD + H + 22), label, font=font, fill=(236, 234, 228))
sheet.save(out, quality=86)
print(out, sheet.size)
