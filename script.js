document.addEventListener('DOMContentLoaded', () => {
    // --- Element Selection ---
    const rulesContainer = document.getElementById('rules-container');
    const formContainer = document.getElementById('form-container');
    const gameContainer = document.getElementById('game-container');
    const recordsContainer = document.getElementById('records-container');
    
    const continueBtn = document.getElementById('continue-btn');
    const startQuizBtn = document.getElementById('start-quiz-btn');
    const viewRecordsBtn = document.getElementById('view-records-btn');
    const quitBtn = document.getElementById('quit-btn');
    const backToMenuBtn = document.getElementById('back-to-menu-btn');

    const playerForm = document.getElementById('player-form');
    const nameInput = document.getElementById('player-name');
    const classInput = document.getElementById('player-class');
    const phoneInput = document.getElementById('player-phone');

    const board = document.getElementById('game-board');
    const movesDisplay = document.getElementById('moves-count');
    const timerDisplay = document.getElementById('timer');
    const playerDisplay = document.getElementById('player-display');
    const recordsTableBody = document.querySelector('#records-table tbody');

    // --- Game State ---
    let playerName = '';
    let moves, seconds, timerInterval, firstSelectedTile;
    let isAnimating = false;
    let tileIntervals = [];
    const vibrantColors = ['#EF476F','#FFD166','#06D6A0','#118AB2','#F94144','#F3722C','#F8961E','#90BE6D','#43AA8B','#577590','#8338EC','#3A86FF','#FB5607','#FF006E','#FFBE0B','#219EBC','#9B5DE5','#F15BB5','#00BBF9','#FEE440'];

    // --- Core Functions ---
    const showScreen = (screenToShow) => {
        // Hide all screens first
        rulesContainer.classList.add('hidden');
        formContainer.classList.add('hidden');
        gameContainer.classList.add('hidden');
        recordsContainer.classList.add('hidden');
        // Show the requested screen
        if (screenToShow) {
            screenToShow.classList.remove('hidden');
        }
    };

    const clearTileIntervals = () => {
        tileIntervals.forEach(clearInterval);
        tileIntervals = [];
    };

    const validateForm = () => {
        const isNameValid = nameInput.value.trim() !== '';
        const isClassValid = classInput.value.trim() !== '';
        const isPhoneValid = phoneInput.value.length === 11 && /^\d+$/.test(phoneInput.value);
        startQuizBtn.disabled = !(isNameValid && isClassValid && isPhoneValid);
    };

    // --- Event Listeners ---
    continueBtn.addEventListener('click', () => showScreen(formContainer));
    
    viewRecordsBtn.addEventListener('click', () => {
        const password = prompt("Please enter the password to view records:");
        if (password === "521") {
            displayRecords();
            showScreen(recordsContainer);
        } else if (password !== null) { 
            alert("Incorrect password!");
        }
    });

    backToMenuBtn.addEventListener('click', () => { playerForm.reset(); validateForm(); showScreen(formContainer); });
    quitBtn.addEventListener('click', () => { clearInterval(timerInterval); clearTileIntervals(); showScreen(formContainer); });
    [nameInput, classInput, phoneInput].forEach(input => input.addEventListener('input', validateForm));
    playerForm.addEventListener('submit', (e) => { e.preventDefault(); if (!startQuizBtn.disabled) { playerName = nameInput.value.toUpperCase(); startGame(); } });

    function startGame() {
        moves = 0; seconds = 0; firstSelectedTile = null;
        movesDisplay.textContent = '0'; timerDisplay.textContent = '0s';
        playerDisplay.textContent = playerName;
        clearTileIntervals();
        
        const letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(90 - i));
        board.innerHTML = '';
        letters.forEach(letter => {
            const tile = document.createElement('div');
            tile.classList.add('tile');
            tile.textContent = letter;
            tile.addEventListener('click', onTileClick);
            board.appendChild(tile);
            
            const intervalId = setInterval(() => {
                if (!tile.classList.contains('selected')) {
                    tile.style.backgroundColor = vibrantColors[Math.floor(Math.random() * vibrantColors.length)];
                }
            }, 1000 + Math.random() * 2000);
            tileIntervals.push(intervalId);
        });
        
        for(let i=0; i<2; i++) { board.appendChild(document.createElement('div')).style.visibility = 'hidden'; }
        updateCorrectTiles();
        startTimer();
        showScreen(gameContainer);
    }

    function onTileClick(e) {
        if (isAnimating) return;
        const clickedTile = e.target;
        if (clickedTile === firstSelectedTile) { clickedTile.classList.remove('selected'); firstSelectedTile = null; return; }
        if (!firstSelectedTile) { firstSelectedTile = clickedTile; firstSelectedTile.classList.add('selected'); }
        else { moves++; movesDisplay.textContent = moves; firstSelectedTile.classList.remove('selected'); swapTiles(firstSelectedTile, clickedTile); firstSelectedTile = null; }
    }

    function swapTiles(tile1, tile2) {
        isAnimating = true;
        [tile1.textContent, tile2.textContent] = [tile2.textContent, tile1.textContent];
        setTimeout(() => { isAnimating = false; updateCorrectTiles(); checkWinCondition(); }, 300);
    }

    function updateCorrectTiles() {
        const tiles = Array.from(board.children).filter(el => el.classList.contains('tile'));
        tiles.forEach((tile, index) => {
            tile.classList.toggle('correct', tile.textContent === String.fromCharCode(65 + index));
        });
    }

    function checkWinCondition() {
        if (Array.from(board.children).filter(el => el.classList.contains('tile')).every(t => t.classList.contains('correct'))) endGame();
    }

    function endGame() {
        clearInterval(timerInterval); clearTileIntervals();
        saveRecord(playerName, moves, seconds);
        setTimeout(() => { displayRecords(); showScreen(recordsContainer); }, 1000);
    }

    function startTimer() { timerInterval = setInterval(() => { timerDisplay.textContent = `${++seconds}s`; }, 1000); }

    function getRecords() { return JSON.parse(localStorage.getItem('alphaSwapRecordsV5')) || []; }
    function saveRecords(records) { localStorage.setItem('alphaSwapRecordsV5', JSON.stringify(records.slice(0, 10))); }

    function saveRecord(name, moves, time) {
        const records = getRecords();
        records.push({ name, moves, time });
        records.sort((a, b) => a.moves - b.moves || a.time - b.time);
        saveRecords(records);
    }

    function deleteRecord(index) {
        if (confirm("Are you sure you want to delete this record?")) {
            let records = getRecords();
            records.splice(index, 1);
            saveRecords(records);
            displayRecords();
        }
    }

    function displayRecords() {
        const records = getRecords();
        recordsTableBody.innerHTML = records.length === 0 ? `<tr><td colspan="5">No records yet. Be the first!</td></tr>` : 
            records.map((r, i) => `<tr><td>#${i + 1}</td><td>${r.name}</td><td>${r.moves}</td><td>${r.time}s</td><td><button class="delete-btn" data-index="${i}">&times;</button></td></tr>`).join('');
    }

    recordsTableBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-btn')) {
            const index = parseInt(e.target.dataset.index, 10);
            deleteRecord(index);
        }
    });

    // --- Initial Load ---
    showScreen(rulesContainer);
});