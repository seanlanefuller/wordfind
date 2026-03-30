// Game Configuration
const GRID_SIZE = 12;
const DIRECTIONS = [
    [0, 1],   // Horizontal
    [1, 0],   // Vertical
    [1, 1],   // Diagonal Down-Right
    [-1, 1],  // Diagonal Up-Right
    [0, -1],  // Horizontal Backwards
    [-1, 0],  // Vertical Backwards
    [-1, -1], // Diagonal Up-Left
    [1, -1]   // Diagonal Down-Left
];

// State
let words = [];
let grid = [];
let solutionMap = new Map(); // Key: "x,y", Value: wordId
let placedWords = [];
let currentWordIndex = 0;
let passedWords = [];
let isDragging = false;
let startCell = null;
let currentSelection = []; // Array of cells

// DOM Elements
const splashScreen = document.getElementById('splash-screen');
const gameScreen = document.getElementById('game-screen');
const successScreen = document.getElementById('success-screen');
const gridContainer = document.getElementById('grid-container');
const currentWordEl = document.getElementById('current-word');
const startBtn = document.getElementById('start-btn');
const passBtn = document.getElementById('pass-btn');
const replayBtn = document.getElementById('replay-btn');
const yearEl = document.getElementById('year');
const winBtn = document.getElementById('win-btn');
const definitionModal = document.getElementById('definition-modal');
const defWordEl = document.getElementById('def-word');
const defTextEl = document.getElementById('def-text');
const closeDefBtn = document.getElementById('close-def-btn');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    yearEl.textContent = new Date().getFullYear();
    startBtn.addEventListener('click', startGame);
    passBtn.addEventListener('click', passWord);
    replayBtn.addEventListener('click', resetGame);
    winBtn.addEventListener('click', winGame);

    currentWordEl.addEventListener('click', showDefinition);
    closeDefBtn.addEventListener('click', closeDefinition);

    // Setup Grid
    setupGridHTML();
});

function setupGridHTML() {
    gridContainer.innerHTML = '';
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.r = r;
            cell.dataset.c = c;

            // Interaction Events
            cell.addEventListener('mousedown', handlePointerDown);
            cell.addEventListener('mouseenter', handlePointerEnter);
            cell.addEventListener('mouseup', handlePointerUp);

            // Touch events
            cell.addEventListener('touchstart', handleTouchStart, { passive: false });
            cell.addEventListener('touchmove', handleTouchMove, { passive: false });
            cell.addEventListener('touchend', handleTouchEnd);

            gridContainer.appendChild(cell);
        }
    }
}

async function startGame() {
    splashScreen.classList.remove('active');
    splashScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    gameScreen.classList.add('active');

    if (words.length === 0) {
        await loadWords();
    }

    generatePuzzle();
    showNextWord();
}

async function loadWords() {
    try {
        currentWordEl.textContent = "LOADING...";
        const response = await fetch('words.txt');
        if (!response.ok) throw new Error('Failed to load words');
        const text = await response.text();
        // Filter words: 3-12 chars, letters only
        words = text.split('\n')
            .map(w => w.trim().toUpperCase())
            .filter(w => w.length >= 3 && w.length <= GRID_SIZE && /^[A-Z]+$/.test(w));

        // Shuffle words
        words.sort(() => Math.random() - 0.5);
    } catch (err) {
        console.error(err);
        currentWordEl.textContent = "ERROR LOADING WORDS";
        // Fallback words if file missing/error
        words = ["APPLE", "BANANA", "CHERRY", "DATE", "ELDER", "FIG", "GRAPE", "HONEY", "LIME", "MANGO"];
    }
}

function generatePuzzle() {
    // Reset Grid
    grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(''));
    solutionMap.clear();
    placedWords = [];
    passedWords = [];
    currentWordIndex = 0; // Use words from placedWords array

    // Try to place as many words as possible
    // We iterate through our loaded 'words' list and try to fit them.
    for (const word of words) {
        if (placeWord(word)) {
            placedWords.push({ word: word, found: false });
        }
    }

    // Fill empty spots
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            if (grid[r][c] === '') {
                grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
            }
            // Update visual DOM
            const cell = getCell(r, c);
            cell.textContent = grid[r][c];
            cell.classList.remove('selected', 'found');
        }
    }
}

function placeWord(word) {
    // Try random positions and directions
    const attempts = 100;
    for (let i = 0; i < attempts; i++) {
        const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
        const startR = Math.floor(Math.random() * GRID_SIZE);
        const startC = Math.floor(Math.random() * GRID_SIZE);

        if (canPlace(word, startR, startC, dir)) {
            // Place it
            for (let j = 0; j < word.length; j++) {
                const r = startR + j * dir[0];
                const c = startC + j * dir[1];
                grid[r][c] = word[j];
                // Record solution? Not strictly necessary for this logic since we check letters,
                // BUT user wants to find SPECIFIC word shown.
                // We actually don't enforce *which* instance of a word they find if duplicates exist,
                // but checking string match is enough.
            }
            return true;
        }
    }
    return false;
}

function canPlace(word, r, c, dir) {
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;

    // Check bounds for end
    const endR = r + (word.length - 1) * dir[0];
    const endC = c + (word.length - 1) * dir[1];

    if (endR < 0 || endR >= GRID_SIZE || endC < 0 || endC >= GRID_SIZE) return false;

    // Check collisions
    for (let i = 0; i < word.length; i++) {
        const pr = r + i * dir[0];
        const pc = c + i * dir[1];
        const existing = grid[pr][pc];
        if (existing !== '' && existing !== word[i]) {
            return false;
        }
    }
    return true;
}

function getCell(r, c) {
    return document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

function showNextWord() {
    // Find next unfound word
    // Logic: 
    // 1. Iterate through placedWords from currentWordIndex.
    // 2. If valid, show it.
    // 3. If reached end, check passedWords.

    // Actually, simple queue approach:
    // User sees placedWords[currentWordIndex]

    if (placedWords.every(w => w.found)) {
        winGame();
        return;
    }

    // If current index is out of bounds, meaning we finished the main list
    // Check if we have passed words to revisit
    if (currentWordIndex >= placedWords.length) {
        if (passedWords.length > 0) {
            // Reset index to find the first passed word in the main list
            // Wait, passedWords just stores indices? Or objects?
            // Let's loop back to the beginning of placedWords that are NOT found.
            currentWordIndex = 0;
            // But to avoid infinite loop of one persistent unfound word being "Start" every time,
            // we just scan for the first !found.
        } else {
            winGame();
            return;
        }
    }

    // Determine next word
    let wordObj = placedWords[currentWordIndex];

    // If this word is already found (maybe accidentally found logic? Not in this design)
    // or if we need to skip found words wrapping around
    while (wordObj && wordObj.found) {
        currentWordIndex++;
        if (currentWordIndex >= placedWords.length) {
            currentWordIndex = 0; // Wrap around to check for passed words
        }
        wordObj = placedWords[currentWordIndex];

        // Safety break if ALL found
        if (placedWords.every(w => w.found)) {
            winGame();
            return;
        }
    }

    currentWordEl.textContent = wordObj.word;
    // Animation effect for new word?
    currentWordEl.style.opacity = 0;
    setTimeout(() => currentWordEl.style.opacity = 1, 100);
}

function passWord() {
    // Move on to next word
    // We don't remove it, just increment index.
    // Since we wrap around in showNextWord(), it will eventually come back.
    currentWordIndex++;
    showNextWord();
}

// Interaction Logic
// Supported: Drag (Mouse/Touch), Tap-Start Tap-End.

// Interaction Logic
// Supported: Drag (Mouse/Touch), Tap-Start Tap-End.

let firstTapCell = null; // For Tap-Tap interaction

function handlePointerDown(e) {
    // Only left click or touch
    if (e.type === 'mousedown' && e.button !== 0) return;

    isDragging = true;
    startCell = e.target;

    // If we have a pending first tap, and start dragging from it?
    // Or if we start dragging from a NEW cell, cancel previous tap?
    if (firstTapCell && firstTapCell !== startCell) {
        firstTapCell.classList.remove('selected');
        firstTapCell = null;
    }

    updateSelection(startCell, startCell);
}

function handlePointerEnter(e) {
    if (isDragging && startCell) {
        // If we move away from start cell, it's definitely a drag
        updateSelection(startCell, e.target);
    }
}

function handlePointerUp(e) {
    if (!isDragging) return;
    isDragging = false;

    const endCell = e.target;

    // Check if it was a Tap (Start = End and no legitimate drag path formed other than single cell)
    // Actually updateSelection handles single cell path.
    // If currentSelection has 1 element, it's a Tap.

    if (currentSelection.length <= 1) {
        // It was a Tap
        handleTap(endCell);
    } else {
        // It was a Drag Selection
        submitSelection();
    }

    startCell = null;
}

function handleTap(cell) {
    if (!firstTapCell) {
        // First selection of the pair
        firstTapCell = cell;
        highlightCells([[parseInt(cell.dataset.r), parseInt(cell.dataset.c)]]);
    } else {
        // Second selection
        // Determine path from firstTapCell to cell
        updateSelection(firstTapCell, cell);

        // If valid path found (length > 1), submit.
        // If same cell, deselect.
        if (cell === firstTapCell) {
            clearSelection();
            firstTapCell = null;
        } else {
            // Check if valid line
            if (currentSelection.length > 0) {
                submitSelection();
            } else {
                // Invalid second tap (e.g. Knight move), just reset?
                // Let's reset to be safe
                clearSelection();
            }
            firstTapCell = null;
        }
    }
}

function submitSelection() {
    const selectedWord = getSelectedString();

    // For "Backwards" support, constructing the string visually is handled by updateSelection order
    // But we need to check if selected matches the target word.
    // The target word can be selected Start->End OR End->Start (User requirement: "clicking on the last letter and then the first letter")
    // If user dragged End->Start, the selectedString will be reversed target.
    // So we check match or reverse match.

    const targetWord = placedWords[currentWordIndex].word;
    const selectedReversed = selectedWord.split('').reverse().join('');

    if (selectedWord === targetWord || selectedReversed === targetWord) {
        handleCorrectSelection();
    } else {
        // If it was a failed Drag, we clear.
        // If it was a failed Tap-Tap, we clear.
        clearSelection();

        // Haptic feedback for error?
        if (window.navigator && window.navigator.vibrate) {
            window.navigator.vibrate(200);
        }
    }
}


// Touch Support (Mapping to similar logic)
function handleTouchStart(e) {
    e.preventDefault(); // Prevent scroll
    const touch = e.touches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    if (target && target.classList.contains('cell')) {
        isDragging = true;
        startCell = target;

        // Reset tap state if dragging
        if (firstTapCell && firstTapCell !== startCell) {
            firstTapCell.classList.remove('selected');
            firstTapCell = null;
        }

        updateSelection(startCell, startCell);
    }
}

function handleTouchMove(e) {
    e.preventDefault();
    if (!isDragging || !startCell) return;
    const touch = e.touches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    if (target && target.classList.contains('cell')) {
        updateSelection(startCell, target);
    }
}

function handleTouchEnd(e) {
    if (!isDragging) return;
    isDragging = false;

    // For touch, elementFromPoint might be tricky on release if finger lifts?
    // Actually handlePointerUp logic relies on e.target.
    // In touchEnd, e.target is the element where touch STARTED. 
    // We need the LAST touched element.
    // We can track lastTarget in handleTouchMove.

    // If it was a distinct tap, move didn't fire much.
    // Let's rely on the fact that if move didn't happen, it's a tap.

    if (currentSelection.length <= 1) {
        // Tap
        handleTap(startCell);
    } else {
        submitSelection();
    }

    startCell = null;
}



function updateSelection(start, end) {
    // Bresenham's line algorithm or simple direction check
    // We only allow 8-way straight lines.

    const r1 = parseInt(start.dataset.r);
    const c1 = parseInt(start.dataset.c);
    const r2 = parseInt(end.dataset.r);
    const c2 = parseInt(end.dataset.c);

    // Calculate direction
    const dr = r2 - r1;
    const dc = c2 - c1;

    // Identify step (normalize to -1, 0, 1)
    let stepR = 0;
    let stepC = 0;

    if (dr === 0 && dc === 0) {
        // Single cell
        highlightCells([[r1, c1]]);
        return;
    }

    // Check if valid diagonal/straight
    if (dr === 0) { // Horizontal
        stepC = dc > 0 ? 1 : -1;
    } else if (dc === 0) { // Vertical
        stepR = dr > 0 ? 1 : -1;
    } else if (Math.abs(dr) === Math.abs(dc)) { // Diagonal
        stepR = dr > 0 ? 1 : -1;
        stepC = dc > 0 ? 1 : -1;
    } else {
        // Invalid drag (not straight line)
        // Just highlight start for now, or maintain last valid?
        // Let's just highlight start to indicate invalid
        highlightCells([[r1, c1]]);
        return;
    }

    // Generate line path
    const path = [];
    let currR = r1;
    let currC = c1;

    // Limit length to avoid infinite/huge loops if logic bugs
    const maxLen = GRID_SIZE * 2;
    let steps = 0;

    while (steps < maxLen) {
        path.push([currR, currC]);
        if (currR === r2 && currC === c2) break;
        currR += stepR;
        currC += stepC;
        steps++;
    }

    highlightCells(path);
}

function highlightCells(coords) {
    // Clear previous selection visual (but keep 'found' state)
    document.querySelectorAll('.cell.selected').forEach(el => el.classList.remove('selected'));
    currentSelection = [];

    coords.forEach(([r, c]) => {
        const cell = getCell(r, c);
        if (cell) {
            cell.classList.add('selected');
            currentSelection.push(cell);
        }
    });
}

function getSelectedString() {
    return currentSelection.map(cell => cell.textContent).join('');
}

function clearSelection() {
    document.querySelectorAll('.cell.selected').forEach(el => el.classList.remove('selected'));
    currentSelection = [];
}

function handleCorrectSelection() {
    // Mark cells as found
    currentSelection.forEach(cell => {
        cell.classList.remove('selected');
        // cell.classList.add('found'); // Optional: permanently highlight found words? 
        // User request: "Try to find the word... go back to asking... done congratulate"
        // It implies one at a time.
        // It's cooler if they dim out or glow.
        cell.style.backgroundColor = '#30d158';
        setTimeout(() => {
            cell.style.backgroundColor = ''; // Reset specific inline style
            cell.classList.add('found'); // Use CSS class
        }, 500);
    });

    // Mark word as found
    placedWords[currentWordIndex].found = true;

    // Audio Fanfare (Short)
    playFanfare('short');

    clearSelection();

    // Next word
    setTimeout(showNextWord, 500);
}

function resetGame() {
    successScreen.classList.remove('active');
    successScreen.classList.add('hidden');
    // Clear confetti
    const ctx = document.getElementById('confetti-canvas').getContext('2d');
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    startGame();
}

// Visuals & Audio
function winGame() {
    gameScreen.classList.remove('active');
    gameScreen.classList.add('hidden');
    successScreen.classList.remove('hidden');
    successScreen.classList.add('active');

    playFanfare('long');
    startConfetti();
}

function playFanfare(type) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'short') {
        // Success beep (Major triad fast arpeggio)
        const now = ctx.currentTime;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    } else {
        // Long Fanfare
        const now = ctx.currentTime;
        osc.type = 'triangle';
        // Ta-da-da-DAAA
        osc.frequency.setValueAtTime(523.25, now);
        gain.gain.setValueAtTime(0.3, now);

        osc.frequency.setValueAtTime(523.25, now + 0.2);
        osc.frequency.setValueAtTime(523.25, now + 0.4);
        osc.frequency.setValueAtTime(783.99, now + 0.6); // G5

        gain.gain.setValueAtTime(0.3, now + 1.5);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 3);

        osc.start(now);
        osc.stop(now + 3);
    }
}

// Confetti logic
function startConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff'];

    for (let i = 0; i < 150; i++) {
        particles.push({
            x: canvas.width / 2,
            y: canvas.height / 2,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.5) * 15,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 5 + 5,
            life: 1.0,
            decay: Math.random() * 0.01 + 0.005
        });
    }

    function animate() {
        if (!successScreen.classList.contains('active')) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let active = 0;

        particles.forEach(p => {
            if (p.life > 0) {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.2; // Gravity
                p.life -= p.decay;

                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.size, p.size);
                active++;
            }
        });

        if (active > 0) requestAnimationFrame(animate);
    }

    animate();
}

// Definition Feature
async function showDefinition() {
    const word = currentWordEl.textContent;
    if (!word || word === "LOADING..." || word === "ERROR LOADING WORDS") return;

    definitionModal.classList.remove('hidden');
    definitionModal.classList.add('active');

    defWordEl.textContent = word;
    defTextEl.innerHTML = "<em>Loading definition...</em>";

    try {
        const response = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + word.toLowerCase());
        if (!response.ok) throw new Error('Definition not found');

        const data = await response.json();
        const meanings = data[0].meanings;

        let html = '';
        meanings.forEach(m => {
            html += `<p><strong>${m.partOfSpeech}</strong></p>`;
            html += `<ul style="list-style-position: inside; margin-bottom: 10px;">`;
            m.definitions.slice(0, 2).forEach(d => {
                html += `<li>${d.definition}</li>`;
            });
            html += `</ul>`;
        });

        defTextEl.innerHTML = html;

    } catch (err) {
        defTextEl.textContent = "Definition not found for this word.";
    }
}

function closeDefinition() {
    definitionModal.classList.remove('active');
    definitionModal.classList.add('hidden');
}
