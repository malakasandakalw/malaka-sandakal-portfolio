"""Turns malaka-sandakal-cartoon.png into flat paper cut-outs (SVG paths).

Run from the project folder:  python3 art/trace.py
Needs Pillow and numpy. Writes the pieces to src/art/. Each colour is a class
(.skin1, .suit2, .red1 ...) so the site's themes can colour them.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).parent
OUT = HERE.parent / 'src' / 'art'
source = Image.open(HERE / 'malaka-sandakal-cartoon.png').convert('RGBA')
W, H = source.size
pixels = np.array(source)
smooth = np.array(source.convert('RGB').filter(ImageFilter.MedianFilter(3))).astype(float)


def oklab(rgb):
    c = rgb / 255
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    lms = np.cbrt(c @ np.array([[0.4122, 0.5363, 0.0515], [0.2119, 0.6807, 0.1074], [0.0883, 0.2817, 0.63]]).T)
    return lms @ np.array([[0.2105, 0.7936, -0.0041], [1.978, -2.4286, 0.4506], [0.0259, 0.7828, -0.8087]]).T


lab = oklab(smooth)
L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
chroma = np.hypot(A, B)


def blur(mask, r):
    return np.array(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) / 255


def poly(*points):
    m = Image.new('1', (W, H))
    ImageDraw.Draw(m).polygon(points, fill=1)
    return np.array(m)


# Trim two pixels off the edge: the original has a pale fringe there.
solid = np.array(Image.fromarray(((pixels[..., 3] > 200) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5))) > 0

# ---------- where each piece is ----------
HEAD = solid & poly(
    (440, 100), (820, 100), (820, 470), (734, 468), (728, 484), (716, 497), (700, 511), (680, 525), (660, 537),
    (640, 549), (620, 562), (604, 574), (592, 576), (584, 570), (574, 554), (566, 538), (561, 520), (558, 500),
    (440, 480))
# The tie in the original is left out. This is the shirt that was behind it.
BEHIND_TIE = solid & poly(
    (550, 587), (568, 576), (590, 579), (606, 576), (625, 590), (642, 612), (624, 645), (605, 677), (593, 699),
    (579, 725), (567, 751), (557, 778), (540, 816), (532, 812), (532, 778), (490, 778), (497, 747), (507, 715),
    (517, 686), (528, 660), (538, 642), (530, 622))
COLLAR_SHADOW = poly((552, 588), (528, 618), (518, 640), (538, 648), (566, 622), (594, 596)) | poly(
    (602, 584), (642, 612), (628, 640), (606, 612)) | poly((606, 650), (624, 645), (557, 778), (548, 778), (580, 716))
# Drawn by hand on top: the top button undone, the collar lying open, then the
# line the buttons sit on and the buttons.
FRONT = (
    '<path class="skin3" d="M567 551L597 568L630 553L617 590L589 637L577 592Z"/>'
    '<path class="skin4" d="M567 551L577 592L589 637L592 630Q584 592 579 560Z"/>'
    '<path class="fold" d="M571 557Q575 574 577 592L589 637L617 590Q619 573 625 560"/>'
    '<path class="fold" d="M577 592Q548 604 519 638M617 590Q629 598 641 612"/>'
    '<path class="fold thin" d="M591 640Q588 692 548 776"/>'
    '<circle class="button" cx="578" cy="674" r="4.6"/><circle class="button" cx="557" cy="733" r="4.6"/>')
LENSES = poly((524, 328), (606, 324), (602, 372), (560, 381), (530, 376)) | poly(
    (632, 322), (716, 317), (714, 366), (690, 376), (640, 374))
SCROLL = poly((450, 775), (540, 775), (566, 1165), (490, 1165), (455, 800))
HAND = poly((462, 1150), (560, 1150), (590, 1165), (584, 1264), (462, 1264))

SOCKETS = poly((540, 350), (550, 332), (574, 325), (592, 330), (601, 345), (588, 354), (562, 355)) | poly(
    (643, 344), (655, 327), (674, 322), (692, 327), (706, 343), (692, 351), (660, 351))


def eye(x, y, flip=1):
    # White, iris, pupil, glint, then the lids. The outer corner is on the flip side.
    f = lambda dx, dy: f'{x + dx * flip} {y + dy}'
    lid = f'M{f(-29, 9)}Q{f(-14, -8)} {f(2, -7.5)}Q{f(15, -6)} {f(21, 4)}'
    return (f'<path class="white" d="M{f(-20, 4)}Q{f(-10, -7)} {f(2, -7.5)}Q{f(13, -6)} {f(19, 4)}Q{f(4, 9)} {f(-20, 4)}z"/>'
            f'<circle class="skin4" cx="{x}" cy="{y - 0.5}" r="8.6"/><circle class="ink" cx="{x}" cy="{y - 0.5}" r="5.4"/>'
            f'<circle class="white" cx="{x + 3.5}" cy="{y - 4}" r="2.3"/>'
            f'<path class="lid" d="{lid}"/><path class="crease" d="M{f(-20, -6)}Q{f(-6, -18)} {f(14, -13)}"/>'
            f'<path class="crease" d="M{f(-17, 10)}Q{f(0, 17)} {f(17, 9)}"/>')


EYES = eye(574, 341) + eye(674, 337, -1)

# ---------- colours ----------
INK, HAIR1, HAIR2, SKIN4, SKIN3, SKIN2, SKIN1, LIP, WHITE = range(9)
head_names = ['ink', 'hair1', 'hair2', 'skin4', 'skin3', 'skin2', 'skin1', 'lip', 'white']
SUIT1, SUIT2, SUIT3, SHIRT2, SHIRT1, RED2, RED1, GOLD = range(1, 9)
body_names = ['ink', 'suit1', 'suit2', 'suit3', 'shirt2', 'shirt1', 'red2', 'red1', 'gold']


def steps(value, *limits):
    return sum((value > limit).astype(int) for limit in limits)


def head_classes():
    skin = np.choose(steps(L, 0.23, 0.43, 0.59, 0.74), [INK, SKIN4, SKIN3, SKIN2, SKIN1])
    hair = np.choose(steps(L, 0.235, 0.37), [INK, HAIR1, HAIR2])
    out = np.where((chroma < 0.055) | ((B < 0.0) & ~LENSES), hair, skin)
    rows, columns = np.arange(H)[:, None], np.arange(W)[None]
    out = np.where((rows < 235) & (L < 0.5) & (chroma < 0.075), hair, out)
    # Only the hair on top shines. Brows, beard and sideburns are plain dark.
    face = (rows > 235) & (out <= HAIR2)
    out = np.where(face, np.choose(steps(L, 0.3, 0.5, 0.7), [INK, SKIN4, SKIN2, SKIN1]), out)
    # A warm fringe runs down the right of the hair.
    out = np.where((columns > 752) & (rows < 345) & (out > HAIR2), INK, out)
    frames = poly((700, 312), (765, 335), (765, 365), (716, 345)) | poly((505, 320), (735, 310), (735, 385), (505, 385))
    out = np.where(frames & ~LENSES & (chroma < 0.06) & (L < 0.62), INK, out)
    # The glasses have a purple glare. Read them by brightness alone.
    glass = np.choose(steps(L, 0.3, 0.42, 0.55, 0.69), [INK, SKIN4, SKIN3, SKIN2, SKIN1])
    glass = np.where((L > 0.8) & (chroma < 0.075), WHITE, glass)
    # The eyes are drawn by hand, in EYES. Clear the space for them.
    glass = np.where(SOCKETS, SKIN2, glass)
    out = np.where(LENSES, glass, out)
    lips = poly((578, 432), (604, 416), (624, 421), (646, 418), (670, 431), (640, 447), (605, 447))
    return np.where(lips & (A > 0.075) & (L > 0.5) & (L < 0.8), LIP, out)


def body_classes():
    out = np.choose(steps(L, 0.195, 0.262, 0.36), [INK, SUIT1, SUIT2, SUIT3])
    opening = poly((440, 480), (600, 560), (735, 470), (735, 500), (648, 615), (600, 690), (540, 800), (440, 800))
    out = np.where(opening & (B < -0.02) & (L > 0.55), np.where(L > 0.76, SHIRT1, SHIRT2), out)
    out = np.where((A > 0.12) & (L > 0.27), np.where(L > 0.49, RED1, RED2), out)
    return np.where(BEHIND_TIE, np.where(COLLAR_SHADOW, SHIRT2, SHIRT1), out)


# ---------- tracing ----------
SCALE = 2


def contours(field):
    """Closed outlines of field > 0.5 (marching squares), inside on the left."""
    f = np.pad(field, 1)
    inside = f > 0.5
    code = inside[:-1, :-1] * 1 + inside[:-1, 1:] * 2 + inside[1:, 1:] * 4 + inside[1:, :-1] * 8
    ys, xs = np.nonzero((code > 0) & (code < 15))
    table = {1: 'LT', 2: 'TR', 3: 'LR', 4: 'RB', 5: 'LTRB', 6: 'TB', 7: 'LB', 8: 'BL', 9: 'BT', 10: 'TRBL',
             11: 'BR', 12: 'RL', 13: 'RT', 14: 'TL'}
    follow, at = {}, {}

    def cut(a, b):
        return (0.5 - a) / (b - a)

    for y, x in zip(ys.tolist(), xs.tolist()):
        tl, tr, br, bl = f[y, x], f[y, x + 1], f[y + 1, x + 1], f[y + 1, x]
        pairs = table[int(code[y, x])]
        for i in range(0, len(pairs), 2):
            keys = []
            for side in pairs[i:i + 2]:
                if side == 'T':
                    key, p = (x, y, 0), (x + cut(tl, tr), y)
                elif side == 'B':
                    key, p = (x, y + 1, 0), (x + cut(bl, br), y + 1)
                elif side == 'L':
                    key, p = (x, y, 1), (x, y + cut(tl, bl))
                else:
                    key, p = (x + 1, y, 1), (x + 1, y + cut(tr, br))
                at[key] = p
                keys.append(key)
            follow[keys[0]] = keys[1]
    while follow:
        start, key = follow.popitem()
        loop = [at[start]]
        while key != start and key in follow:
            loop.append(at[key])
            key = follow.pop(key)
        yield np.array(loop) - 1 + 0.5


def simplify(points, tolerance):
    """Ramer-Douglas-Peucker on a closed loop."""
    n = len(points)
    far = int(np.argmax(((points - points[0]) ** 2).sum(1)))
    keep = {0, far}
    loop = np.vstack([points, points[:1]])
    stack = [(0, far), (far, n)]
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        p, q = loop[a], loop[b]
        d = q - p
        mid = loop[a + 1:b] - p
        length = np.hypot(*d)
        dist = np.abs(mid[:, 0] * d[1] - mid[:, 1] * d[0]) / length if length else np.hypot(*mid.T)
        i = int(np.argmax(dist))
        if dist[i] > tolerance:
            keep.add(a + 1 + i)
            stack += [(a, a + 1 + i), (a + 1 + i, b)]
    return points[sorted(k for k in keep if k < n)]


def path(mask, origin, soft, tolerance, smallest, sharp=True):
    """Outline of a mask as SVG path data, with gently rounded corners."""
    big = Image.fromarray((mask * 255).astype('uint8')).resize((mask.shape[1] * SCALE, mask.shape[0] * SCALE), Image.BICUBIC)
    field = np.array(big.filter(ImageFilter.GaussianBlur(soft * SCALE))) / 255
    data = []
    for loop in contours(field):
        loop = loop / SCALE
        x, y = loop.T
        if abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2 < smallest:
            continue
        loop = simplify(loop, tolerance) + origin
        if len(loop) < 3:
            continue
        mids = (loop + np.roll(loop, -1, 0)) / 2
        num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.').replace('-0.', '-.') or '0'
        now = np.round(mids[-1], 1)
        d = f'M{num(now[0])} {num(now[1])}'
        for corner, mid in zip(loop, mids):
            c, m = np.round(corner, 1) - now, np.round(mid, 1) - now
            d += 'q' + ' '.join(num(v) for v in (*c, *m)).replace(' -', '-')
            now = np.round(mid, 1)
        data.append(d + 'z')
    return ''.join(data)


def piece(labels, where, names, soft=0.8, tolerance=0.6, smallest=14, tidy=1.4):
    """Stacked layers: each is cut from everything lighter than it, so there are no gaps."""
    ys, xs = np.nonzero(where)
    x0, x1, y0, y1 = xs.min() - 4, xs.max() + 5, ys.min() - 4, ys.max() + 5
    y0, x0 = max(y0, 0), max(x0, 0)
    where, labels = where[y0:y1, x0:x1], labels[y0:y1, x0:x1]
    # Soft vote between neighbours, so single stray pixels go with the crowd.
    votes = np.stack([blur((labels == k) & where, tidy) for k in range(len(names))])
    labels = votes.argmax(0)
    out = []
    for k, name in enumerate(names):
        if k and not ((labels == k) & where).any():
            continue
        d = path(where & (labels >= k), (x0, y0), soft, tolerance, smallest)
        if d:
            out.append(f'<path class="{name}" d="{d}"/>')
    return ''.join(out)


def silhouette(where, soft=1.6, tolerance=0.6):
    ys, xs = np.nonzero(where)
    y0, x0 = max(ys.min() - 6, 0), max(xs.min() - 6, 0)
    return path(where[y0:ys.max() + 7, x0:xs.max() + 7], (x0, y0), soft, tolerance, 400)


def save(name, text):
    OUT.mkdir(exist_ok=True)
    (OUT / name).write_text(text + '\n')
    print(f'{name:18} {len(text) / 1024:6.1f} KB')


def figure_classes(body):
    """All of it below the neck, graduation and all."""
    names = [*body_names, 'skin4', 'skin3', 'skin2', 'skin1']
    red1, red2, gold = (names.index(n) for n in ('red1', 'red2', 'gold'))
    out = body
    warm = (B > 0.04) & (A < 0.2) & (chroma > 0.06)
    hand = np.choose(steps(L, 0.25, 0.43, 0.59, 0.74), [0] + [names.index(f'skin{n}') for n in (4, 3, 2, 1)])
    out = np.where(HAND & warm, hand, out)
    out = np.where(SCROLL & (B > 0.07) & (A < 0.15) & (L > 0.5), gold, out)
    out = np.where(SCROLL & (L > 0.3) & (out != red1) & (out != red2) & (out != gold), red1, out)
    out = np.where(poly((488, 1180), (540, 1194), (552, 1206), (536, 1222), (498, 1228)) & (L > 0.2), red2, out)
    # The lettering on the scroll says nothing. Paint it out.
    out = np.where(poly((480, 812), (526, 812), (532, 903), (484, 903)), red1, out)
    out = np.where(poly((493, 1018), (546, 1018), (556, 1130), (500, 1130)), red1, out)
    return out, names


# The logo: the head in a few big shapes. Glasses, brows and moustache are
# drawn by hand, heavier than life, so it still reads at the size of a tab.
JAW = HEAD & poly(
    (440, 100), (820, 100), (820, 442), (733, 442), (724, 466), (698, 489), (662, 506), (622, 514), (592, 506),
    (566, 488), (549, 467), (520, 447), (440, 442))
FEATURES = (
    '<path class="rims" d="M533 334Q567 323 602 329Q609 333 605 353Q600 378 575 381Q545 383 536 371Q526 352 533 334z'
    'M640 328Q675 317 710 324Q715 341 709 361Q703 375 675 376Q648 375 640 357Q634 340 640 328zM606 340Q621 333 637 339'
    'M713 334L758 354M530 340L512 336"/>'
    '<circle class="ink" cx="574" cy="352" r="9.5"/><circle class="ink" cx="674" cy="348" r="9.5"/>'
    '<path class="ink" d="M536 306Q560 287 603 298L601 313Q566 305 540 317zM644 296Q686 280 716 305L710 315Q686 300 646 312z"/>'
    '<path class="ink" d="M564 436Q571 408 604 403Q623 411 644 404Q677 407 684 432Q663 432 644 420Q624 425 605 420Q586 431 564 436z"/>'
    '<path class="smile" d="M592 444Q628 470 664 440"/>')


def mark(head):
    flat = np.array([0, 0, 0, 1, 1, 2, 2, 2, 2])[head]
    flat = np.where(poly((528, 285), (735, 285), (735, 420), (700, 470), (560, 470), (528, 420)) & (flat == 0), 2, flat)
    shade = poly((540, 385), (585, 385), (560, 470), (700, 470), (735, 385), (735, 285), (528, 285))
    flat = np.where(shade & (flat == 1), 2, flat)
    return piece(flat, JAW, ['ink', 'skin3', 'skin2'], soft=2.2, tolerance=1.4, smallest=200, tidy=3) + FEATURES


if __name__ == '__main__':
    head, body = head_classes(), body_classes()
    rows = np.arange(H)[:, None]
    bust = solid & ~HEAD & (rows < 777)
    figure, figure_names = figure_classes(body)
    save('head.svg', piece(head, HEAD, head_names, tolerance=0.7, smallest=8, tidy=1.1) + EYES)
    save('head-edge.svg', silhouette(HEAD))
    save('body.svg', piece(body, bust, body_names) + FRONT)
    save('body-edge.svg', silhouette(bust))
    save('figure.svg', piece(figure, solid & ~HEAD, figure_names, tolerance=1.1, smallest=40, tidy=1.5) + FRONT)
    save('figure-edge.svg', silhouette(solid & ~HEAD))
    save('mark.svg', mark(head))
    edge = silhouette(JAW, soft=3, tolerance=1.5)
    save('mark-edge.svg', edge)
    colours = {'ink': '#0d1417', 'skin3': '#974f1c', 'skin2': '#d67b39'}
    icon = mark(head)
    for name, colour in colours.items():
        icon = icon.replace(f'class="{name}"', f'fill="{colour}"')
    line = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'
    icon = icon.replace('class="rims"', f'{line} stroke="#0d1417" stroke-width="14"')
    icon = icon.replace('class="smile"', f'{line} stroke="#512d19" stroke-width="9"')
    (OUT.parent.parent / 'public' / 'favicon.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="434 106 418 418"><path d="{edge}" fill="#fafbf8" '
        f'stroke="#fafbf8" stroke-width="22" stroke-linejoin="round"/>{icon}</svg>\n')
