// --- Локализация (Переводы) ---
const translations = {
    ru: {
        nav_new_game: "Новая игра", nav_params: "Параметры", nav_help: "Справка", nav_lang: "Языки",
        modal_param_title: "Уровень", modal_help_title: "Справка",
        diff_beginner: "Новичок (9x9, 10 мин)", diff_intermediate: "Любитель (16x16, 40 мин)", diff_expert: "Эксперт (30x16, 99 мин)",
        help_html: `
            <p>Игра «Сапёр» — классическая головоломка, знакомая пользователям операционных систем Windows с 1990-х годов. Сегодня она остаётся популярной благодаря простоте правил и высокой реиграбельности.</p>
            <p>Настоящая версия игры Сапёр была создана для людей, которые хотят играть в игру через веб-браузер и людей, которым не нравится аспект случайной игры.</p>
            <h4>Как играть в Сапёра</h4>
            <p>В начале игры у игрока есть планшет, заполненный закрытыми квадратными полями. Некоторые из этих полей скрывают мины, а некоторые нет. Задача игрока определить под каким полем скрывается мина и помечать эти поля. Игрок должен также открыть те поля, где нет мин. Если игрок открывает поле с миной, он проигрывает. Если игрок открывает поле без мины, появляется номер, указывающий, сколько мин находится в восьми соседних полях. Игрокам нужно проанализировать эти цифры и понять, где именно скрываются мины и так до тех пор, пока не будут найдены все мины и не будут раскрыты все безопасные поля.</p>
            <p>Нажатие левой кнопки мыши открывает поле, а правой кнопки мыши – помечает мину. Аналогично, ролями меняется, касание и удержание сенсорного экрана.</p>
            <p>Вопросительный знак (двойное нажатие ПКМ) эта опция позволяет отметить поля, в которых игрок не уверен, при помощи вопросительного знака.</p>`
    },
    en: {
        nav_new_game: "New Game", nav_params: "Options", nav_help: "Help", nav_lang: "Languages",
        modal_param_title: "Difficulty", modal_help_title: "Help",
        diff_beginner: "Beginner (9x9, 10 mines)", diff_intermediate: "Intermediate (16x16, 40 mines)", diff_expert: "Expert (30x16, 99 mines)",
        help_html: `<p>Minesweeper is a classic puzzle game. Left-click to open cells, right-click to place a flag. Double right-click to put a question mark. Avoid mines and clear the board!</p>`
    },
    de: {
        nav_new_game: "Neues Spiel", nav_params: "Optionen", nav_help: "Hilfe", nav_lang: "Sprachen",
        modal_param_title: "Schwierigkeit", modal_help_title: "Hilfe",
        diff_beginner: "Anfänger (9x9, 10 Minen)", diff_intermediate: "Fortgeschritten (16x16, 40 Minen)", diff_expert: "Experte (30x16, 99 Minen)",
        help_html: `<p>Minesweeper ist ein klassisches Logikspiel. Linksklick zum Öffnen, Rechtsklick für Flagge. Vermeiden Sie Minen!</p>`
    }
};

// --- Состояние игры ---
let currentLang = localStorage.getItem('mines_lang') || 'ru';
let config = {
    beginner: { rows: 9, cols: 9, mines: 10 },
    intermediate: { rows: 16, cols: 16, mines: 40 },
    expert: { rows: 16, cols: 30, mines: 99 }
};
let currentDiff = 'beginner';

let board = [];
let firstClick = true;
let gameActive = true;
let timerInterval = null;
let timeElapsed = 0;
let remainingMines = 10;

// --- Инициализация при старте ---
document.addEventListener("DOMContentLoaded", () => {
    applyLanguage(currentLang);
    initModals();
    initTheme();
    setupGame();

    // Смена языка с перезагрузкой страницы
    document.querySelectorAll('#lang-menu span').forEach(el => {
        el.addEventListener('click', (e) => {
            const selectedLang = e.target.getAttribute('data-lang-set');
            if(selectedLang !== currentLang) {
                localStorage.setItem('mines_lang', selectedLang);
                window.location.reload();
            }
        });
    });
});

function applyLanguage(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(el => {
        const key = el.getAttribute('data-lang');
        if(translations[lang][key]) el.textContent = translations[lang][key];
    });
    document.getElementById('help-content').innerHTML = translations[lang].help_html;
}

function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('mines_theme') || 'light';
    
    if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        toggle.checked = true;
    }

    toggle.addEventListener('change', (e) => {
        if(e.target.checked) {
            document.body.setAttribute('data-theme', 'dark');
            localStorage.setItem('mines_theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
            localStorage.setItem('mines_theme', 'light');
        }
    });
}

function initModals() {
    const modals = {
        params: { nav: 'nav-params', window: 'modal-params' },
        help: { nav: 'nav-help', window: 'modal-help' }
    };

    Object.values(modals).forEach(m => {
        const btn = document.getElementById(m.nav);
        const win = document.getElementById(m.window);
        const close = win.querySelector('.close-btn');

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            win.style.display = "block";
        });
        close.addEventListener('click', () => win.style.display = "none");
        window.addEventListener('click', (e) => { if (e.target == win) win.style.display = "none"; });
    });

    document.querySelectorAll('input[name="difficulty"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentDiff = e.target.value;
            document.getElementById('modal-params').style.display = "none";
            setupGame();
        });
    });

    document.getElementById('nav-new-game').addEventListener('click', (e) => {
        e.preventDefault();
        setupGame();
    });

    document.getElementById('reset-btn').addEventListener('click', () => setupGame());
}

// --- Инициализация Игрового Поля ---
function setupGame() {
    clearInterval(timerInterval);
    timerInterval = null;
    timeElapsed = 0;
    firstClick = true;
    gameActive = true;
    
    document.getElementById('timer').textContent = "000";
    document.getElementById('reset-btn').className = "";

    const activeConfig = config[currentDiff];
    remainingMines = activeConfig.mines;
    updateMineCounter();

    const grid = document.getElementById('game-grid');
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = `repeat(${activeConfig.cols}, var(--cell-size))`;
    grid.style.gridTemplateRows = `repeat(${activeConfig.rows}, var(--cell-size))`;

    board = [];

    for (let r = 0; r < activeConfig.rows; r++) {
        board[r] = [];
        for (let c = 0; c < activeConfig.cols; c++) {
            const cellEl = document.createElement('div');
            cellEl.classList.add('cell');
            cellEl.dataset.row = r;
            cellEl.dataset.col = c;

            // Использование PointerEvents для мгновенного отклика без задержек на мобильных устройствах
            cellEl.addEventListener('pointerdown', (e) => handleCellPointerDown(e, r, c));
            cellEl.addEventListener('pointerup', (e) => handleCellPointerUp(e, r, c));
            cellEl.addEventListener('contextmenu', (e) => e.preventDefault());

            grid.appendChild(cellEl);

            board[r][c] = {
                mine: false,
                opened: false,
                state: 'none', // 'none', 'flagged', 'question'
                count: 0,
                element: cellEl,
                touchTimer: null
            };
        }
    }
}

function updateMineCounter() {
    let displayMines = Math.max(0, remainingMines);
    document.getElementById('mines-counter').textContent = String(displayMines).padStart(3, '0');
}

function startTimer() {
    timerInterval = setInterval(() => {
        timeElapsed++;
        if (timeElapsed > 999) timeElapsed = 999;
        document.getElementById('timer').textContent = String(timeElapsed).padStart(3, '0');
    }, 1000);
}

function generateMines(exceptRow, exceptCol) {
    const activeConfig = config[currentDiff];
    let placedMines = 0;

    while (placedMines < activeConfig.mines) {
        const r = Math.floor(Math.random() * activeConfig.rows);
        const c = Math.floor(Math.random() * activeConfig.cols);

        if ((r === exceptRow && c === exceptCol) || board[r][c].mine) continue;

        board[r][c].mine = true;
        placedMines++;
    }

    for (let r = 0; r < activeConfig.rows; r++) {
        for (let c = 0; c < activeConfig.cols; c++) {
            if (board[r][c].mine) continue;
            let count = 0;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr;
                    const nc = c + dc;
                    if (nr >= 0 && nr < activeConfig.rows && nc >= 0 && nc < activeConfig.cols) {
                        if (board[nr][nc].mine) count++;
                    }
                }
            }
            board[r][c].count = count;
        }
    }
}

// --- Улучшенная обработка тач/клик событий ---
function handleCellPointerDown(e, r, c) {
    if (!gameActive) return;
    const cell = board[r][c];

    // Если это правый клик мыши — сразу ставим флаг
    if (e.pointerType === 'mouse' && e.button === 2) {
        handleCellRightClick(r, c);
        return;
    }

    // Если это левый клик мыши — ничего на Down не делаем (откроем на Up)
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    // Для тач-экранов: запускаем таймер на удержание (касание и удержание меняет роли)
    if (e.pointerType === 'touch') {
        cell.touchTimer = setTimeout(() => {
            handleCellRightClick(r, c); // Ставим флаг по долгому нажатию
            cell.touchTimer = null;
        }, 500); // 500мс для удержания
    }
}

function handleCellPointerUp(e, r, c) {
    if (!gameActive) return;
    const cell = board[r][c];

    // Очищаем тач-таймер долгого удержания
    if (cell.touchTimer) {
        clearTimeout(cell.touchTimer);
        cell.touchTimer = null;

        // Обычный короткий тап на мобильном открывает ячейку
        if (e.pointerType === 'touch') {
            handleCellLeftClick(r, c);
        }
    }

    // Обычный клик мыши открывает ячейку
    if (e.pointerType === 'mouse' && e.button === 0) {
        handleCellLeftClick(r, c);
    }
}

function handleCellLeftClick(r, c) {
    const cell = board[r][c];
    if (cell.opened || cell.state === 'flagged') return;

    if (firstClick) {
        firstClick = false;
        generateMines(r, c);
        startTimer();
    }

    if (cell.mine) {
        gameOver(false);
        return;
    }

    openCell(r, c);
    checkWinCondition();
}

function handleCellRightClick(r, c) {
    if (firstClick) return; // Не ставим метки до генерации поля
    const cell = board[r][c];
    if (cell.opened) return;

    if (cell.state === 'none') {
        cell.state = 'flagged';
        cell.element.classList.add('flagged');
        remainingMines--;
    } else if (cell.state === 'flagged') {
        cell.state = 'question';
        cell.element.classList.remove('flagged');
        cell.element.classList.add('question');
        remainingMines++;
    } else if (cell.state === 'question') {
        cell.state = 'none';
        cell.element.classList.remove('question');
    }
    updateMineCounter();
}

function openCell(r, c) {
    const activeConfig = config[currentDiff];
    const cell = board[r][c];
    if (cell.opened || cell.state === 'flagged') return;

    cell.opened = true;
    cell.element.classList.add('opened');
    if (cell.state === 'question') {
        cell.element.classList.remove('question');
    }

    if (cell.count > 0) {
        cell.element.textContent = cell.count;
        cell.element.setAttribute('data-count', cell.count);
    } else {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < activeConfig.rows && nc >= 0 && nc < activeConfig.cols) {
                    openCell(nr, nc);
                }
            }
        }
    }
}

function gameOver(isWin) {
    gameActive = false;
    clearInterval(timerInterval);
    const smiley = document.getElementById('reset-btn');

    if (isWin) {
        smiley.classList.add('win');
    } else {
        smiley.classList.add('sad');
        const activeConfig = config[currentDiff];
        for (let r = 0; r < activeConfig.rows; r++) {
            for (let c = 0; c < activeConfig.cols; c++) {
                if (board[r][c].mine) {
                    board[r][c].element.classList.add('mine');
                }
            }
        }
    }
}

function checkWinCondition() {
    const activeConfig = config[currentDiff];
    for (let r = 0; r < activeConfig.rows; r++) {
        for (let c = 0; c < activeConfig.cols; c++) {
            if (!board[r][c].mine && !board[r][c].opened) {
                return;
            }
        }
    }
    gameOver(true);
}
