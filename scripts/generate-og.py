"""Generate PayoutSnap share cards and the brand icon.

Run from the project root:  python scripts/generate-og.py

Uses Pillow + local Segoe UI fonts. Output PNGs are committed to public/,
so Cloudflare Pages does not need Python at build time.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OG_DIR = ROOT / "public" / "og"
BRAND_DIR = ROOT / "public" / "brand"

W, H = 1200, 630
SS = 2  # supersample for crisp text

INK = "#10251D"
INK_2 = "#17352A"
LIME = "#C7F36B"
CREAM = "#F7F4EA"
MUTED = "#A9BAB0"
CARD = "#F7F4EA"
CARD_INK = "#17231D"
CARD_MUTED = "#63736A"
CARD_LINE = "#D9DED4"

FONT_DIR = Path("C:/Windows/Fonts")
FONT_BOLD = FONT_DIR / "segoeuib.ttf"
FONT_REGULAR = FONT_DIR / "segoeui.ttf"
FONT_MONO = FONT_DIR / "consolab.ttf"


def font(path, size):
    return ImageFont.truetype(str(path), size * SS)


def px(value):
    return value * SS


def text(draw, xy, value, fnt, fill, anchor=None):
    draw.text((px(xy[0]), px(xy[1])), value, font=fnt, fill=fill, anchor=anchor)


def wrap(draw, value, fnt, max_width):
    words = value.split()
    lines = []
    current = ""
    for word in words:
        candidate = word if not current else current + " " + word
        width = draw.textlength(candidate, font=fnt)
        if width <= px(max_width) or not current:
            current = candidate
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def background(draw):
    draw.rectangle([0, 0, px(W), px(H)], fill=INK)

    # Faint grid, offset so it never competes with text.
    for x in range(0, W, 60):
        draw.line([(px(x), 0), (px(x), px(H))], fill=INK_2, width=SS)
    for y in range(0, H, 60):
        draw.line([(0, px(y)), (px(W), px(y))], fill=INK_2, width=SS)

    # Oversized rings behind the receipt card.
    cx, cy, radius = 980, 330, 300
    for extra in (0, 70, 140):
        r = radius + extra
        draw.ellipse(
            [px(cx - r), px(cy - r), px(cx + r), px(cy + r)],
            outline="#1C3B2F",
            width=SS,
        )

    # Top accent bar.
    draw.rectangle([0, 0, px(W), px(9)], fill=LIME)


def brand(draw):
    draw.rounded_rectangle(
        [px(80), px(58), px(134), px(112)],
        radius=px(14),
        fill=LIME,
    )
    mark_font = font(FONT_BOLD, 38)
    text(draw, (93, 65), "P", mark_font, INK)
    dot = [px(112), px(94), px(121), px(103)]
    draw.ellipse(dot, fill=INK)

    wordmark = font(FONT_BOLD, 29)
    text(draw, (152, 72), "PayoutSnap", wordmark, CREAM)


def footer(draw, note):
    draw.line(
        [(px(80), px(536)), (px(660), px(536))],
        fill="#2B4A3E",
        width=SS,
    )
    fnt = font(FONT_BOLD, 19)
    text(draw, (80, 560), "payoutsnap.com", fnt, LIME)
    sep = font(FONT_REGULAR, 19)
    text(draw, (247, 560), "·", sep, MUTED)
    text(draw, (270, 560), note, sep, MUTED)


def receipt_card(draw, label, focal, rows, footnote):
    x, y, w, h = 760, 96, 360, 438

    draw.rounded_rectangle(
        [px(x + 14), px(y + 18), px(x + w + 14), px(y + h + 18)],
        radius=px(28),
        fill="#081510",
    )
    draw.rounded_rectangle(
        [px(x), px(y), px(x + w), px(y + h)],
        radius=px(28),
        fill=CARD,
    )

    # Punch holes, like a receipt.
    for i in range(17):
        cx = x + 20 + i * 20
        draw.ellipse(
            [px(cx - 3), px(y + h - 8), px(cx + 3), px(y + h + 2)],
            fill=INK,
        )

    label_font = font(FONT_MONO, 13)
    text(draw, (x + 34, y + 34), label.upper(), label_font, CARD_MUTED)

    focal_font = font(FONT_BOLD, 58)
    text(draw, (x + 34, y + 62), focal, focal_font, CARD_INK)

    row_label = font(FONT_REGULAR, 17)
    row_value = font(FONT_MONO, 17)
    cursor = y + 178
    for name, value, strong in rows:
        if strong:
            draw.line(
                [(px(x + 34), px(cursor - 18)), (px(x + w - 34), px(cursor - 18))],
                fill=CARD_LINE,
                width=SS,
            )
        text(draw, (x + 34, cursor), name, row_label, CARD_MUTED)
        text(
            draw,
            (x + w - 34, cursor),
            value,
            row_value,
            CARD_INK if strong else CARD_INK,
            anchor="ra",
        )
        cursor += 52

    note = font(FONT_REGULAR, 14)
    text(draw, (x + 34, y + h - 64), footnote, note, CARD_MUTED)


def title_block(draw, eyebrow, lines, subtitle):
    eyebrow_font = font(FONT_MONO, 15)
    text(draw, (80, 172), eyebrow.upper(), eyebrow_font, LIME)

    title_font = font(FONT_BOLD, 92)
    y = 204
    for line in lines:
        text(draw, (78, y), line, title_font, CREAM)
        y += 98

    sub_font = font(FONT_REGULAR, 29)
    sub_y = max(y + 18, 430)
    for line in wrap(draw, subtitle, sub_font, 600):
        text(draw, (82, sub_y), line, sub_font, MUTED)
        sub_y += 40


def icon():
    size = 512
    image = Image.new("RGB", (size, size), INK)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle([0, 0, size, size], radius=112, fill=INK)
    draw.rounded_rectangle([56, 56, 456, 456], radius=88, fill=LIME)
    fnt = font(FONT_BOLD, 250)
    bbox = draw.textbbox((0, 0), "P", font=fnt)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(
        ((size - tw) / 2 - bbox[0], (size - th) / 2 - bbox[1] - 14),
        "P",
        font=fnt,
        fill=INK,
    )
    draw.ellipse([342, 342, 400, 400], fill=INK)
    image.save(BRAND_DIR / "payoutsnap-icon.png", optimize=True)


def build(name, eyebrow, title_lines, subtitle, card_args, footer_note):
    image = Image.new("RGB", (px(W), px(H)), INK)
    draw = ImageDraw.Draw(image)
    background(draw)
    brand(draw)
    title_block(draw, eyebrow, title_lines, subtitle)
    receipt_card(draw, *card_args)
    footer(draw, footer_note)
    image = image.resize((W, H), Image.LANCZOS)
    image.save(OG_DIR / name, optimize=True)


def main():
    OG_DIR.mkdir(parents=True, exist_ok=True)
    BRAND_DIR.mkdir(parents=True, exist_ok=True)

    build(
        "home.png",
        "Fee tools · rate-checked",
        ["Fee", "Calculators"],
        "Know what you keep after platform fees.",
        (
            "Available now",
            "eBay",
            [
                ("Fee calculator", "Live", False),
                ("Sales tax", "Handled", False),
                ("Payout", "Shown", False),
                ("More platforms", "Soon", True),
            ],
            "Start with the eBay fee calculator.",
        ),
        "Rates checked against eBay",
    )

    build(
        "ebay-fee-calculator.png",
        "Focused calculator page · U.S. sellers",
        ["eBay Fee", "Calculator"],
        "Enter a sale. See every fee and your payout.",
        (
            "The result",
            "Clear",
            [
                ("Final value fee", "Itemized", False),
                ("Per-order fee", "Included", False),
                ("Sales tax", "Excluded", False),
                ("Net profit", "Shown", True),
            ],
            "Runs in your browser.",
        ),
        "Rates checked against eBay",
    )

    build(
        "about.png",
        "Independent tool · Rate methodology",
        ["About", "PayoutSnap"],
        "See how the rates are checked.",
        (
            "Rate check",
            "Checked",
            [
                ("Data sources", "2 official", False),
                ("Standard categories", "9", False),
                ("Store categories", "17", False),
                ("Sales tax", "Excluded", True),
            ],
            "Rates checked against eBay.",
        ),
        "Independent · No login",
    )

    build(
        "privacy.png",
        "Plain-language policy",
        ["Privacy", "Policy"],
        "Analytics: pvuv.ai · no ad trackers",
        (
            "Visit analytics",
            "pvuv.ai",
            [
                ("Calculator", "On-device", False),
                ("Ad pixels", "Not used", False),
                ("Analytics", "pvuv.ai", False),
                ("Details", "In policy", True),
            ],
            "Pseudonymous visit statistics.",
        ),
        "Privacy policy · PayoutSnap",
    )

    build(
        "terms.png",
        "Plain-language terms",
        ["Terms of", "Service"],
        "Know the limits before you rely on an estimate.",
        (
            "The short version",
            "Free",
            [
                ("Price", "$0.00", False),
                ("Account", "Not required", False),
                ("Rates", "May change", False),
                ("Your invoice", "Always wins", True),
            ],
            "Estimates only. Confirm fees in eBay Seller Hub.",
        ),
        "Free to use · No login required",
    )

    build(
        "ebay-sales-tax-fees.png",
        "eBay sales tax guide · 2026",
        ["eBay Sales", "Tax Fees"],
        "Does eBay charge final value fees on sales tax?",
        (
            "Short answer",
            "Yes",
            [
                ("Fee base", "Includes tax", False),
                ("Remitted tax", "Excluded", False),
                ("Bank payout", "Lower", False),
                ("0% vs 8% math", "Compared", True),
            ],
            "Calculated from verified 2026 U.S. rates.",
        ),
        "eBay sales tax fee guide · PayoutSnap",
    )

    build(
        "ebay-promoted-listings-calculator.png",
        "Promoted Listings · 2026",
        ["Promoted", "Ad Fee Impact"],
        "Compare 0%, 2%, 5%, and 10% eBay ad rates side by side.",
        (
            "Ad rates",
            "0–10%",
            [
                ("Base total", "With tax", False),
                ("2% ad rate", "Computed", False),
                ("5% ad rate", "Computed", False),
                ("10% ad rate", "Compared", True),
            ],
            "Standard cost-per-sale ad fee math.",
        ),
        "Promoted Listings guide · PayoutSnap",
    )

    build(
        "ebay-fee-rates-by-category.png",
        "Verified 2026 U.S. schedule",
        ["eBay Fee", "Rate Tables"],
        "11 individual-seller and 17 eBay Store category rates.",
        (
            "Categories",
            "28 total",
            [
                ("Individual", "11 rules", False),
                ("eBay Store", "17 rules", False),
                ("Tiered & cliff", "Explained", False),
                ("Per-order fee", "$0.30/$0.40", True),
            ],
            "Checked against official eBay fee pages.",
        ),
        "2026 U.S. eBay fee schedule · PayoutSnap",
    )

    icon()
    print("Wrote all OG share cards and brand icon.")


if __name__ == "__main__":
    main()
