const LANG_KEY = 'xiangqi_lang';

export const TRANSLATIONS = {
    en: {
        pageTitle: 'Xiangqi Pro | Chinese Chess',
        registerPageTitle: 'Create Account | Xiangqi Pro',
        brand: 'Xiangqi Pro',
        navPlay: 'Play',
        navLearn: 'Learn',
        signIn: 'Sign In',
        signOut: 'Sign Out',
        quitMatch: 'Quit Match',
        quitLockedTip: 'Finish or quit the active match first',

        // Hero / Dashboard
        heroTitlePrefix: 'Play Traditional ',
        heroTitleAccent: 'Xiangqi',
        heroSubtitle: 'Challenge the built-in engine across three strength levels, open a private online room with a shareable code, or play across one screen with real rules and clocks.',
        ctaPlayNow: 'Play Now',
        ctaLearnRules: 'Learn the Rules',
        modeAiTitle: 'AI Engine',
        modeAiDesc: 'Play as Red or Black against Easy, Medium, or deep-search Hard AI.',
        modeRoomsTitle: 'Private Rooms',
        modeRoomsDesc: 'Real-time Socket.IO matches with instant 8-character invite codes and Elo tracking.',
        modeRulesTitle: 'Interactive Rules',
        modeRulesDesc: 'Inspect every piece, Horse\'s Leg, Elephant\'s Eye, and Palace rule.',
        showcaseCaption: 'Central Cannon Opening (中炮局) · Traditional 9×10 Rosewood Board',

        // Auth Modal
        authTitle: 'Sign In',
        labelUsername: 'Username',
        placeholderUsername: 'Enter your username',
        labelPassword: 'Password',
        placeholderPassword: 'Enter your password',
        keepSignedIn: 'Keep me signed in',
        authOr: 'or',
        continueGuest: 'Continue as Guest',
        newToApp: 'New to Xiangqi Pro?',
        createAccountLink: 'Create an account',
        signingIn: 'Signing in...',
        errMissingCreds: 'Enter both your username and password.',
        errBadCreds: 'Incorrect username or password.',
        errNetwork: 'Could not reach the server. Try again.',

        // Setup Modal
        setupTitle: 'New Match',
        tabAi: 'vs AI',
        tabOnline: 'Online Room',
        tabLocal: 'Pass & Play',
        playAs: 'Play as',
        sideRed: 'Red',
        sideRedSub: 'Moves first',
        sideBlack: 'Black',
        sideBlackSub: 'Moves second',
        engineStrength: 'Engine strength',
        levelEasy: 'Easy',
        levelEasySub: 'Casual',
        levelMedium: 'Medium',
        levelMediumSub: 'Tactical',
        levelHard: 'Hard',
        levelHardSub: 'Deep search',
        clockPerPlayer: 'Clock per player',
        timeNone: 'None',
        time10: '10 min',
        time15: '15 min',
        time30: '30 min',
        startAiMatch: 'Start AI Match',
        startLocalMatch: 'Start Local Match',
        localNote: 'Red and Black take turns on the same device. Use Flip Board at any time to orient the pieces.',

        // Online Lobby
        lobbyAuthTitle: 'Sign in for online matches',
        lobbyAuthDesc: 'Online rooms use your account to assign Red and Black seats, track Elo rating, and save match history.',
        signInContinue: 'Sign In to Continue',
        quickMatchTitle: 'Quick Match',
        quickMatchDesc: 'Pairs you automatically with another queued player of similar Elo rating.',
        findOpponent: 'Find Opponent',
        searchingOpponent: 'Searching for opponent...',
        cancel: 'Cancel',
        hostRoomTitle: 'Host a private room',
        hostRoomDesc: 'Generates an 8-character room code you can copy and share directly from the board sidebar.',
        createRoom: 'Create Private Room',
        creatingRoom: 'Creating room...',
        joinRoomTitle: 'Join with a room code',
        joinRoomPlaceholder: 'e.g. a1b2c3d4',
        joinMatch: 'Join Match',
        errEnterRoomCode: 'Enter an 8-character room code to join.',
        errRoomNotFound: 'Room not found.',
        errJoinNetwork: 'Network error while joining room.',

        // Profile Modal
        profileTitle: 'Player Profile',
        statRating: 'Elo Rating',
        statWins: 'Wins',
        statDraws: 'Draws',
        statLosses: 'Losses',
        recentMatches: 'Recent Online Matches',
        noMatchesYet: 'No online matches recorded yet.',
        couldNotLoadHistory: 'Could not load match history.',
        rejoin: 'Rejoin',
        resultWin: 'Win',
        resultLoss: 'Loss',
        resultDraw: 'Draw',
        resultInProgress: 'In Progress',

        // Game Sidebar
        privateRoomCode: 'Private Room Code',
        copyCode: 'Copy Code',
        copied: 'Copied',
        turnBadge: 'Turn',
        you: 'You',
        enginePrefix: 'Engine',
        redPlayer: 'Red Player',
        blackPlayer: 'Black Player',
        waitingOpponent: 'Waiting for opponent...',

        // Sidebar Actions & Confirm Bars
        btnNewMatch: 'New Match',
        btnHint: 'Hint',
        btnThinking: 'Thinking...',
        btnUndo: 'Undo',
        btnFlip: 'Flip Board',
        coordsOn: 'Coords: ON',
        coordsOff: 'Coords: OFF',
        soundOn: 'Sound: ON',
        soundOff: 'Sound: OFF',
        evalOn: 'Eval: ON',
        evalOff: 'Eval: OFF',
        btnDraw: 'Draw',
        btnResign: 'Resign',
        confirmResignText: 'Resign this match?',
        confirmResignBtn: 'Yes, Resign',
        confirmQuitText: 'Quit this match? Current progress will be lost.',
        confirmQuitOnlineText: 'Quit this online match? Leaving forfeits the game.',
        confirmQuitBtn: 'Quit Match',
        confirmDrawLocalText: 'End this match as a draw?',
        confirmDrawLocalBtn: 'Declare Draw',
        confirmDrawOnlineText: 'Offer a draw to your opponent?',
        confirmDrawOnlineBtn: 'Send Offer',
        incomingDrawText: 'Opponent offered a draw',
        accept: 'Accept',
        decline: 'Decline',
        drawOfferSent: 'Draw offer sent to opponent.',

        // Status Banners
        aiThinking: (lvl) => `Engine (${lvl}) is thinking`,
        suggestedMove: (m) => `Suggested move: ${m}`,
        checkBanner: (side) => `Check (將軍) — ${side} General is under attack`,
        redSideName: 'Red',
        blackSideName: 'Black',
        viewingStart: 'Starting position',
        viewingMove: (x, y) => `Viewing move ${x} of ${y}`,
        returnLive: 'Return to Live',
        matchDrawn: 'Match Drawn',
        sideWins: (side) => `${side} Wins`,
        rematch: 'Rematch',
        newSetup: 'New Setup',
        reasons: {
            checkmate: 'Checkmate',
            stalemate: 'Stalemate (opponent has no legal moves)',
            perpetual_check: 'Opponent forfeited by perpetual check',
            repetition: 'Draw by threefold repetition',
            sixty_move: 'Draw by 60-move no-capture rule',
            agreement: 'Draw by agreement',
            timeout: 'Victory on time',
            resign: 'Victory by resignation',
        },

        // Move History
        moveHistoryTitle: 'Move History',
        movesCount: (n) => `${n} ${n === 1 ? 'move' : 'moves'}`,
        colRed: 'Red',
        colBlack: 'Black',
        historyEmpty: 'Moves will appear here once play begins.',

        // Learn View
        learnTitle: 'How to Play Xiangqi',
        learnIntroHtml: 'The objective is to <strong>Checkmate</strong> the opposing General (帥 / 將). You win when the enemy General is under attack with no legal escape—and unlike Western chess, delivering a <strong>Stalemate</strong> (leaving your opponent with zero legal moves) also wins the game. Red always moves first.',
        pieceMovementsTitle: 'Piece Movements',
        pieceMovementsLead: 'Select any piece to inspect its legal moves, capturing rules, and board restrictions on an exact intersection diagram.',
        geoTitle: 'Board Geography & Tactical Rules',
        geoLead: 'Pieces move along the intersections (not the squares). Five structural rules define Xiangqi strategy.',
        geoRiverTitle: 'The River',
        geoRiverDescHtml: 'Divides the board between Red and Black. <strong>Elephants (相 / 象)</strong> can never cross the river, while <strong>Soldiers (兵 / 卒)</strong> gain sideways movement as soon as they step across it.',
        geoPalaceTitle: 'The Palace',
        geoPalaceDescHtml: 'A 3×3 fortress marked with diagonal lines at each end. The <strong>General (帥 / 將)</strong> moves orthogonally inside it, while <strong>Advisors (仕 / 士)</strong> guard along its diagonals. Neither piece may ever leave.',
        geoHorseTitle: 'Horse\'s Leg',
        geoHorseDescHtml: 'A Horse steps one point orthogonally, then one point diagonally outward. If <strong>any piece occupies that first orthogonal step</strong>, the Horse\'s leg is blocked and both destinations in that direction are illegal.',
        geoElephantTitle: 'Elephant\'s Eye',
        geoElephantDescHtml: 'An Elephant moves exactly two points diagonally. If <strong>any piece sits on the center diagonal intersection</strong> (the "eye"), the Elephant cannot jump across that path.',
        geoFlyingTitle: 'Flying General',
        geoFlyingDescHtml: 'The two Generals may never face each other directly on the same file with no pieces between them. Any move that leaves an open line between <strong>帥</strong> and <strong>將</strong> is illegal—making the General a long-range endgame defender.',
        wikiLead: 'Want deeper opening theory, notation conventions, and historical context?',
        wikiBtn: 'Read Xiangqi on Wikipedia',
        wikiUrl: 'https://en.wikipedia.org/wiki/Xiangqi',

        // Register Page
        backHome: 'Back to Xiangqi Pro',
        registerTitle: 'Create Account',
        chooseUsernamePlaceholder: 'Choose a username',
        labelEmail: 'Email address',
        placeholderEmail: 'you@example.com',
        placeholderNewPass: 'Create a strong password',
        labelConfirmPass: 'Confirm password',
        placeholderConfirmPass: 'Re-enter password',
        ruleLength: '8+ characters',
        ruleUpper: 'Uppercase letter',
        ruleLower: 'Lowercase letter',
        ruleNumber: 'Number',
        ruleSymbol: 'Special symbol',
        ruleMatch: 'Passwords match',
        createAccountBtn: 'Create Account',
        creatingAccountBtn: 'Creating account...',
        alreadyAccount: 'Already have an account?',
    },

    zh: {
        pageTitle: '象棋 Pro | 中国象棋',
        registerPageTitle: '注册账号 | 象棋 Pro',
        brand: '象棋 Pro',
        navPlay: '对弈',
        navLearn: '规则教程',
        signIn: '登录',
        signOut: '退出登录',
        quitMatch: '退出对局',
        quitLockedTip: '请先结束或退出当前对局',

        // Hero / Dashboard
        heroTitlePrefix: '畅玩传统',
        heroTitleAccent: '中国象棋',
        heroSubtitle: '挑战三级内置 AI 引擎，创建私人联机房间邀请好友对弈，或在同屏双人模式下体验完整的象棋规则与计时器。',
        ctaPlayNow: '开始对弈',
        ctaLearnRules: '学习规则',
        modeAiTitle: '人机引擎',
        modeAiDesc: '可选执红或执黑，对战入门、进阶或深度搜索困难 AI。',
        modeRoomsTitle: '联机对战',
        modeRoomsDesc: '支持随机匹配与 8 位房间号私密约战，自动记录 Elo 等级分。',
        modeRulesTitle: '交互规则图解',
        modeRulesDesc: '逐一查看各兵种走法、别马腿、塞象眼与将帅不见面规则。',
        showcaseCaption: '中炮局（炮二平五）· 传统九路十行红木棋盘',

        // Auth Modal
        authTitle: '账号登录',
        labelUsername: '用户名',
        placeholderUsername: '请输入用户名',
        labelPassword: '密码',
        placeholderPassword: '请输入密码',
        keepSignedIn: '保持登录状态',
        authOr: '或',
        continueGuest: '以游客身份继续',
        newToApp: '还没有账号？',
        createAccountLink: '立即注册',
        signingIn: '登录中...',
        errMissingCreds: '请输入用户名和密码。',
        errBadCreds: '用户名或密码错误。',
        errNetwork: '无法连接服务器，请稍后再试。',

        // Setup Modal
        setupTitle: '新建对局',
        tabAi: '人机对弈',
        tabOnline: '联机房间',
        tabLocal: '双人同屏',
        playAs: '选择执子',
        sideRed: '执红',
        sideRedSub: '红方先行',
        sideBlack: '执黑',
        sideBlackSub: '黑方后行',
        engineStrength: 'AI 难度',
        levelEasy: '入门',
        levelEasySub: '休闲练习',
        levelMedium: '进阶',
        levelMediumSub: '战术博弈',
        levelHard: '困难',
        levelHardSub: '深度搜索',
        clockPerPlayer: '每方用时',
        timeNone: '不限时',
        time10: '10 分钟',
        time15: '15 分钟',
        time30: '30 分钟',
        startAiMatch: '开始人机对弈',
        startLocalMatch: '开始双人对弈',
        localNote: '红黑双方在同一设备上轮流行棋，可随时点击“翻转棋盘”切换视角。',

        // Online Lobby
        lobbyAuthTitle: '登录后即可在线对战',
        lobbyAuthDesc: '联机房间需要绑定账号以分配红黑座位、计算 Elo 等级分并保存对局记录。',
        signInContinue: '登录并继续',
        quickMatchTitle: '快速匹配',
        quickMatchDesc: '自动为您匹配队列中等级分相近的在线棋手。',
        findOpponent: '寻找对手',
        searchingOpponent: '正在匹配对手...',
        cancel: '取消',
        hostRoomTitle: '创建私人房间',
        hostRoomDesc: '生成 8 位房间号，可在棋盘侧边栏一键复制分享给好友。',
        createRoom: '创建私人房间',
        creatingRoom: '创建中...',
        joinRoomTitle: '输入房间号加入',
        joinRoomPlaceholder: '例如 a1b2c3d4',
        joinMatch: '加入对局',
        errEnterRoomCode: '请输入 8 位房间号。',
        errRoomNotFound: '未找到该房间，请检查房间号。',
        errJoinNetwork: '加入房间时出现网络错误。',

        // Profile Modal
        profileTitle: '个人战绩',
        statRating: '等级分',
        statWins: '胜局',
        statDraws: '和局',
        statLosses: '负局',
        recentMatches: '最近联机对局',
        noMatchesYet: '暂无联机对局记录。',
        couldNotLoadHistory: '无法加载历史对局。',
        rejoin: '重回对局',
        resultWin: '胜',
        resultLoss: '负',
        resultDraw: '和棋',
        resultInProgress: '进行中',

        // Game Sidebar
        privateRoomCode: '私人房间号',
        copyCode: '复制房间号',
        copied: '已复制',
        turnBadge: '行棋',
        you: '我方',
        enginePrefix: '引擎',
        redPlayer: '红方',
        blackPlayer: '黑方',
        waitingOpponent: '等待对手加入...',

        // Sidebar Actions & Confirm Bars
        btnNewMatch: '新对局',
        btnHint: '招法提示',
        btnThinking: '思考中...',
        btnUndo: '悔棋',
        btnFlip: '翻转棋盘',
        coordsOn: '坐标：开',
        coordsOff: '坐标：关',
        soundOn: '音效：开',
        soundOff: '音效：关',
        evalOn: '局势：开',
        evalOff: '局势：关',
        btnDraw: '求和',
        btnResign: '认输',
        confirmResignText: '确定认输吗？',
        confirmResignBtn: '确认认输',
        confirmQuitText: '确定退出当前对局？未完成的棋局将被清空。',
        confirmQuitOnlineText: '确定退出联机对局？中途退出将判负。',
        confirmQuitBtn: '确认退出',
        confirmDrawLocalText: '确定结束本局并判和？',
        confirmDrawLocalBtn: '确认和棋',
        confirmDrawOnlineText: '向对手发送和棋请求？',
        confirmDrawOnlineBtn: '发送求和',
        incomingDrawText: '对手向您提议和棋',
        accept: '同意',
        decline: '拒绝',
        drawOfferSent: '已向对手发送求和请求。',

        // Status Banners
        aiThinking: (lvl) => `引擎（${lvl}）思考中`,
        suggestedMove: (m) => `推荐着法：${m}`,
        checkBanner: (side) => `将军！${side}老帅/老将正受到攻击`,
        redSideName: '红方',
        blackSideName: '黑方',
        viewingStart: '开局初始局面',
        viewingMove: (x, y) => `正在复盘第 ${x} / ${y} 步`,
        returnLive: '返回实时局面',
        matchDrawn: '本局和棋',
        sideWins: (side) => `${side}胜`,
        rematch: '再来一局',
        newSetup: '重新设置',
        reasons: {
            checkmate: '绝杀获胜',
            stalemate: '困毙获胜（对手无子可动）',
            perpetual_check: '对手长将判负',
            repetition: '三次重复局面和棋',
            sixty_move: '六十回合自然限着和棋',
            agreement: '双方协议和棋',
            timeout: '对手超时判负',
            resign: '对手认输',
        },

        // Move History
        moveHistoryTitle: '棋谱记录',
        movesCount: (n) => `共 ${n} 步`,
        colRed: '红方',
        colBlack: '黑方',
        historyEmpty: '开始行棋后将在此记录每一步棋谱。',

        // Learn View
        learnTitle: '中国象棋规则指南',
        learnIntroHtml: '对局目标是将死对方的主帅（帥 / 將）。当对方主帅受到攻击且无法解除将军时即获胜；与国际象棋不同，中国象棋中造成<strong>困毙</strong>（使对手无合法着法可走）同样判胜。红方永远先行。',
        pieceMovementsTitle: '棋子走法图解',
        pieceMovementsLead: '点击任意棋子，在标准交叉点棋盘上查看合法落点、吃子方式及行棋限制。',
        geoTitle: '棋盘格局与核心战术规则',
        geoLead: '中国象棋棋子行于线的交叉点上。以下五条基础规则构成了象棋战术的核心。',
        geoRiverTitle: '楚河汉界',
        geoRiverDescHtml: '位于棋盘中央，分隔红黑双方阵地。<strong>相 / 象</strong>不可越过河界，而<strong>兵 / 卒</strong>一旦过河便获得左右横行的能力。',
        geoPalaceTitle: '九宫格',
        geoPalaceDescHtml: '双方底线中央标有斜线的 3×3 区域。<strong>帥 / 將</strong>只能在九宫内直走或横走，<strong>仕 / 士</strong>只能沿九宫斜线护驾，均不可离开九宫。',
        geoHorseTitle: '别马腿',
        geoHorseDescHtml: '马走“日”字：先沿直线走一格，再斜走一格。若<strong>第一步直行方向紧邻处有任意棋子</strong>，即构成“别马腿”，该方向的两个落点均不可走。',
        geoElephantTitle: '塞象眼',
        geoElephantDescHtml: '相 / 象走“田”字对角线。若<strong>田字正中心的交叉点被任意棋子占据</strong>（称为“塞象眼”），相 / 象无法飞越该方向。',
        geoFlyingTitle: '将帅不见面',
        geoFlyingDescHtml: '红帅与黑将不得在同一条直线上直接相对且中间无任何棋子阻隔。任何导致<strong>帥</strong>与<strong>將</strong>照面的着法均属非法——这也让主帅在残局中能远程助攻。',
        wikiLead: '想进一步了解经典开局定式、记谱规范与象棋历史？',
        wikiBtn: '阅读维基百科：中国象棋',
        wikiUrl: 'https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E8%B1%A1%E6%A3%8B',

        // Register Page
        backHome: '返回 象棋 Pro',
        registerTitle: '创建账号',
        chooseUsernamePlaceholder: '请设置用户名',
        labelEmail: '电子邮箱',
        placeholderEmail: 'you@example.com',
        placeholderNewPass: '设置高强度密码',
        labelConfirmPass: '确认密码',
        placeholderConfirmPass: '再次输入密码',
        ruleLength: '至少 8 位字符',
        ruleUpper: '包含大写字母',
        ruleLower: '包含小写字母',
        ruleNumber: '包含数字',
        ruleSymbol: '包含特殊符号',
        ruleMatch: '两次密码一致',
        createAccountBtn: '立即注册',
        creatingAccountBtn: '注册中...',
        alreadyAccount: '已有账号？',
    },
};

export function getSavedLang() {
    try {
        const saved = localStorage.getItem(LANG_KEY);
        return saved === 'zh' ? 'zh' : 'en';
    } catch {
        return 'en';
    }
}

export function saveLang(lang) {
    try {
        localStorage.setItem(LANG_KEY, lang);
    } catch {
        // optional
    }
}

export function t(lang, key, ...args) {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const val = dict[key] !== undefined ? dict[key] : TRANSLATIONS.en[key];
    return typeof val === 'function' ? val(...args) : val;
}

export function applyStaticTranslations(lang) {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (dict[key] !== undefined) el.textContent = dict[key];
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
        const key = el.dataset.i18nHtml;
        if (dict[key] !== undefined) el.innerHTML = dict[key];
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.dataset.i18nPlaceholder;
        if (dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
    });

    const wikiLink = document.getElementById('wiki-link');
    if (wikiLink && dict.wikiUrl) {
        wikiLink.setAttribute('href', dict.wikiUrl);
    }
}
