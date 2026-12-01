import os
from collections import deque
from PIL import Image

BRAIN_DIR = r"C:\Users\Harsh\.gemini\antigravity\brain\80273d27-bf66-462c-99d0-b0ccdddf0eb0"
OUT_DIR = os.path.join("public", "images", "storybook")
os.makedirs(OUT_DIR, exist_ok=True)


def remove_white_bg_floodfill(img: Image.Image, threshold: int = 232, chroma_tol: int = 24) -> Image.Image:
    """
    Flood-fills exterior near-white background from the image border so internal whites
    (eyes, white collars, highlights, cream seats) remain completely opaque.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = bytearray(w * h)
    q = deque()

    def is_bg_pixel(r: int, g: int, b: int) -> bool:
        return min(r, g, b) >= threshold and (max(r, g, b) - min(r, g, b)) <= chroma_tol

    # Seed from all four image borders
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    bg_mask = bytearray(w * h)

    while q:
        x, y = q.popleft()
        idx = y * w + x
        if visited[idx]:
            continue
        visited[idx] = 1
        r, g, b, _ = px[x, y]
        if is_bg_pixel(r, g, b):
            bg_mask[idx] = 1
            px[x, y] = (r, g, b, 0)
            if x > 0 and not visited[idx - 1]:
                q.append((x - 1, y))
            if x + 1 < w and not visited[idx + 1]:
                q.append((x + 1, y))
            if y > 0 and not visited[idx - w]:
                q.append((x, y - 1))
            if y + 1 < h and not visited[idx + w]:
                q.append((x, y + 1))

    # Soften 1px anti-aliased fringe adjacent to transparent background
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            idx = y * w + x
            if bg_mask[idx]:
                continue
            r, g, b, a = px[x, y]
            # Check if adjacent to background
            touches_bg = (
                bg_mask[idx - 1]
                or bg_mask[idx + 1]
                or bg_mask[idx - w]
                or bg_mask[idx + w]
            )
            if touches_bg:
                lum = (r + g + b) / 3.0
                if lum > 215 and (max(r, g, b) - min(r, g, b)) < 28:
                    # Semi-transparent smooth edge
                    alpha = int(max(0, min(255, (245 - lum) * 6)))
                    px[x, y] = (r, g, b, alpha)

    return rgba


def crop_to_content(rgba: Image.Image, pad: int = 12) -> Image.Image:
    bbox = rgba.getbbox()
    if not bbox:
        return rgba
    x0 = max(0, bbox[0] - pad)
    y0 = max(0, bbox[1] - pad)
    x1 = min(rgba.width, bbox[2] + pad)
    y1 = min(rgba.height, bbox[3] + pad)
    return rgba.crop((x0, y0, x1, y1))


def save_bg(src_name: str, dst_name: str, max_w: int = 1600):
    src = os.path.join(BRAIN_DIR, src_name)
    if not os.path.exists(src):
        print(f"[SKIP] Missing {src}")
        return
    img = Image.open(src).convert("RGB")
    if img.width > max_w:
        h = int(img.height * (max_w / img.width))
        img = img.resize((max_w, h), Image.Resampling.LANCZOS)
    dst = os.path.join(OUT_DIR, dst_name)
    img.save(dst, format="PNG", optimize=True)
    print(f"[BG] Saved {dst} ({img.size[0]}x{img.size[1]})")


def save_sprite(src_name: str, dst_name: str, max_h: int = 960):
    src = os.path.join(BRAIN_DIR, src_name)
    if not os.path.exists(src):
        print(f"[SKIP] Missing {src}")
        return
    img = Image.open(src)
    rgba = remove_white_bg_floodfill(img)
    rgba = crop_to_content(rgba, pad=10)
    if rgba.height > max_h:
        w = int(rgba.width * (max_h / rgba.height))
        rgba = rgba.resize((w, max_h), Image.Resampling.LANCZOS)
    dst = os.path.join(OUT_DIR, dst_name)
    rgba.save(dst, format="PNG", optimize=True)
    print(f"[SPRITE] Saved {dst} ({rgba.size[0]}x{rgba.size[1]})")


def slice_four_witnesses(src_name: str, start_idx: int):
    src = os.path.join(BRAIN_DIR, src_name)
    if not os.path.exists(src):
        print(f"[SKIP] Missing {src}")
        return
    img = Image.open(src)
    rgba = remove_white_bg_floodfill(img)
    w, h = rgba.size
    px = rgba.load()

    # Compute column-wise non-transparent pixel counts to detect gaps between characters
    col_has_ink = []
    for x in range(w):
        count = 0
        for y in range(h):
            if px[x, y][3] > 20:
                count += 1
        col_has_ink.append(count > 2)

    segments = []
    in_seg = False
    seg_start = 0
    for x, has in enumerate(col_has_ink):
        if has and not in_seg:
            in_seg = True
            seg_start = x
        elif not has and in_seg:
            in_seg = False
            if x - seg_start > 40:
                segments.append((seg_start, x))
    if in_seg and w - seg_start > 40:
        segments.append((seg_start, w))

    # Merge tiny isolated speckles (<18px apart) if any split a single character
    merged = []
    for s in segments:
        if merged and s[0] - merged[-1][1] < 25:
            merged[-1] = (merged[-1][0], s[1])
        else:
            merged.append(s)

    if len(merged) != 4:
        print(f"[WARN] Expected 4 segments in {src_name}, got {len(merged)}. Falling back to equal quarters.")
        q_w = w // 4
        merged = [(i * q_w, (i + 1) * q_w) for i in range(4)]

    for i, (x0, x1) in enumerate(merged):
        crop = rgba.crop((max(0, x0 - 8), 0, min(w, x1 + 8), h))
        crop = crop_to_content(crop, pad=10)
        if crop.height > 880:
            nw = int(crop.width * (880 / crop.height))
            crop = crop.resize((nw, 880), Image.Resampling.LANCZOS)
        dst = os.path.join(OUT_DIR, f"witness_0{start_idx + i}.png")
        crop.save(dst, format="PNG", optimize=True)
        print(f"[WITNESS] Saved {dst} ({crop.size[0]}x{crop.size[1]})")


if __name__ == "__main__":
    save_bg("detective_study_background_1796154863876.jpg", "bg_investigation_room.png")
    save_bg("coastal_cliffside_road_sunset_horizontal_1796154920071.jpg", "bg_scenic_car_road.png")
    save_bg("cliffside_overlook_terrace_1796154890786.jpg", "bg_scenic_overlook.png")
    save_bg("sunset_meadow_picnic_background_1796154921718.jpg", "bg_sunset_meadow_date.png")

    save_sprite("detective_sprite_woman_1796154874415.jpg", "girl_detective_happy.png")
    save_sprite("detective_sprite_woman_touched_smile_1796154951882.jpg", "girl_detective_surprised.png")
    save_sprite("date_dress_sprite_woman_1796154956500.jpg", "girl_prom_dress.png")
    save_sprite("detective_colleague_sprite_1796154875439.jpg", "boy_detective.png")
    save_sprite("detective_colleague_proposal_pose_1796154954519.jpg", "boy_kneeling_proposal.png")
    save_sprite("vintage_convertible_car_1796154914834.jpg", "car_cruiser.png", max_h=600)

    slice_four_witnesses("npc_friends_lineup_1796154920085.jpg", 1)
    slice_four_witnesses("npc_friends_lineup_1796154915079.jpg", 5)

    # Check for formal suit generated file dynamically
    for fname in os.listdir(BRAIN_DIR):
        if "suit" in fname.lower() or "tuxedo" in fname.lower() or "formal" in fname.lower():
            if fname.endswith((".jpg", ".png")):
                save_sprite(fname, "boy_formal_suit.png")
