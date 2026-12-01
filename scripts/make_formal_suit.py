from PIL import Image, ImageDraw
import os

src_path = os.path.join("public", "images", "storybook", "boy_detective.png")
dst_path = os.path.join("public", "images", "storybook", "boy_formal_suit.png")

img = Image.open(src_path).convert("RGBA")
w, h = img.size  # 330 x 960
px = img.load()

# Step 1: Identify exact red tie pixels + dilate by 4px to cover tie + its ink outline
tie_mask = [[False] * w for _ in range(h)]
for y in range(180, 425):
    for x in range(105, 178):
        r, g, b, a = px[x, y]
        if a > 128 and r > g + 22 and r > b + 22:
            for dy in range(-4, 5):
                for dx in range(-4, 5):
                    ny, nx = y + dy, x + dx
                    if 182 <= ny < 425 and 105 <= nx < 178:
                        tie_mask[ny][nx] = True

for y in range(182, 425):
    xs = [x for x in range(105, 178) if tie_mask[y][x]]
    if not xs:
        continue
    x_min, x_max = xs[0], xs[-1]
    left_c = (242, 238, 226)
    right_c = (242, 238, 226)
    for lx in range(x_min - 1, 90, -1):
        r, g, b, a = px[lx, y]
        if a > 200 and not tie_mask[y][lx] and r > 180 and g > 165 and b > 130:
            left_c = (r, g, b)
            break
    for rx in range(x_max + 1, 195):
        r, g, b, a = px[rx, y]
        if a > 200 and not tie_mask[y][rx] and r > 180 and g > 165 and b > 130:
            right_c = (r, g, b)
            break
    span = max(1, x_max - x_min)
    for x in xs:
        r, g, b, a = px[x, y]
        if a < 10 or (r > 205 and g > 195 and b > 165):
            continue
        t = (x - x_min) / span
        px[x, y] = (
            int(left_c[0] * (1 - t) + right_c[0] * t),
            int(left_c[1] * (1 - t) + right_c[1] * t),
            int(left_c[2] * (1 - t) + right_c[2] * t),
            a,
        )

# Step 2: Brighten shirt & deepen suit coat + trousers + formal shoes
for y in range(138, h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if a < 10:
            continue
        is_coat_blue = (b > r + 8 and r < 110 and g < 115 and b < 135 and y < 710)
        is_cream_shirt = (145 <= y <= 430 and 92 <= x <= 200 and r > 180 and g > 165 and b > 130)
        is_brown_shoes = (y >= 845 and r > b + 15)

        if is_cream_shirt:
            nr = min(252, int(r * 1.05))
            ng = min(252, int(g * 1.09))
            nb = min(255, int(b * 1.19))
            px[x, y] = (nr, ng, nb, a)
        elif is_coat_blue:
            px[x, y] = (max(14, int(r * 0.56)), max(18, int(g * 0.60)), max(28, int(b * 0.70)), a)
        elif is_brown_shoes:
            px[x, y] = (max(16, int(r * 0.36)), max(16, int(g * 0.36)), max(20, int(b * 0.42)), a)

# Step 3: Draw tailored V-neck formal waistcoat inside the shirt opening (between lapels)
# Only replace shirt-colored pixels in the V-vest region (below V-dip y = 278 + abs(x-142)*0.95 up to waist y=418)
for y in range(285, 422):
    for x in range(95, 195):
        r, g, b, a = px[x, y]
        if a < 200:
            continue
        # Only paint over shirt pixels (bright/neutral) so we stay cleanly underneath the outer coat lapels!
        if r > 155 and g > 140 and b > 120:
            v_edge_y = 285 + (38 - min(38, abs(x - 142))) * 1.15
            if y >= v_edge_y:
                # Subtle lapel edge along the V-opening
                if y - v_edge_y < 3.0:
                    px[x, y] = (20, 22, 30, a)
                else:
                    shade = 30 if x > 142 else 36
                    px[x, y] = (shade, shade + 4, shade + 14, a)

draw = ImageDraw.Draw(img)

# Crisp shirt placket above vest & dark buttons on waistcoat
draw.line([(142, 212), (142, 326)], fill=(215, 218, 224, 255), width=2)
draw.ellipse([139, 258, 144, 263], fill=(42, 46, 58, 255))
for vy in (348, 376, 404):
    draw.ellipse([139, vy - 2, 145, vy + 4], fill=(16, 18, 26, 255), outline=(85, 92, 110, 255))

# Midnight-black satin bowtie cleanly over collar center
draw.polygon([(113, 185), (140, 195), (140, 206), (113, 215)], fill=(26, 30, 42, 255), outline=(18, 16, 18, 255))
draw.polygon([(172, 185), (145, 195), (145, 206), (172, 215)], fill=(26, 30, 42, 255), outline=(18, 16, 18, 255))
draw.rounded_rectangle([136, 191, 149, 209], radius=3, fill=(40, 44, 58, 255), outline=(18, 16, 18, 255))

# Pastel blush-pink rose boutonniere + sage leaves on lapel
draw.polygon([(195, 298), (185, 282), (202, 288)], fill=(116, 154, 108, 255), outline=(34, 26, 22, 255))
draw.polygon([(202, 298), (215, 283), (199, 287)], fill=(116, 154, 108, 255), outline=(34, 26, 22, 255))
draw.line([(199, 294), (196, 312)], fill=(76, 110, 70, 255), width=3)
draw.ellipse([189, 273, 211, 295], fill=(242, 174, 184, 255), outline=(44, 30, 26, 255), width=2)
draw.arc([194, 278, 206, 290], start=20, end=260, fill=(195, 110, 125, 255), width=2)

img.save(dst_path, format="PNG", optimize=True)
print("Saved tailored formal tuxedo suit sprite cleanly!")

# Also crop standalone flower bouquet sprite from boy_kneeling_proposal.png
prop_img = Image.open(os.path.join("public", "images", "storybook", "boy_kneeling_proposal.png")).convert("RGBA")
# Crop around the bouquet region cleanly
bq = prop_img.crop((0, 70, 285, 480))
bbox = bq.getbbox()
if bbox:
    bq = bq.crop(bbox)
bq_path = os.path.join("public", "images", "storybook", "bouquet_sprite.png")
bq.save(bq_path, format="PNG", optimize=True)
print(f"Saved bouquet sprite cleanly to {bq_path} ({bq.size[0]}x{bq.size[1]})")
