"""헤더 로고 글자 "보험과 분쟁"을 SVG 경로로 만들어 src/ui/wordmark-paths.ts 에 써요.

앱 글꼴(IBM Plex Sans KR Bold, OFL)의 글자 윤곽을 가져와서
'험'의 받침 ㅁ 은 방패로, '쟁'의 모음 ㅐ 는 번개로 바꿔요.

실행 (개발할 때만, 앱은 결과 파일만 써요):
    pip install fonttools skia-pathops
    python scripts/make-wordmark.py
"""

from pathlib import Path

import pathops
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "node_modules/@expo-google-fonts/ibm-plex-sans-kr/700Bold/IBMPlexSansKR_700Bold.ttf"
OUT = ROOT / "src/ui/wordmark-paths.ts"

TEXT = "보험과 분쟁"

# 글꼴 단위(1000 = 1em). 기준선 0, 위가 +. 글자 사이 틈을 재서 정했어요.
HEOM_CUT = 197  # '험': 이 높이 아래가 받침 ㅁ (ㅁ: x 218~801, y -145~178)
HEOM_MIEUM = (218, -145, 801, 178)
JAENG_CUT_Y = 238  # '쟁': 이 높이 위가 ㅈ·ㅐ, 아래가 받침 ㅇ
JAENG_CUT_X = 491  # '쟁' 위쪽에서 이 x 왼쪽이 ㅈ, 오른쪽이 ㅐ (ㅐ: x 499~818, y 236~779)
JAENG_AE = (499, 236, 818, 779)


def glyph_path(font, ch):
    gs = font.getGlyphSet()
    name = font.getBestCmap()[ord(ch)]
    pen = DecomposingRecordingPen(gs)
    gs[name].draw(pen)
    p = pathops.Path()
    pp = p.getPen()
    pen.replay(pp)
    return p, font["hmtx"][name][0]


def rect(x0, y0, x1, y1):
    p = pathops.Path()
    p.moveTo(x0, y0)
    p.lineTo(x1, y0)
    p.lineTo(x1, y1)
    p.lineTo(x0, y1)
    p.close()
    return p


def clip(p, *rects):
    keep = pathops.Path()
    for r in rects:
        keep = pathops.op(keep, r, pathops.PathOp.UNION)
    return pathops.op(p, keep, pathops.PathOp.INTERSECTION)


def poly(points):
    p = pathops.Path()
    p.moveTo(*points[0])
    for pt in points[1:]:
        p.lineTo(*pt)
    p.close()
    return p


def shield(box, stroke):
    """로고(icons.tsx shield)와 같은 방패 윤곽을 선 두께 stroke 의 테두리로 만들어요."""
    x0, y0, x1, y1 = box

    def outline(inset):
        a, b, c, d = x0 + inset, y0 + inset * 1.25, x1 - inset, y1 - inset * 0.5
        w, h = c - a, d - b
        # 위가 +인 좌표: 뾰족한 아래 끝(b), 어깨(d - 0.15h), 가운데 꼭대기(d)
        pts = [(a + w / 2, d), (c, d - h * 0.15), (c, b + h * 0.5)]
        # 오른쪽 곡선 → 아래 끝 → 왼쪽 곡선 (곡선은 선분 여러 개로)
        def bez(p0, p1, p2, p3, n=10):
            out = []
            for i in range(1, n + 1):
                t = i / n
                mt = 1 - t
                out.append(
                    (
                        mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0],
                        mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1],
                    )
                )
            return out

        pts += bez((c, b + h * 0.5), (c, b + h * 0.2), (a + w / 2, b), (a + w / 2, b))
        pts += bez((a + w / 2, b), (a + w / 2, b), (a, b + h * 0.2), (a, b + h * 0.5))
        pts += [(a, d - h * 0.15)]
        return poly(pts)

    outer = outline(0)
    inner = outline(stroke)
    return pathops.op(outer, inner, pathops.PathOp.DIFFERENCE)


def bolt(box):
    """ㅐ 자리를 채우는 번개."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    # 0~1 상자 좌표 (위가 1)
    pts = [(0.58, 1.0), (0.0, 0.43), (0.40, 0.43), (0.16, 0.0), (1.0, 0.60), (0.58, 0.60), (0.92, 1.0)]
    return poly([(x0 + u * w, y0 + v * h) for u, v in pts])


def to_svg(p, dx, ascent):
    """글꼴 좌표(위가 +)를 SVG 좌표(아래가 +)로 옮겨 경로 문자열로 만들어요."""
    out = []
    for verb, pts in p:
        if verb == pathops.PathVerb.MOVE:
            out.append("M%d %d" % (round(pts[0][0] + dx), round(ascent - pts[0][1])))
        elif verb == pathops.PathVerb.LINE:
            out.append("L%d %d" % (round(pts[0][0] + dx), round(ascent - pts[0][1])))
        elif verb == pathops.PathVerb.QUAD:
            (a, b), (c, d) = pts
            out.append("Q%d %d %d %d" % (round(a + dx), round(ascent - b), round(c + dx), round(ascent - d)))
        elif verb == pathops.PathVerb.CUBIC:
            (a, b), (c, d), (e, f) = pts
            out.append(
                "C%d %d %d %d %d %d"
                % (round(a + dx), round(ascent - b), round(c + dx), round(ascent - d), round(e + dx), round(ascent - f))
            )
        elif verb == pathops.PathVerb.CLOSE:
            out.append("Z")
    return "".join(out)


def main():
    font = TTFont(FONT)
    ascent, descent = font["hhea"].ascent, font["hhea"].descent  # 1085, -415 → 줄 높이 1.5em
    x = 0
    glyphs, shield_d, bolt_d = [], '', ''
    for ch in TEXT:
        if ch == " ":
            x += font["hmtx"]["space"][0]
            continue
        p, adv = glyph_path(font, ch)
        if ch == "험":
            p = clip(p, rect(-100, HEOM_CUT, adv + 100, 1200))
            x0, y0, x1, y1 = HEOM_MIEUM
            cx, w = (x0 + x1) / 2 + 10, 420
            shield_d = to_svg(shield((cx - w / 2, y0 - 70, cx + w / 2, y1 + 25), 84), x, ascent)
        if ch == "쟁":
            p = clip(p, rect(-100, JAENG_CUT_Y, JAENG_CUT_X, 1200), rect(-100, -400, adv + 100, JAENG_CUT_Y))
            bolt_d = to_svg(bolt(JAENG_AE), x, ascent)
        glyphs.append(to_svg(p, x, ascent))
        x += adv
    width, height = x, ascent - descent
    OUT.write_text(
        "// scripts/make-wordmark.py 가 만든 파일이에요. 직접 고치지 말고 스크립트를 다시 실행해 주세요.\n"
        "// 앱 글꼴 IBM Plex Sans KR Bold(SIL OFL 1.1)의 글자 윤곽에서 '험'의 ㅁ 을 방패로, '쟁'의 ㅐ 를 번개로 바꿨어요.\n"
        f"export const WORDMARK = {{\n  width: {width},\n  height: {height},\n"
        f"  /** 글자 부분 */\n  glyphs: {glyphs!r},\n"
        f"  /** '험'의 ㅁ 자리 방패 */\n  shield: {shield_d!r},\n  /** '쟁'의 ㅐ 자리 번개 */\n  bolt: {bolt_d!r},\n}} as const;\n".replace("'", '"'),
        encoding="utf-8",
    )
    print("wrote", OUT.relative_to(ROOT), width, "x", height)


if __name__ == "__main__":
    main()
