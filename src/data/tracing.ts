// Stroke paths for Mark Makers tracing. Every shape lives in a 100 x 100 box.
// A shape is a list of strokes; a stroke is an ordered polyline the child
// follows from its first point to its last (so order and direction are taught).
//
// Screen angles: 0 = right, 90 = down, -90 = up. An arc from a0 to a1 with
// a1 < a0 travels anticlockwise on screen (over the top, then to the left).

export type Pt = [number, number]
export type Stroke = Pt[]

export interface TraceShape {
  id: string
  label: string
  kind: 'letter' | 'digit' | 'picture' | 'pattern'
  strokes: Stroke[]
  /** 1 = easiest */
  level: 1 | 2 | 3
  emoji?: string
}

export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, step = 12): Stroke {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step))
  const out: Stroke = []
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180
    out.push([round(cx + rx * Math.cos(a)), round(cy + ry * Math.sin(a))])
  }
  return out
}

export function line(a: Pt, b: Pt): Stroke {
  return [a, b]
}

export function join(...parts: Stroke[]): Stroke {
  return parts.flat()
}

export function spiral(cx: number, cy: number, r0: number, r1: number, turns: number): Stroke {
  const n = Math.ceil(turns * 30)
  const out: Stroke = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const a = -Math.PI / 2 - t * turns * 2 * Math.PI
    const r = r0 + (r1 - r0) * t
    out.push([round(cx + r * Math.cos(a)), round(cy + r * Math.sin(a))])
  }
  return out
}

function round(v: number): number {
  return Math.round(v * 10) / 10
}

const dot = (x: number, y: number): Stroke => [[x, y], [x, y + 1.5]]

// Shared bowl used by a, d, g, q: anticlockwise from the top right.
const bowl = () => arc(46, 61, 19, 23, -50, -410)

// ---- Lower-case letters (print) -------------------------------------------
const L = (id: string, strokes: Stroke[], level: 1 | 2 | 3 = 2): TraceShape => ({ id: `letter-${id}`, label: id, kind: 'letter', strokes, level })

export const LETTERS: TraceShape[] = [
  // curly family: c a d o g q e s f
  L('c', [arc(52, 61, 21, 24, -40, -320)], 1),
  L('a', [join(bowl(), line([65, 40], [65, 85]))]),
  L('d', [join(bowl(), line([65, 12], [65, 85]))]),
  L('o', [arc(50, 61, 21, 24, -90, -450)], 1),
  L('g', [join(bowl(), line([65, 40], [65, 88]), arc(52, 88, 13, 8, 0, 165))], 3),
  L('q', [join(bowl(), line([65, 40], [65, 100]), line([65, 100], [74, 94]))], 3),
  L('e', [join(line([30, 61], [71, 61]), arc(50, 61, 21, 24, 0, -320))], 3),
  L('s', [join(arc(50, 49, 16, 12, -25, -270), arc(50, 73, 17, 12, -90, 155))], 3),
  L('f', [join(arc(58, 24, 12, 11, -10, -180), line([46, 24], [46, 85])), line([32, 44], [62, 44])], 3),
  // down-and-up family: l t i u y j
  L('l', [line([50, 12], [50, 85])], 1),
  L('t', [join(line([46, 20], [46, 75]), arc(56, 75, 10, 10, 180, 90)), line([32, 40], [62, 40])]),
  L('i', [line([50, 38], [50, 85]), dot(50, 22)], 1),
  L('u', [join(line([32, 38], [32, 66]), arc(50, 66, 18, 19, 180, 0), line([68, 66], [68, 38]), line([68, 38], [68, 85]))]),
  L('y', [line([30, 38], [52, 72]), line([72, 38], [40, 100])], 3),
  L('j', [join(line([56, 38], [56, 88]), arc(44, 88, 12, 8, 0, 170)), dot(56, 22)], 2),
  // down-and-over family: r n m h b p k
  L('r', [join(line([34, 38], [34, 85]), line([34, 85], [34, 54]), arc(50, 56, 16, 15, 180, 310))]),
  L('n', [join(line([32, 38], [32, 85]), line([32, 85], [32, 56]), arc(50, 57, 18, 17, 180, 360), line([68, 57], [68, 85]))]),
  L('m', [join(line([22, 38], [22, 85]), line([22, 85], [22, 56]), arc(36, 57, 14, 16, 180, 360), line([50, 57], [50, 85]), line([50, 85], [50, 57]), arc(64, 57, 14, 16, 180, 360), line([78, 57], [78, 85]))], 3),
  L('h', [join(line([32, 12], [32, 85]), line([32, 85], [32, 56]), arc(50, 57, 18, 17, 180, 360), line([68, 57], [68, 85]))]),
  L('b', [join(line([32, 12], [32, 85]), line([32, 85], [32, 58]), arc(50, 62, 18, 23, -165, 165))]),
  L('p', [join(line([32, 38], [32, 100]), line([32, 100], [32, 50]), arc(50, 61, 18, 23, -150, 155))]),
  L('k', [line([34, 12], [34, 85]), join(line([66, 40], [36, 64]), line([36, 64], [68, 85]))], 3),
  // zigzag family: v w x z
  L('v', [join(line([30, 38], [50, 85]), line([50, 85], [70, 38]))], 1),
  L('w', [join(line([20, 38], [32, 85]), line([32, 85], [50, 50]), line([50, 50], [68, 85]), line([68, 85], [80, 38]))], 2),
  L('x', [line([32, 38], [68, 85]), line([68, 38], [32, 85])], 1),
  L('z', [join(line([32, 38], [68, 38]), line([68, 38], [32, 85]), line([32, 85], [68, 85]))], 2),
]

// ---- Digits ------------------------------------------------------------------
const D = (id: string, strokes: Stroke[], level: 1 | 2 | 3 = 2): TraceShape => ({ id: `digit-${id}`, label: id, kind: 'digit', strokes, level })

export const DIGITS: TraceShape[] = [
  D('0', [arc(50, 55, 22, 35, -90, -450)], 1),
  D('1', [join(line([38, 30], [52, 18]), line([52, 18], [52, 90]))], 1),
  D('2', [join(arc(50, 38, 20, 19, -165, 30), line([67, 48], [28, 90]), line([28, 90], [74, 90]))], 2),
  D('3', [join(arc(48, 35, 18, 16, -160, 90), arc(48, 70, 21, 19, -90, 160))], 2),
  D('4', [join(line([58, 18], [26, 66]), line([26, 66], [76, 66])), line([58, 18], [58, 92])], 2),
  D('5', [join(line([36, 18], [34, 50]), arc(50, 67, 21, 21, -145, 150)), line([36, 18], [70, 18])], 3),
  D('6', [join(arc(52, 50, 22, 34, -60, -180), arc(50, 70, 20, 19, 180, 540))], 3),
  D('7', [join(line([28, 18], [72, 18]), line([72, 18], [40, 92]))], 1),
  D('8', [join(arc(50, 36, 16, 16, -30, -270), arc(50, 71, 19, 19, -90, 270), arc(50, 36, 16, 16, 90, -30))], 3),
  D('9', [join(arc(48, 36, 18, 18, 0, -360), line([66, 36], [62, 92]))], 2),
]

// ---- Pre-writing patterns -------------------------------------------------
const P = (id: string, label: string, strokes: Stroke[], level: 1 | 2 | 3): TraceShape => ({ id: `pattern-${id}`, label, kind: 'pattern', strokes, level })

const wave = (): Stroke => {
  const out: Stroke = []
  for (let x = 10; x <= 90; x += 4) out.push([x, round(50 + 16 * Math.sin(((x - 10) / 80) * Math.PI * 4))])
  return out
}

export const PATTERNS: TraceShape[] = [
  P('down', 'Rain lines', [line([25, 15], [25, 85]), line([50, 15], [50, 85]), line([75, 15], [75, 85])], 1),
  P('across', 'Path lines', [line([12, 30], [88, 30]), line([12, 55], [88, 55]), line([12, 80], [88, 80])], 1),
  P('circle', 'Bubble', [arc(50, 50, 32, 32, -90, -450)], 1),
  P('zigzag', 'Mountains', [join(line([10, 75], [26, 25]), line([26, 25], [42, 75]), line([42, 75], [58, 25]), line([58, 25], [74, 75]), line([74, 75], [90, 25]))], 2),
  P('wave', 'Waves', [wave()], 2),
  P('spiral', 'Snail shell', [spiral(50, 50, 4, 36, 2.5)], 3),
]

// ---- Pictures (houses, flowers, animals ...) ---------------------------------
const Pic = (id: string, label: string, emoji: string, level: 1 | 2 | 3, strokes: Stroke[]): TraceShape => ({ id: `picture-${id}`, label, kind: 'picture', emoji, level, strokes })

export const PICTURE_SHAPES: TraceShape[] = [
  Pic('balloon', 'balloon', '🎈', 1, [arc(50, 38, 22, 26, -90, -450), join(line([50, 64], [46, 76]), line([46, 76], [54, 86]), line([54, 86], [50, 96]))]),
  Pic('sun', 'sun', '☀️', 1, [arc(50, 50, 20, 20, -90, -450), line([50, 22], [50, 6]), line([78, 50], [94, 50]), line([50, 78], [50, 94]), line([22, 50], [6, 50])]),
  Pic('heart', 'heart', '❤️', 1, [join(arc(35, 38, 15, 15, 0, -200), line([20.9, 43], [50, 85])), join(arc(65, 38, 15, 15, 180, 380), line([79.1, 43], [50, 85]))]),
  Pic('house', 'house', '🏠', 1, [
    join(line([22, 45], [22, 90]), line([22, 90], [78, 90]), line([78, 90], [78, 45])),
    join(line([15, 48], [50, 14]), line([50, 14], [85, 48])),
    join(line([43, 90], [43, 66]), line([43, 66], [57, 66]), line([57, 66], [57, 90])),
  ]),
  Pic('tree', 'tree', '🌳', 2, [arc(50, 36, 28, 26, 120, -240), join(line([44, 60], [44, 92]), line([44, 92], [56, 92]), line([56, 92], [56, 60]))]),
  Pic('flower', 'flower', '🌸', 2, [
    arc(50, 34, 9, 9, -90, -450),
    arc(50, 15, 9, 9, 90, -270),
    arc(69, 34, 9, 9, 180, -180),
    arc(50, 53, 9, 9, -90, -450),
    arc(31, 34, 9, 9, 0, -360),
    join(line([50, 62], [50, 95])),
    join(arc(62, 80, 12, 6, 180, 360), arc(62, 80, 12, 6, 0, 180)),
  ]),
  Pic('fish', 'fish', '🐟', 2, [arc(45, 50, 28, 18, -10, -350), join(line([72, 47], [92, 32]), line([92, 32], [92, 68]), line([92, 68], [72, 53])), dot(32, 45)]),
  Pic('star', 'star', '⭐', 2, [join(line([50, 8], [61, 38]), line([61, 38], [94, 38]), line([94, 38], [67, 58]), line([67, 58], [77, 90]), line([77, 90], [50, 70]), line([50, 70], [23, 90]), line([23, 90], [33, 58]), line([33, 58], [6, 38]), line([6, 38], [39, 38]), line([39, 38], [50, 8]))]),
  Pic('cat', 'cat', '🐈', 2, [
    arc(50, 56, 28, 26, -90, -450),
    join(line([28, 40], [26, 14]), line([26, 14], [44, 31])),
    join(line([56, 31], [74, 14]), line([74, 14], [72, 40])),
    dot(40, 50), dot(60, 50),
    arc(50, 62, 8, 6, 20, 160),
  ]),
  Pic('snail', 'snail', '🐌', 3, [spiral(54, 50, 3, 24, 2), join(line([10, 76], [88, 76])), join(line([18, 76], [16, 50]), line([16, 50], [10, 38])), join(line([16, 50], [22, 38]))]),
  Pic('car', 'car', '🚗', 3, [
    join(line([10, 70], [10, 52]), line([10, 52], [28, 52]), line([28, 52], [38, 34]), line([38, 34], [66, 34]), line([66, 34], [76, 52]), line([76, 52], [90, 52]), line([90, 52], [90, 70]), line([90, 70], [10, 70])),
    arc(30, 72, 9, 9, -90, -450),
    arc(70, 72, 9, 9, -90, -450),
  ]),
  Pic('boat', 'boat', '⛵', 3, [
    join(line([10, 70], [90, 70]), line([90, 70], [76, 88]), line([76, 88], [24, 88]), line([24, 88], [10, 70])),
    line([50, 70], [50, 10]),
    join(line([50, 14], [80, 60]), line([80, 60], [50, 60])),
  ]),
]

export const ALL_SHAPES: TraceShape[] = [...PATTERNS, ...LETTERS, ...DIGITS, ...PICTURE_SHAPES]
export const SHAPE_BY_ID: Record<string, TraceShape> = Object.fromEntries(ALL_SHAPES.map((s) => [s.id, s]))

export function letterShape(grapheme: string): TraceShape | undefined {
  return SHAPE_BY_ID[`letter-${grapheme}`]
}
