const SVG_NS = 'http://www.w3.org/2000/svg';

const COLORS = {
    boardBg: '#2C2118',
    boardBgLight: '#34271D',
    line: '#9C8253',
    lineSoft: 'rgba(156, 130, 83, 0.55)',
    brass: '#C9A45C',
    disc: '#EFE4CC',
    discRim: '#C8B58F',
    redInk: '#B82924',
    blackInk: '#1E1B18',
    cinnabar: '#C83E37',
    jade: '#2E8B6E',
    jadeLight: '#6FD1B0',
};

function drawPieceSvg(x, y, r, glyph, side, ringColor = null) {
    const ink = side === 'red' ? COLORS.redInk : COLORS.blackInk;
    let out = `<g transform="translate(${x}, ${y})">`;
    if (ringColor) {
        out += `<circle r="${r + 3.5}" fill="none" stroke="${ringColor}" stroke-width="2.2" />`;
    }
    out += `<circle cy="2" r="${r}" fill="rgba(0,0,0,0.45)" />`;
    out += `<circle r="${r}" fill="${COLORS.disc}" stroke="${COLORS.discRim}" stroke-width="1.4" />`;
    out += `<circle r="${r - 3}" fill="none" stroke="${ink}" stroke-opacity="0.5" stroke-width="1.2" />`;
    out += `<text y="1" text-anchor="middle" dominant-baseline="central" font-family="'Noto Serif TC', Georgia, serif" font-weight="900" font-size="${r * 1.15}" fill="${ink}">${glyph}</text>`;
    out += `</g>`;
    return out;
}

function drawStarCross(x, y, col, maxCol) {
    const d = 4;
    const len = 7;
    let s = '';
    const left = col > 0;
    const right = col < maxCol;
    if (left) {
        s += `<path d="M ${x - d - len} ${y - d} H ${x - d} V ${y - d - len}" fill="none" stroke="${COLORS.line}" stroke-width="1.2" />`;
        s += `<path d="M ${x - d - len} ${y + d} H ${x - d} V ${y + d + len}" fill="none" stroke="${COLORS.line}" stroke-width="1.2" />`;
    }
    if (right) {
        s += `<path d="M ${x + d + len} ${y - d} H ${x + d} V ${y - d - len}" fill="none" stroke="${COLORS.line}" stroke-width="1.2" />`;
        s += `<path d="M ${x + d + len} ${y + d} H ${x + d} V ${y + d + len}" fill="none" stroke="${COLORS.line}" stroke-width="1.2" />`;
    }
    return s;
}

/**
 * Renders a 100% legal, classic Central Cannon Opening (中炮局) on the Dashboard hero board.
 */
export function renderHeroBoard(container) {
    const padX = 28;
    const padY = 28;
    const cell = 44;
    const w = padX * 2 + cell * 8;
    const h = padY * 2 + cell * 9;

    const px = (c) => padX + c * cell;
    const py = (r) => padY + r * cell;

    let svg = `<svg viewBox="0 0 ${w} ${h}" xmlns="${SVG_NS}" role="img" aria-label="Xiangqi rosewood board showing the Central Cannon opening">`;
    svg += `<defs>
        <marker id="hero-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${COLORS.brass}" />
        </marker>
    </defs>`;

    // Board background & double frame
    svg += `<rect x="0" y="0" width="${w}" height="${h}" rx="4" fill="${COLORS.boardBg}" />`;
    svg += `<rect x="${padX - 6}" y="${padY - 6}" width="${cell * 8 + 12}" height="${cell * 9 + 12}" fill="none" stroke="${COLORS.line}" stroke-width="2" />`;

    // Horizontal lines
    for (let r = 0; r <= 9; r++) {
        svg += `<line x1="${px(0)}" y1="${py(r)}" x2="${px(8)}" y2="${py(r)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
    }
    // Vertical lines split at river
    for (let c = 0; c <= 8; c++) {
        if (c === 0 || c === 8) {
            svg += `<line x1="${px(c)}" y1="${py(0)}" x2="${px(c)}" y2="${py(9)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
        } else {
            svg += `<line x1="${px(c)}" y1="${py(0)}" x2="${px(c)}" y2="${py(4)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
            svg += `<line x1="${px(c)}" y1="${py(5)}" x2="${px(c)}" y2="${py(9)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
        }
    }

    // Palace diagonals
    svg += `<line x1="${px(3)}" y1="${py(0)}" x2="${px(5)}" y2="${py(2)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
    svg += `<line x1="${px(5)}" y1="${py(0)}" x2="${px(3)}" y2="${py(2)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
    svg += `<line x1="${px(3)}" y1="${py(7)}" x2="${px(5)}" y2="${py(9)}" stroke="${COLORS.line}" stroke-width="1.2" />`;
    svg += `<line x1="${px(5)}" y1="${py(7)}" x2="${px(3)}" y2="${py(9)}" stroke="${COLORS.line}" stroke-width="1.2" />`;

    // Star-cross markers (Cannons & Soldiers)
    const stars = [
        [2, 1], [2, 7], [7, 1], [7, 7],
        [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
        [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
    ];
    stars.forEach(([r, c]) => {
        svg += drawStarCross(px(c), py(r), c, 8);
    });

    // River inscription
    svg += `<text x="${px(2)}" y="${py(4.5) + 1}" text-anchor="middle" dominant-baseline="central" font-family="'Noto Serif TC', serif" font-weight="700" font-size="22" letter-spacing="8" fill="rgba(201,164,92,0.52)">楚河</text>`;
    svg += `<text x="${px(6)}" y="${py(4.5) + 1}" text-anchor="middle" dominant-baseline="central" font-family="'Noto Serif TC', serif" font-weight="700" font-size="22" letter-spacing="8" fill="rgba(201,164,92,0.52)">漢界</text>`;

    // Subtle opening move highlight: Red Cannon h2 -> e2 (r=7, c=7 -> r=7, c=4)
    svg += `<rect x="${px(7) - 11}" y="${py(7) - 11}" width="22" height="22" rx="3" fill="none" stroke="${COLORS.brass}" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.8" />`;
    svg += `<line x1="${px(7) - 12}" y1="${py(7)}" x2="${px(4) + 22}" y2="${py(7)}" stroke="${COLORS.brass}" stroke-width="2.2" stroke-dasharray="5 4" marker-end="url(#hero-arrow)" opacity="0.85" />`;

    // Accurate Central Cannon opening pieces (1. 炮二平五)
    const pieces = [
        // Black
        [0, 0, '車', 'black'], [0, 1, '馬', 'black'], [0, 2, '象', 'black'], [0, 3, '士', 'black'],
        [0, 4, '將', 'black'], [0, 5, '士', 'black'], [0, 6, '象', 'black'], [0, 7, '馬', 'black'], [0, 8, '車', 'black'],
        [2, 1, '砲', 'black'], [2, 7, '砲', 'black'],
        [3, 0, '卒', 'black'], [3, 2, '卒', 'black'], [3, 4, '卒', 'black'], [3, 6, '卒', 'black'], [3, 8, '卒', 'black'],
        // Red (Cannon moved from [7,7] to [7,4])
        [6, 0, '兵', 'red'], [6, 2, '兵', 'red'], [6, 4, '兵', 'red'], [6, 6, '兵', 'red'], [6, 8, '兵', 'red'],
        [7, 1, '炮', 'red'], [7, 4, '炮', 'red', COLORS.brass],
        [9, 0, '俥', 'red'], [9, 1, '傌', 'red'], [9, 2, '相', 'red'], [9, 3, '仕', 'red'],
        [9, 4, '帥', 'red'], [9, 5, '仕', 'red'], [9, 6, '相', 'red'], [9, 7, '傌', 'red'], [9, 8, '俥', 'red'],
    ];

    pieces.forEach(([r, c, glyph, side, ring]) => {
        svg += drawPieceSvg(px(c), py(r), 17.5, glyph, side, ring);
    });

    svg += `</svg>`;
    container.innerHTML = svg;
}

/* --- Mini-board SVG renderer for Learn View --- */

let _miniSvgIdSeq = 0;

function buildMiniGridSvg({ cols, rows, riverAfter = null, palace = null, arrows = [], blocked = [], dots = [], pieces = [], labels = [] }) {
    const pad = 26;
    const cell = 44;
    const w = pad * 2 + (cols - 1) * cell;
    const h = pad * 2 + (rows - 1) * cell;
    const px = (c) => pad + c * cell;
    const py = (r) => pad + r * cell;
    const uid = ++_miniSvgIdSeq;
    const okMarkerId = `m-arrow-ok-${uid}`;
    const noMarkerId = `m-arrow-no-${uid}`;

    let svg = `<svg viewBox="0 0 ${w} ${h}" xmlns="${SVG_NS}">`;
    svg += `<defs>
        <marker id="${okMarkerId}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${COLORS.jadeLight}" />
        </marker>
        <marker id="${noMarkerId}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="${COLORS.cinnabar}" />
        </marker>
    </defs>`;

    svg += `<rect x="0" y="0" width="${w}" height="${h}" rx="4" fill="${COLORS.boardBg}" />`;

    // Horizontal lines
    for (let r = 0; r < rows; r++) {
        svg += `<line x1="${px(0)}" y1="${py(r)}" x2="${px(cols - 1)}" y2="${py(r)}" stroke="${COLORS.lineSoft}" stroke-width="1.3" />`;
    }
    // Vertical lines
    for (let c = 0; c < cols; c++) {
        if (riverAfter !== null && c > 0 && c < cols - 1) {
            svg += `<line x1="${px(c)}" y1="${py(0)}" x2="${px(c)}" y2="${py(riverAfter)}" stroke="${COLORS.lineSoft}" stroke-width="1.3" />`;
            svg += `<line x1="${px(c)}" y1="${py(riverAfter + 1)}" x2="${px(c)}" y2="${py(rows - 1)}" stroke="${COLORS.lineSoft}" stroke-width="1.3" />`;
        } else {
            svg += `<line x1="${px(c)}" y1="${py(0)}" x2="${px(c)}" y2="${py(rows - 1)}" stroke="${COLORS.lineSoft}" stroke-width="1.3" />`;
        }
    }

    // River highlight & label
    if (riverAfter !== null) {
        svg += `<rect x="${px(0)}" y="${py(riverAfter)}" width="${(cols - 1) * cell}" height="${cell}" fill="rgba(201,164,92,0.06)" />`;
        svg += `<text x="${w / 2}" y="${py(riverAfter + 0.5) + 1}" text-anchor="middle" dominant-baseline="central" font-family="'Noto Serif TC', serif" font-weight="700" font-size="16" letter-spacing="10" fill="rgba(201,164,92,0.55)">楚河 漢界</text>`;
    }

    // Palace highlight & diagonals
    if (palace) {
        const { r1, c1, r2, c2 } = palace;
        svg += `<rect x="${px(c1)}" y="${py(r1)}" width="${(c2 - c1) * cell}" height="${(r2 - r1) * cell}" fill="rgba(201,164,92,0.08)" stroke="${COLORS.brass}" stroke-width="1.4" stroke-opacity="0.7" />`;
        svg += `<line x1="${px(c1)}" y1="${py(r1)}" x2="${px(c2)}" y2="${py(r2)}" stroke="${COLORS.brass}" stroke-width="1.3" stroke-opacity="0.7" />`;
        svg += `<line x1="${px(c2)}" y1="${py(r1)}" x2="${px(c1)}" y2="${py(r2)}" stroke="${COLORS.brass}" stroke-width="1.3" stroke-opacity="0.7" />`;
    }

    // Legal arrows
    arrows.forEach(([r1, c1, r2, c2]) => {
        svg += `<line x1="${px(c1)}" y1="${py(r1)}" x2="${px(c2)}" y2="${py(r2)}" stroke="${COLORS.jadeLight}" stroke-width="2.2" marker-end="url(#${okMarkerId})" opacity="0.9" />`;
    });

    // Blocked paths + X
    blocked.forEach(([r1, c1, r2, c2, xr, xc]) => {
        svg += `<line x1="${px(c1)}" y1="${py(r1)}" x2="${px(c2)}" y2="${py(r2)}" stroke="${COLORS.cinnabar}" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#${noMarkerId})" opacity="0.9" />`;
        const mx = px(xc !== undefined ? xc : (c1 + c2) / 2);
        const my = py(xr !== undefined ? xr : (r1 + r2) / 2);
        svg += `<path d="M ${mx - 6} ${my - 6} L ${mx + 6} ${my + 6} M ${mx + 6} ${my - 6} L ${mx - 6} ${my + 6}" stroke="${COLORS.cinnabar}" stroke-width="2.6" stroke-linecap="round" />`;
    });

    // Target dots
    dots.forEach(([r, c, kind = 'move']) => {
        if (kind === 'capture') {
            svg += `<circle cx="${px(c)}" cy="${py(r)}" r="19" fill="none" stroke="${COLORS.cinnabar}" stroke-width="2.6" />`;
        } else {
            svg += `<circle cx="${px(c)}" cy="${py(r)}" r="6" fill="${COLORS.jadeLight}" stroke="${COLORS.boardBg}" stroke-width="2" />`;
        }
    });

    // Pieces
    pieces.forEach(([r, c, glyph, side, ring = null]) => {
        svg += drawPieceSvg(px(c), py(r), 16, glyph, side, ring);
    });

    // Optional text callouts
    labels.forEach(([r, c, text, color = COLORS.brass]) => {
        svg += `<text x="${px(c)}" y="${py(r)}" text-anchor="middle" dominant-baseline="central" font-family="'Manrope', sans-serif" font-weight="700" font-size="10.5" fill="${color}">${text}</text>`;
    });

    svg += `</svg>`;
    return svg;
}

const PIECE_GUIDES = [
    {
        id: 'general',
        name: 'General',
        nameZh: '帅 / 将',
        redChar: '帥',
        blackChar: '將',
        summary: 'Moves one intersection orthogonally (up, down, left, or right) and may never leave the 3×3 Palace.',
        summaryZh: '每次只能沿直线（上、下、左、右）移动一格，且始终不能离开己方 3×3 九宫格。',
        note: 'Special rule: The two Generals may never face each other directly on the same unobstructed file (Flying General).',
        noteZh: '特殊规则：红帅与黑将不能在同一条直线上直接照面且中间无棋子阻隔（将帅不见面）。',
        diagram: {
            cols: 5, rows: 5,
            palace: { r1: 1, c1: 1, r2: 3, c2: 3 },
            pieces: [[2, 2, '帥', 'red']],
            dots: [[1, 2], [3, 2], [2, 1], [2, 3]],
        },
    },
    {
        id: 'advisor',
        name: 'Advisor',
        nameZh: '仕 / 士',
        redChar: '仕',
        blackChar: '士',
        summary: 'Guards the General inside the 3×3 Palace, moving one intersection diagonally along the Palace lines.',
        summaryZh: '专职在九宫格内护卫主帅，每次只能沿九宫斜线移动一格。',
        note: 'Advisors are strictly defensive and can occupy only the 5 diagonal intersections of their Palace.',
        noteZh: '仕 / 士是纯防守棋子，活动范围仅限于九宫格内的五个交叉点。',
        diagram: {
            cols: 5, rows: 5,
            palace: { r1: 1, c1: 1, r2: 3, c2: 3 },
            pieces: [[2, 2, '仕', 'red']],
            dots: [[1, 1], [1, 3], [3, 1], [3, 3]],
        },
    },
    {
        id: 'elephant',
        name: 'Elephant',
        nameZh: '相 / 象',
        redChar: '相',
        blackChar: '象',
        summary: 'Moves exactly two intersections diagonally in one step and cannot cross the River into enemy territory.',
        summaryZh: '沿对角线走“田”字，每次斜行两格，且不能越过楚河汉界进入对方阵地。',
        note: 'Blocked if any piece occupies the center diagonal intersection between start and destination ("Elephant\'s Eye").',
        noteZh: '若“田”字正中心的交叉点被任意棋子占据（塞象眼），则不能飞越该方向。',
        diagram: {
            cols: 5, rows: 5,
            pieces: [[2, 2, '相', 'red'], [1, 3, '卒', 'black']],
            dots: [[0, 0], [4, 0], [4, 4]],
            blocked: [[2, 2, 0, 4, 1, 3]],
        },
    },
    {
        id: 'horse',
        name: 'Horse',
        nameZh: '傌 / 马',
        redChar: '傌',
        blackChar: '馬',
        summary: 'Steps one intersection orthogonally, then one intersection diagonally outward—forming an L-shape.',
        summaryZh: '走“日”字：先直走一格，再斜走一格，攻守灵活。',
        note: 'Unlike a Western Knight, the Horse does not jump: a piece directly adjacent on its first straight step blocks both moves in that direction ("Horse\'s Leg").',
        noteZh: '与国际象棋的马不同，中国象棋的马不能跳子：若第一步直行紧邻点有棋子（别马腿），该方向两个落点均被封锁。',
        diagram: {
            cols: 5, rows: 5,
            pieces: [[2, 2, '傌', 'red'], [1, 2, '卒', 'black']],
            dots: [[1, 0], [3, 0], [1, 4], [3, 4], [4, 1], [4, 3]],
            blocked: [[2, 2, 0, 1, 1, 1.5], [2, 2, 0, 3, 1, 2.5]],
        },
    },
    {
        id: 'chariot',
        name: 'Chariot',
        nameZh: '俥 / 车',
        redChar: '俥',
        blackChar: '車',
        summary: 'The strongest piece on the board. Slides any number of unobstructed intersections vertically or horizontally.',
        summaryZh: '全盘威力最大的主力棋子，可沿直线或横线任意驰骋，只要路径上没有其他棋子阻挡。',
        note: 'Captures by landing on the first enemy piece in its path, identical to a Rook in Western chess.',
        noteZh: '行棋与吃子方式相同，可直接吃掉直线路径上遇到的第一枚敌方棋子。',
        diagram: {
            cols: 5, rows: 5,
            pieces: [[2, 2, '俥', 'red'], [2, 4, '卒', 'black']],
            dots: [[0, 2], [1, 2], [3, 2], [4, 2], [2, 0], [2, 1], [2, 3], [2, 4, 'capture']],
        },
    },
    {
        id: 'cannon',
        name: 'Cannon',
        nameZh: '炮 / 砲',
        redChar: '炮',
        blackChar: '砲',
        summary: 'Slides orthogonally like a Chariot when moving to an empty point, but must hop over exactly one piece (the "screen") to capture.',
        summaryZh: '不吃子时与车相同，沿直线任意移动；吃子时必须隔着恰好一枚棋子（称为“炮架”）打吃。',
        note: 'The screen piece can belong to either player. Cannons cannot capture adjacent pieces with no screen in between.',
        noteZh: '炮架可以是己方或敌方任意棋子；炮不能直接吃掉相邻或无炮架阻隔的棋子。',
        diagram: {
            cols: 5, rows: 5,
            pieces: [[2, 0, '炮', 'red'], [2, 2, '兵', 'red'], [2, 4, '馬', 'black']],
            dots: [[0, 0], [1, 0], [3, 0], [4, 0], [2, 1], [2, 4, 'capture']],
            arrows: [[2, 0, 2, 3.6]],
        },
    },
    {
        id: 'soldier',
        name: 'Soldier',
        nameZh: '兵 / 卒',
        redChar: '兵',
        blackChar: '卒',
        summary: 'Advances one intersection straight forward on its home side. Once it crosses the River, it may also move one step left or right.',
        summaryZh: '过河前每次只能向前直走一格；越过楚河汉界后，除前进外还可向左或向右横走一格。',
        note: 'Soldiers never move backward and do not promote to another piece on the back rank.',
        noteZh: '兵 / 卒永远不能后退，到达敌方底线后也不会升变。',
        diagram: {
            cols: 5, rows: 5,
            riverAfter: 2,
            pieces: [[4, 1, '兵', 'red'], [2, 3, '兵', 'red']],
            dots: [[3, 1], [1, 3], [2, 2], [2, 4]],
        },
    },
];

let _activePieceId = 'general';

export function initLearnDiagrams(lang = 'en') {
    const listEl = document.getElementById('piece-selector-list');
    const boardEl = document.getElementById('piece-mini-board');
    const copyEl = document.getElementById('piece-detail-copy');
    const isZh = lang === 'zh';

    if (listEl && boardEl && copyEl) {
        const renderPiece = (guide) => {
            _activePieceId = guide.id;
            listEl.querySelectorAll('.piece-tab-btn').forEach((btn) => {
                const isActive = btn.dataset.piece === guide.id;
                btn.classList.toggle('active', isActive);
                btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            });

            boardEl.innerHTML = buildMiniGridSvg(guide.diagram);
            copyEl.innerHTML = `
                <h3>${isZh ? guide.nameZh : guide.name}</h3>
                <div class="piece-discs-row">
                    <span class="piece-preview red" aria-label="${guide.redChar}">${guide.redChar}</span>
                    <span class="piece-preview black" aria-label="${guide.blackChar}">${guide.blackChar}</span>
                </div>
                <p>${isZh ? guide.summaryZh : guide.summary}</p>
                <p class="piece-rule-note">${isZh ? guide.noteZh : guide.note}</p>
            `;
        };

        listEl.innerHTML = PIECE_GUIDES.map((g) => `
            <button type="button" class="piece-tab-btn ${g.id === _activePieceId ? 'active' : ''}" role="tab" aria-selected="${g.id === _activePieceId}" data-piece="${g.id}">
                <span>${isZh ? g.nameZh : g.name}</span>
                <span class="piece-tab-glyphs">${g.redChar} / ${g.blackChar}</span>
            </button>
        `).join('');

        listEl.querySelectorAll('.piece-tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const guide = PIECE_GUIDES.find((g) => g.id === btn.dataset.piece);
                if (guide) renderPiece(guide);
            });
        });

        const current = PIECE_GUIDES.find((g) => g.id === _activePieceId) || PIECE_GUIDES[0];
        renderPiece(current);
    }

    // 5 Accurate Geography Diagrams
    const geoMap = {
        'diag-river': {
            cols: 5, rows: 4,
            riverAfter: 1,
            pieces: [[1, 1, '兵', 'red'], [3, 3, '相', 'red']],
            dots: [[0, 1], [1, 0], [1, 2]],
            blocked: [[3, 3, 1, 1, 1.5, 2.5]],
        },
        'diag-palace': {
            cols: 5, rows: 4,
            palace: { r1: 1, c1: 1, r2: 3, c2: 3 },
            pieces: [[2, 2, '帥', 'red'], [3, 1, '仕', 'red']],
            dots: [[1, 2], [3, 2], [2, 1], [2, 3]],
        },
        'diag-horse-leg': {
            cols: 5, rows: 4,
            pieces: [[2, 2, '傌', 'red'], [1, 2, '卒', 'black']],
            dots: [[1, 0], [3, 0], [1, 4], [3, 4]],
            blocked: [[2, 2, 0, 1, 0.8, 1.5], [2, 2, 0, 3, 0.8, 2.5]],
        },
        'diag-elephant-eye': {
            cols: 5, rows: 4,
            pieces: [[2, 2, '相', 'red'], [1, 3, '卒', 'black']],
            dots: [[0, 0]],
            arrows: [[2, 2, 0.25, 0.25]],
            blocked: [[2, 2, 0, 4, 0.8, 3.2]],
        },
        'diag-flying-general': {
            cols: 5, rows: 5,
            riverAfter: 2,
            pieces: [[0, 2, '將', 'black'], [4, 2, '帥', 'red']],
            blocked: [[4, 2, 0.4, 2, 2.5, 2]],
        },
    };

    Object.entries(geoMap).forEach(([id, cfg]) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = buildMiniGridSvg(cfg);
    });
}
