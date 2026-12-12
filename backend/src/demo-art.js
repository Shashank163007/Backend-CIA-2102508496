// Original illustrations for the demonstration catalogue. Render to WebP before upload.
import sharp from "sharp";
const ink = "#252c38",
  white = "#fff9ed",
  tan = "#dca566",
  red = "#c8532a",
  teal = "#187875",
  blue = "#36587c",
  grey = "#95a6b3";
const rect = (x, y, w, h, c, r = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot = (x, y, r, c) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path = (d, c, w = 0) =>
  `<path d="${d}" fill="${w ? "none" : c}" stroke="${w ? c : "none"}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const turn = (a, s) => `<g transform="rotate(${a} 100 100)">${s}</g>`;
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const text = (y, t, size = 7, c = white) =>
  `<text x="103" y="${y}" text-anchor="middle" font-family="Arial" font-size="${size}" font-weight="bold" fill="${c}">${t}</text>`;
const shirt = path(
  "M73 41L95 49L127 41L168 65L151 98L134 90V160H66V90L49 98L32 65Z",
  teal,
);
const wood = "#ad6534";
const book = (c, title, author, motif) =>
  rect(52, 32, 100, 138, ink) +
  rect(54, 35, 96, 132, white) +
  rect(49, 29, 103, 135, c) +
  rect(53, 29, 4, 135, "#0002") +
  rect(61, 36, 86, 121, tan, 0) +
  rect(62, 37, 84, 119, c, 0) +
  title.map((s, i) => text(55 + i * 10, s, 8)).join("") +
  motif +
  text(147, author, 5, tan);
const tube = (c, label) =>
  path("M63 34H137L123 145H77Z", c) +
  rect(63, 31, 74, 6, ink) +
  rect(78, 145, 44, 18, ink) +
  rect(79, 146, 42, 3, grey) +
  dot(101, 76, 16, white) +
  path("M92 83Q89 67 111 65Q110 86 92 83", teal) +
  text(111, label, 7, ink);
const art = {
  EL01:
    path("M40 118V93A60 60 0 0 1 160 93V118", ink, 12) +
    path("M44 70Q99 -7 156 70", grey, 3) +
    [35, 133]
      .map(
        (x) =>
          rect(x, 94, 32, 59, ink, 13) +
          rect(x + 8, 98, 16, 51, blue, 6) +
          rect(x + 12, 105, 4, 35, grey),
      )
      .join("") +
    rect(150, 144, 5, 3, red),
  EL02:
    rect(31, 59, 138, 84, ink, 28) +
    rect(34, 63, 132, 72, blue, 22) +
    repeat(10, (i) =>
      repeat(21, (j) => dot(50 + j * 5, 78 + i * 5, 1.3, ink)),
    ) +
    rect(89, 87, 22, 23, red) +
    text(102, "S", 10) +
    path("M155 61Q183 24 169 92", ink, 4),
  EL03: turn(
    20,
    rect(56, 30, 88, 140, ink, 44) +
      rect(59, 31, 80, 130, grey, 40) +
      path("M100 31V95M60 95H139", ink, 2) +
      rect(94, 57, 12, 27, ink, 6) +
      rect(98, 60, 4, 17, white),
  ),
  EL04: turn(
    -12,
    rect(15, 58, 170, 91, ink, 8) +
      repeat(5, (i) =>
        repeat(12, (j) =>
          rect(
            21 + j * 13.2,
            64 + i * 15,
            12,
            13,
            (i === 0 && j === 0) || j === 11
              ? red
              : j < 1 || i === 4
                ? grey
                : white,
            2,
          ),
        ),
      ) +
      rect(60, 124, 78, 13, white, 2),
  ),
  EL05: turn(
    -15,
    rect(55, 27, 90, 149, ink, 12) +
      rect(55, 27, 90, 140, blue, 12) +
      repeat(4, (i) => dot(82 + 12 * i, 49, 2, white)) +
      path("M110 73L85 105H98L91 125L118 92H104Z", white) +
      rect(91, 169, 18, 4, grey),
  ),
  FA01:
    shirt +
    path("M77 43Q100 85 123 43", "#11554d", 7) +
    path("M72 153H128M45 87L63 95M138 95L156 87", "#89b5ab", 1),
  FA02:
    path("M61 30H139L150 170H110L100 93L90 170H50Z", blue) +
    path(
      "M62 40H139M100 40V68M63 44Q85 62 86 40M138 44Q115 62 114 40M53 163H87M113 163H147",
      tan,
      1.5,
    ) +
    dot(100, 35, 2, tan),
  FA03:
    path(
      "M72 56Q62 17 100 22Q138 17 128 56L154 69L171 147L147 153L135 103V169H65V103L53 153L29 147L46 69Z",
      red,
    ) +
    path("M77 42Q100 19 123 42L100 65Z", "#702e22") +
    path("M81 119H119L130 147H70Z", "#a13b1e") +
    path("M93 61L91 94M106 61L109 91", white, 2),
  FA04: turn(
    -12,
    path(
      "M25 74L44 69Q62 97 80 64L95 60L132 97Q174 103 177 124L24 123Z",
      "#dfcba3",
    ) +
      rect(22, 118, 158, 21, white, 7) +
      rect(23, 134, 154, 5, ink) +
      path("M81 80L103 73M89 88L111 81M98 96L120 89", ink, 3) +
      path("M40 96H67L99 115", red, 6),
  ),
  FA05:
    shirt.replace(teal, ink) +
    repeat(5, (i) => rect(66, 81 + i * 16, 68, 7, white, 0)) +
    path("M70 42L82 34H118L130 42L119 67L100 53L81 67Z", blue) +
    rect(97, 52, 6, 27, blue) +
    dot(100, 62, 1, white) +
    dot(100, 72, 1, white),

  HK01:
    rect(49, 151, 87, 13, ink, 7) +
    path("M92 150L55 84L121 43", ink, 7) +
    dot(55, 84, 8, red) +
    dot(123, 45, 7, ink) +
    dot(141, 86, 14, "#ffc64e") +
    path("M109 59L135 43L173 70L115 104Z", red),
  HK02:
    path("M125 59Q190 48 144 129", ink, 11) +
    path("M59 69L23 55L54 112L49 148Q92 160 143 148L132 60H62Z", grey) +
    rect(61, 48, 73, 15, ink, 7) +
    rect(84, 39, 27, 10, ink) +
    rect(45, 148, 102, 12, ink) +
    rect(77, 67, 16, 75, "#cdd8dc") +
    dot(126, 134, 4, red),
  HK03:
    path("M133 78C188 54 184 134 133 127", teal, 11) +
    rect(42, 57, 99, 98, teal, 16) +
    rect(42, 53, 99, 17, white, 8) +
    rect(47, 56, 89, 11, "#59301c", 6) +
    repeat(55, (i) =>
      dot(51 + ((i * 23) % 80), 77 + ((i * 37) % 67), 1, white),
    ),
  HK04: turn(
    -38,
    rect(106, 92, 87, 16, ink, 8) +
      dot(182, 100, 3, grey) +
      dot(72, 100, 57, grey) +
      dot(72, 100, 54, ink) +
      dot(72, 100, 41, "#3f4955") +
      repeat(80, (i) =>
        dot(72 + (Math.sin(i) * i) / 2, 100 + (Math.cos(i) * i) / 2, 0.6, grey),
      ),
  ),
  HK05: turn(
    14,
    rect(47, 26, 106, 151, wood, 14) +
      rect(47, 24, 106, 146, tan, 14) +
      repeat(8, (i) =>
        path("M" + (56 + i * 12) + " 35q-7 32 0 64t0 60", "#bd8347", 1),
      ) +
      dot(100, 42, 8, wood) +
      dot(100, 42, 6, "#f5efe5"),
  ),
  AC01:
    rect(82, 20, 36, 39, ink, 12) +
    rect(87, 25, 26, 24, white, 10) +
    rect(40, 42, 120, 129, ink, 31) +
    rect(44, 36, 112, 129, blue, 33) +
    rect(54, 101, 92, 54, ink, 11) +
    rect(61, 112, 79, 2, grey) +
    rect(71, 112, 4, 12, tan) +
    rect(88, 59, 24, 20, tan),
  AC02:
    rect(79, 9, 42, 182, wood, 8) +
    rect(84, 10, 32, 180, "#8b482c", 7) +
    dot(100, 100, 50, ink) +
    dot(100, 100, 47, tan) +
    dot(100, 100, 43, white) +
    repeat(12, (i) => turn(i * 30, rect(99, 61, 2, 6, ink))) +
    path("M81 87L100 100L125 81", ink, 3) +
    dot(100, 100, 3, red),
  AC03: turn(
    -12,
    rect(29, 49, 142, 104, wood, 13) +
      rect(30, 57, 140, 93, tan, 10) +
      rect(34, 61, 132, 84, wood, 7) +
      rect(36, 63, 128, 80, tan, 6) +
      rect(123, 86, 51, 29, wood, 7) +
      dot(139, 100, 6, ink),
  ),
  AC04: turn(
    -8,
    path(
      "M22 79Q90 85 162 57M181 79Q110 85 35 57M82 90Q100 81 118 90",
      wood,
      6,
    ) +
      [60, 140]
        .map(
          (x) =>
            dot(x, 106, 38, wood) +
            dot(x, 106, 32, ink) +
            path("M" + (x - 21) + " 100l14 -15", grey, 4),
        )
        .join(""),
  ),
  AC05:
    path("M40 117Q38 45 102 46Q161 47 158 116Z", "#65704b") +
    path("M38 110Q141 99 180 140Q160 165 112 137L38 122Z", "#455332") +
    path("M100 48Q75 55 72 108M100 48Q136 55 131 111", "#adb28d", 2) +
    dot(100, 46, 5, ink) +
    rect(90, 73, 24, 19, tan),

  BK01: book(
    "#802e47",
    ["PRIDE AND", "PREJUDICE"],
    "JANE AUSTEN",
    repeat(7, (i) =>
      dot(
        103 + Math.cos(i * 0.9) * 13,
        104 + Math.sin(i * 0.9) * 13,
        9,
        "#eead99",
      ),
    ) + dot(103, 104, 8, tan),
  ),
  BK02: book(
    "#1b5343",
    ["THE JUNGLE", "BOOK"],
    "RUDYARD KIPLING",
    dot(104, 104, 23, tan) +
      path("M75 119Q86 90 103 130M105 130Q120 87 136 105", "#77a467"),
  ),
  BK03: book(
    blue,
    ["THE ADVENTURES", "OF SHERLOCK", "HOLMES"],
    "ARTHUR CONAN DOYLE",
    path("M109 115L126 132", tan, 6) +
      dot(99, 104, 18, tan) +
      dot(99, 104, 15, ink),
  ),
  BK04: book(
    teal,
    ["THE SECRET", "GARDEN"],
    "F. H. BURNETT",
    dot(103, 92, 14, tan) +
      dot(103, 92, 9, teal) +
      path("M103 106V130H113M103 120H110", tan, 4),
  ),
  BK05: book(
    "#984829",
    ["AROUND THE", "WORLD IN", "EIGHTY DAYS"],
    "JULES VERNE",
    dot(103, 104, 19, white) +
      path("M86 111L100 132H107L120 111M103 87V128", tan, 2) +
      rect(97, 129, 12, 7, ink),
  ),
  PC01:
    rect(64, 56, 72, 114, white, 14) +
    rect(86, 36, 28, 22, tan) +
    rect(96, 25, 8, 13, ink) +
    rect(70, 20, 43, 9, ink) +
    rect(64, 84, 72, 59, "#e5cc9a", 1) +
    text(110, "OAT MILK", 9, ink) +
    text(122, "BODY LOTION", 6, ink),
  PC02: tube("#98dabb", "MINT WASH"),
  PC03: [-1, 1]
    .map((v, i) =>
      turn(
        v * 11,
        rect(94 + v * 17, 34, 12, 136, tan, 6) +
          rect(89 + v * 17, 30, 22, 39, wood, 5) +
          repeat(6, (j) => rect(90 + v * 17, 32 + 6 * j, 20, 5, white, 1)) +
          rect(94 + v * 17, 135, 12, 11, i ? red : teal, 0),
      ),
    )
    .join(""),
  PC04: tube("#eea0ac", "ROSE CREAM").replace(teal, "#96324a"),
  PC05: turn(
    -25,
    rect(20, 65, 160, 21, wood, 6) +
      repeat(14, (i) => rect(20 + i * 11.6, 75, 8, 60, wood, 4)) +
      rect(28, 69, 144, 2, tan),
  ),
};
export const codes = Object.keys(art);
export async function render(code) {
  if (!codes.includes(code)) throw Error("Unknown artwork");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="-20 -20 240 240">
 <rect x="-20" y="-20" width="240" height="240" fill="#f5efe5"/>
 <ellipse cx="100" cy="188" rx="67" ry="5" fill="#e5dbcc"/>${art[code]}</svg>`;
  return sharp(Buffer.from(svg)).webp({ quality: 92 }).toBuffer();
}
