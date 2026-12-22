
"""Build the dist/ folder for deployment. Run: python sync.py"""
import shutil
import pathlib
import json
import re
import urllib.parse

root = pathlib.Path(__file__).parent

cats = re.findall(
    r"'([^']+)'",
    (root / "catalog.js").read_text(encoding="utf-8").split(";")[0]
)

items = {}
size_metadata_path = root / "product-sizes.json"
size_metadata = json.loads(size_metadata_path.read_text(encoding="utf-8")) if size_metadata_path.exists() else {}
covers = {}
subcovers = {}
banners = []

banner_dir = root / "images" / "banners"
if banner_dir.exists():
    banners = sorted(
        urllib.parse.quote(f.relative_to(root).as_posix()) + "?v=" + str(f.stat().st_mtime_ns)
        for f in banner_dir.iterdir()
        if f.suffix.lower() in [".jpg", ".jpeg", ".png", ".webp"]
    )

for cat in cats:
    for f in sorted((root / "images" / cat).rglob("*")):
        if f.suffix.lower() not in [".jpg", ".jpeg", ".png", ".webp"]:
            continue

        url = urllib.parse.quote(f.relative_to(root).as_posix())
        sub = f.parent.name if f.parent.name != cat else ""

        # Category and subcategory covers
        if f.stem.lower() == "cover":
            if sub:
                subcovers.setdefault(cat, {})[sub] = url
            else:
                covers[cat] = url
            continue

        base = re.sub(r"_\d$", "", f.stem)
        m = re.match(r"(.*?)\s*[_-]\s*(\d+)$", base)

        # Only files with an explicit trailing price are products.
        # Other images in category folders are ignored (except cover.jpg above).
        if not m:
            continue

        name, price = m[1], int(m[2])
        key = f"{cat}/{sub}/{base}"

        if key not in items:
            code = re.sub(
                r"[^A-Za-z0-9]+", "-", key
            ).strip("-").upper()

            sizes = (
                ["28", "30", "32", "34", "36"]
                if cat in ["Jeans", "Pants"]
                else ["S", "M", "L", "XL"]
            )

            items[key] = dict(
                code=code,
                name=name,
                category=cat,
                sub=sub,
                price=price,
                sizes=sizes,
                images=[],
                art="",
                isNew=True
            )

        items[key]["images"].append(url)

        if key in size_metadata:
            items[key]["sizes"] = size_metadata[key]

# Automatic category cover fallback
for cat in cats:
    first = [p for p in items.values() if p["category"] == cat]

    if first and cat not in covers:
        covers[cat] = first[0]["images"][0]

# Automatic subcategory cover fallback
for cat in cats:
    subs = {}

    for p in items.values():
        if p["category"] == cat and p["sub"]:
            subs.setdefault(p["sub"], []).append(p)

    for sub, products in subs.items():
        if sub not in subcovers.get(cat, {}):
            subcovers.setdefault(cat, {})[sub] = products[0]["images"][0]

(root / "photos.js").write_text(
    "// Made by sync.py. Do not edit.\n"
    f"window.COVERS = {json.dumps(covers)};\n"
    f"window.SUBCOVERS = {json.dumps(subcovers)};\n"
    f"window.HOME_BANNER = {json.dumps(banners[0] if banners else '')};\n"
    f"const REAL = {json.dumps(list(items.values()))};\n"
    "window.PRODUCTS = REAL;\n",
    encoding="utf-8"
)

dist = root / "dist"
shutil.rmtree(dist, ignore_errors=True)
dist.mkdir()

for name in [
    "index.html",
    "admin.html",
    "config.js",
    "catalog.js",
    "products.js",
    "videos.js",
    "photos.js"
]:
    shutil.copy(root / name, dist / name)

for folder in ["images", "store", "videos"]:
    shutil.copytree(root / folder, dist / folder)

print("Done: dist/ is ready")
