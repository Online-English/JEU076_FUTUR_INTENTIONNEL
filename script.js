// script.js
let currentScore = 0, qIndex = 0, currentQuestions = [], isExamMode = false;
let timerInterval, startTime, panicTimer, panicTimeLeft, combo = 0;
let duelChallengerInfo = null; 
let roundPool = []; 
let nextQuestionTimeout = null; 
let isQcmMode = false;

let isMuted = localStorage.getItem('gto_muted') === 'true'; 
let sessionXpEarned = 0; 

const initialGameZoneHtml = document.getElementById('game-zone').innerHTML;

function getSafeLocalStorage(key, defaultVal) {
    try {
        const item = localStorage.getItem(key);
        if (!item) return defaultVal;
        const parsed = JSON.parse(item);
        if (Array.isArray(defaultVal) && !Array.isArray(parsed)) return defaultVal;
        if (typeof defaultVal === 'object' && defaultVal !== null && !Array.isArray(defaultVal) && (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))) return defaultVal;
        return parsed;
    } catch (e) {
        return defaultVal;
    }
}

let totalXp = parseInt(localStorage.getItem('gto_xp')) || 0;
let errorBook = getSafeLocalStorage('gto_errors', []);
let gamesPlayed = parseInt(localStorage.getItem('gto_games')) || 0;
let perfectStreaks = parseInt(localStorage.getItem('gto_perfect')) || 0;
let mistakesByCat = getSafeLocalStorage('gto_mistakes_cat', { affirmative: 0, negative: 0, interrogative: 0, short: 0, structure_assembly_errors: 0 });

const themes = {
    "blueprint": { primary: "#7B1FA2", secondary: "#00E5FF", accent: "#FF007F" },    // Lvl 1 (Violet/Cyan/Rose)
    "strategy": { primary: "#00FF66", secondary: "#0D1B2A", accent: "#FFEA00" },     // Lvl 5
    "operations": { primary: "#FF5E00", secondary: "#00E5FF", accent: "#FFFF00" },   // Lvl 10
    "tacticalgrid": { primary: "#AA00FF", secondary: "#76FF03", accent: "#00FFCC" }, // Lvl 15
    "overclock": { primary: "#FF1744", secondary: "#FFFFFF", accent: "#7B1FA2" },     // Lvl 20
    "singularity": { primary: "#FFFFFF", secondary: "#000000", accent: "#00E5FF" }    // Lvl 25
};

const avatarList = [
    { icon: "📋", name: "Plan Strategist", lvl: 1 },
    { icon: "🗺️", name: "Target Mapper", lvl: 3 },
    { icon: "🛠️", name: "Blueprint Maker", lvl: 6 },
    { icon: "🎛️", name: "Schema Operator", lvl: 9 },
    { icon: "🛰️", name: "Orbit Linker", lvl: 12 },
    { icon: "🔒", name: "Vault Planner", lvl: 15 },
    { icon: "🎮", name: "Tactical Gamer", lvl: 18 },
    { icon: "🚀", name: "Launch Director", lvl: 21 },
    { icon: "🛸", name: "Drone Coordinator", lvl: 24 },
    { icon: "🧠", name: "Predictive Mind", lvl: 27 },
    { icon: "👑", name: "Master of Matrix", lvl: 30 }
];

const menuBaseTexts = {
    "affirmative": "Formes Affirmatives", "negative": "Formes Négatives", "interrogative": "Formes Interrogatives",
    "short": "Réponses brèves", "qcm": "Mode QCM Mixte", "dictation": "🎧 Mode Dictée",
    "daily": "📅 Le Défi du Jour", "random": "Tout mélangé", "revenge": "👿 Revenge Mode", "duel": "⚔️ Mode Défi",
    "lab": "🧪 Target Constructor Lab"
};

const vocabTranslations = {
    "mainframe": "ordinateur central 🖥️", "firewall": "pare-feu 🛡️", "core": "cœur de terminal ⚙️",
    "log": "journal d'activité 📊", "logs": "journaux d'activité 📊", "packet": "paquet de données 📦",
    "gateway": "passerelle réseau 📡", "terminal": "terminal privé 💻", "database": "banque de données 💾",
    "databases": "banques de données 💾", "files": "fichiers de code 📂", "systems": "infrastructures cyber ⚙️",
    "hacker": "pirate réseau 🥷", "partner": "coéquipier de mission 👤", "program": "programme résiduel 💻",
    "ai": "intelligence artificielle 🤖", "operators": "opérateurs système 👤", "friends": "alliés tactiques 👤",
    "tonight": "ce soir 🌙", "hour": "heure ⏰", "nodes": "nœuds de serveurs 🌐"
};

function verifyStreakOnLoad() {
    let today = new Date().toDateString(); let lastPlayed = localStorage.getItem('gto_last_played');
    if (lastPlayed && lastPlayed !== today) {
        let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        if (lastPlayed !== yesterday.toDateString()) localStorage.setItem('gto_streak', 0);
    }
}
verifyStreakOnLoad();

function openModal(id) { 
    let el = document.getElementById(id); if(el) el.style.display = "block"; 
    if(id === 'stat-modal') renderStats(); 
}
function closeModal(id) { let el = document.getElementById(id); if(el) el.style.display = "none"; }

function toggleExamMode() {
    if(!isExamMode) {
        let pw = prompt("Entrez le mot de passe Professeur (online123) :");
        if(pw === "online123") { isExamMode = true; closeModal('stat-modal'); alert("Mode EXAMEN activé."); resetGame(); }
        else alert("Accès refusé.");
    } else { isExamMode = false; closeModal('stat-modal'); alert("Mode EXAMEN désactivé."); resetGame(); }
}

function applyTheme(themeName) {
    let t = themes[themeName] || themes["blueprint"];
    document.documentElement.style.setProperty('--primary', t.primary);
    document.documentElement.style.setProperty('--secondary', t.secondary);
    document.documentElement.style.setProperty('--accent', t.accent);
}

function syncThemeDropdown() {
    const select = document.getElementById('theme-select'); if(!select) return;
    let currentLvl = calculateCurrentLevel(); let savedTheme = localStorage.getItem('gto_theme') || "blueprint";
    if (!themes[savedTheme]) savedTheme = "blueprint";

    const themeList = [
        { id: "blueprint", name: "🔮 Purple Blueprint (Base)", lvl: 1 },
        { id: "strategy", name: "🌸 Strategic Fire Grid", lvl: 5 },
        { id: "operations", name: "🌆 Operations Core", lvl: 10 },
        { id: "tacticalgrid", name: "📟 Tactical Matrix Grid", lvl: 15 },
        { id: "overclock", name: "🚨 Emergency Overclock", lvl: 20 },
        { id: "mainframe", name: "👑 Mainframe Overlord", lvl: 25 }
    ];
    select.innerHTML = themeList.map(t => {
        let isLocked = currentLvl < t.lvl;
        return `<option value="${t.id}" ${isLocked ? 'disabled' : ''}>${t.name} ${isLocked ? `(🔒 Lvl ${t.lvl})` : ''}</option>`;
    }).join('');
    select.value = savedTheme; applyTheme(savedTheme);
}

function saveTheme() { const select = document.getElementById('theme-select'); if(select) { localStorage.setItem('gto_theme', select.value); applyTheme(select.value); } }

function playSound(type) {
    if (isMuted || isExamMode) return; 
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination);
        if (type === 'correct') {
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.08, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.25);
        } else if (type === 'wrong') {
            osc.frequency.setValueAtTime(220, ctx.currentTime); osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.3);
            gain.gain.setValueAtTime(0.12, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.3);
        } else if (type === 'levelup') {
            let notes = [261.63, 329.63, 392.00, 523.25];
            notes.forEach((freq, index) => {
                let oscL = ctx.createOscillator(); oscL.connect(gain); oscL.frequency.setValueAtTime(freq, ctx.currentTime + (index * 0.1));
                gain.gain.setValueAtTime(0.08, ctx.currentTime + (index * 0.1)); oscL.start(ctx.currentTime + (index * 0.1)); oscL.stop(ctx.currentTime + (index * 0.1) + 0.2);
            });
        }
    } catch(e) {}
}

function triggerConfetti() { if (typeof confetti === 'function' && !isExamMode) confetti({ particleCount: 25, spread: 35, origin: { y: 0.85 } }); }
function triggerEndConfetti() { if (typeof confetti === 'function' && !isExamMode) confetti({ particleCount: 100, spread: 60, origin: { y: 0.6 } }); }

function getReconstructedSentence(q) {
    if (q.text.includes(')')) {
        const partsBefore = q.text.split('...');
        const partAfterParenthesis = q.text.substring(q.text.indexOf(')') + 1);
        if (q.text.startsWith('...')) return q.answer + partAfterParenthesis;
        return partsBefore[0] + q.answer + partAfterParenthesis;
    }
    return q.text.replace('...', q.answer);
}

function listenSentence() {
    if (!currentQuestions[qIndex]) return;
    try {
        let isDict = (document.getElementById('mode-select').value === 'dictation');
        let textToSpeak = isDict ? getReconstructedSentence(currentQuestions[qIndex]) : currentQuestions[qIndex].text.replace(/\.\.\./g, " blank ").replace(/\([^)]*\)/g, "");
        let msg = new SpeechSynthesisUtterance(textToSpeak); msg.lang = 'en-US'; window.speechSynthesis.speak(msg);
    } catch(e) {}
}

function normalize(str) { return str.toLowerCase().trim().replace(/’/g, "'").replace(/\bisn't\b/g, "isn't").replace(/\baren't\b/g, "aren't").replace(/\bam not\b/g, "am not"); }
function cleanPunctuation(str) { return str.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"").replace(/\s{2,}/g," "); }

function getErrorMarkup(userInput, correctAnswer) {
    let html = `<div>Saisie : `;
    for(let i=0; i < userInput.length; i++) {
        if(correctAnswer[i] && userInput[i].toLowerCase() === correctAnswer[i].toLowerCase()) { html += `<span style="color:white">${userInput[i]}</span>`; }
        else { html += `<del>${userInput.substr(i)}</del>`; break; }
    }
    html += ` ➔ Attendu : <ins>${correctAnswer}</ins></div>`; return html;
}

function calculateCurrentLevel() {
    let completedModes = getSafeLocalStorage('gto_completed_modes', []);
    if (completedModes.length < 6) return 1; 
    return Math.min(30, Math.floor(totalXp / 500) + 1);
}

function triggerLevelUp(lvl) {
    playSound('levelup'); let card = document.getElementById('main-card'); if(card) card.classList.add('level-up-flash');
    triggerConfetti();
    let fb = document.getElementById('feedback'); if(fb) fb.innerHTML = `<h2 style="color:gold; animation:shake 0.5s; font-family:'Orbitron';">⭐ PLAN SÉCURISÉ ! RANG ${lvl} ⭐</h2>`;
    setTimeout(() => { if(card) card.classList.remove('level-up-flash'); }, 1500);
}

function updateMenuStateAndColors() {
    let completedModes = getSafeLocalStorage('gto_completed_modes', []);
    const selectElem = document.getElementById('mode-select'); if (!selectElem) return;
    for (let i = 0; i < selectElem.options.length; i++) {
        let opt = selectElem.options[i]; let val = opt.value;
        if (val === 'revenge' || val === 'duel' || val === 'lab') { opt.style.color = (val === 'revenge' && errorBook.length > 0) ? "#FF4D4D" : "#888888"; continue; }
        if (completedModes.includes(val)) { opt.style.color = "#00FF85"; opt.text = `${menuBaseTexts[val]} (10 Qs) 🟢`; }
        else { opt.style.color = "#FF4D4D"; opt.text = `${menuBaseTexts[val]} (10 Qs) 🔴`; }
    }
}

function syncAvatarDropdown() {
    const select = document.getElementById('avatar-select'); if(!select) return;
    let currentLvl = calculateCurrentLevel(); let savedAv = localStorage.getItem('gto_selected_avatar') || "📋";
    if (!avatarList.some(av => av.icon === savedAv)) savedAv = "📋";

    select.innerHTML = avatarList.map(av => {
        let isLocked = currentLvl < av.lvl;
        return `<option value="${av.icon}" ${isLocked ? 'disabled' : ''}>${av.icon} ${av.name} ${isLocked ? `(🔒 Lvl ${av.lvl})` : ''}</option>`;
    }).join('');
    select.value = savedAv;
}
function saveAvatar() { const select = document.getElementById('avatar-select'); if(select) localStorage.setItem('gto_selected_avatar', select.value); }

function getAdaptiveQuestion(pool) {
    if (pool.length === 0) return null;
    let hardPattern = /isn't|aren't|am not|is \w+ going|are \w+ going/;
    let filtered = [];
    if (combo >= 3 && !isExamMode) {
        filtered = pool.filter(q => hardPattern.test(normalize(q.answer)));
    } else if (combo === 0 && !isExamMode) {
        filtered = pool.filter(q => !hardPattern.test(normalize(q.answer)));
    }
    let selectionList = (filtered.length > 0) ? filtered : pool;
    let randomIdx = Math.floor(Math.random() * selectionList.length);
    let selectedQ = selectionList[randomIdx];
    let indexInPool = pool.indexOf(selectedQ);
    if (indexInPool > -1) pool.splice(indexInPool, 1);
    return selectedQ;
}

function displaySentenceWithHints(q, isDictMode) {
    let sentElem = document.getElementById('sentence'); if (!sentElem) return;
    document.getElementById('vocab-hint-bar').innerText = ""; 
    if (isDictMode || isExamMode) {
        sentElem.innerText = isDictMode ? "🎧 Écoutez le schéma directeur et écrivez l'affirmation tactique complète !" : q.text;
        return;
    }
    let words = q.text.split(" "); sentElem.innerHTML = ""; 
    words.forEach(w => {
        let cleanWord = w.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
        if (vocabTranslations[cleanWord]) {
            let span = document.createElement("span"); span.className = "hint-word"; span.innerText = w + " ";
            span.addEventListener("mouseenter", () => showVocabHint(vocabTranslations[cleanWord]));
            span.addEventListener("click", () => showVocabHint(vocabTranslations[cleanWord]));
            sentElem.appendChild(span);
        } else { sentElem.appendChild(document.createTextNode(w + " ")); }
    });
}
function showVocabHint(translation) { document.getElementById('vocab-hint-bar').innerText = `💡 Schéma de planification : ${translation}`; }

function resetGame() {
    if (nextQuestionTimeout) clearTimeout(nextQuestionTimeout); 
    clearInterval(timerInterval); clearInterval(panicTimer);
    let gz = document.getElementById('game-zone'); if(gz) gz.innerHTML = initialGameZoneHtml;
    qIndex = 0; currentScore = 0; combo = 0; duelChallengerInfo = null; sessionXpEarned = 0; 
    const modeSelect = document.getElementById('mode-select'); const mode = modeSelect ? modeSelect.value : 'affirmative';
    let pToggle = document.getElementById('panic-toggle-zone'); let qCounter = document.getElementById('q-counter-zone');
    let timerDisp = document.getElementById('timer'); let audioBtn = document.getElementById('audio-listen-btn');

    if (mode === 'lab') {
        if(pToggle) pToggle.style.display = 'none'; if(qCounter) qCounter.style.display = 'none';
        if(timerDisp) timerDisp.style.display = 'none'; if(audioBtn) audioBtn.style.display = 'none';
        updateProfileUI(); initMorphologyLab(); return;
    } else {
        if(pToggle) pToggle.style.setProperty('display', 'block', 'important');
        if(qCounter) qCounter.style.setProperty('display', 'flex', 'important');
        if(timerDisp) timerDisp.style.setProperty('display', 'block', 'important');
        if(audioBtn) audioBtn.style.setProperty('display', 'inline-block', 'important');
    }

    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    isQcmMode = (mode === 'qcm');

    let pool = [];
    if (mode === 'duel') {
        let code = prompt("⚔️ Saisissez la clé d'infrastructure partagée par votre équipier :");
        if (!code) { modeSelect.value = "affirmative"; resetGame(); return; }
        try {
            let decoded = JSON.parse(decodeURIComponent(escape(atob(code)))); duelChallengerInfo = decoded;
            pool = [].concat(...Object.values(questionsData)).filter(q => decoded.qTexts.includes(q.text));
        } catch(e) { alert("Code de maillage corrompu."); modeSelect.value = "affirmative"; resetGame(); return; }
    } else if (mode === 'revenge') {
        pool = [...errorBook]; if(pool.length === 0) { gz.innerHTML = `<p style='padding:20px; font-weight:bold;'>Vos schémas tactiques sont d'une précision absolue ! 0 erreur.</p>`; updateProfileUI(); return; }
    } else if (mode === 'random' || mode === 'qcm' || mode === 'dictation') {
        pool = [].concat(...Object.values(questionsData));
    } else if (mode === 'daily') {
        pool = [].concat(...Object.values(questionsData)).sort(() => (new Date().getDate() % 3) - 1.5);
    } else { pool = [...(questionsData[mode] || [])]; }

    roundPool = [...pool]; currentQuestions = [];
    updateProfileUI(); if (!isPanicActive) startNormalTimer();
    loadQuestion();
}

function initMorphologyLab() {
    let sentElem = document.getElementById('sentence'); let intZone = document.getElementById('interaction-zone');
    if(!sentElem || !intZone) return;
    sentElem.innerHTML = `🔬 <span style="color:var(--accent)">Target Constructor Lab</span> : Assemblez sans faute les composants pour générer le bloc d'intention future exact !`;
    intZone.innerHTML = `
        <select id="lab-pronoun-select" style="margin-bottom:10px;">
            <option value="I">I</option>
            <option value="He/She">He / She</option>
            <option value="They/We">They / We / You</option>
        </select>
        <select id="lab-type-select" style="margin-bottom:10px;">
            <option value="aff">Affirmative (Intention)</option>
            <option value="neg">Negative (Contre-plan contracté)</option>
        </select>
        <select id="lab-verb-select" style="margin-bottom:10px;"></select>
        <input type="text" id="lab-output-input" placeholder="Compilation de la formule résultante..." autocomplete="off">
        <button class="btn-main" onclick="checkLabGoingToStructure()">Compiler le schéma <i class="fas fa-flask"></i></button>
    `;
    
    let selectVerb = document.getElementById('lab-verb-select');
    selectVerb.innerHTML = basePlans.map(v => `<option value="${v.base}">${v.base}</option>`).join('');
    let inputField = document.getElementById('lab-output-input'); if(inputField) inputField.focus();
}

function checkLabGoingToStructure() {
    let pronoun = document.getElementById('lab-pronoun-select').value;
    let type = document.getElementById('lab-type-select').value;
    let verb = document.getElementById('lab-verb-select').value;
    let userInput = document.getElementById('lab-output-input').value.trim().toLowerCase().replace(/’/g, "'");
    let fb = document.getElementById('feedback');
    if(!userInput || !fb) return;

    let correct = ""; let explanation = "";

    if (pronoun === "I") {
        correct = type === "aff" ? `am going to ${verb}` : `am not going to ${verb}`;
        explanation = type === "aff" ? "Accord à la 1ère personne ➔ am + going to + base verbale." : "Négation première personne pleine ➔ am not + going to + base.";
    } else if (pronoun === "He/She") {
        correct = type === "aff" ? `is going to ${verb}` : `isn't going to ${verb}`;
        explanation = type === "aff" ? "Accord 3e personne du singulier ➔ is + going to + base." : "Négation singulière contractée standard ➔ isn't + going to + base.";
    } else {
        correct = type === "aff" ? `are going to ${verb}` : `aren't going to ${verb}`;
        explanation = type === "aff" ? "Accord pluriel ➔ are + going to + base." : "Négation plurielle contractée standard ➔ aren't + going to + base.";
    }

    if (userInput === correct) {
        fb.innerHTML = `<div class="error-highlight" style="border-left-color:var(--primary); background:rgba(0,255,133,0.04);"><span style="color:var(--primary); font-weight:bold; font-family:'Orbitron'; font-size:1.2rem;">🔬 BLOC DE COMMANDE CONFIGURÉ !</span><p style="margin:5px 0; font-size:1.1rem;">Formule : <b style="color:var(--primary); text-transform:uppercase;">${userInput}</b></p><span style="color:#aaa; font-size:13px;">💡 ${explanation}</span></div>`;
        playSound('correct'); triggerConfetti();
    } else {
        fb.innerHTML = `<div class="error-highlight"><span style="color:var(--error); font-weight:bold; font-family:'Orbitron'; font-size:1.2rem;">💥 ABANDON DE PROCESSUS !</span><p style="margin:5px 0; font-size:1.1rem;">Erreur structurelle dans l'assemblage.</p><span style="color:#bbb; font-size:13px;">➔ Attendu : <b>${correct}</b><br>💡 ${explanation}</span></div>`;
        playSound('wrong'); let mainCard = document.querySelector('.container'); if(mainCard) { mainCard.style.animation = "shake 0.4s"; setTimeout(() => mainCard.style.animation = "", 400); }
    }
}

function startNormalTimer() {
    startTime = Date.now();
    timerInterval = setInterval(() => {
        let elapsed = Math.floor((Date.now() - startTime) / 1000);
        let mins = Math.floor(elapsed / 60).toString().padStart(2, '0'); let secs = (elapsed % 60).toString().padStart(2, '0');
        let timerDisp = document.getElementById('timer'); if(timerDisp) timerDisp.innerText = `${mins}:${secs}`;
    }, 1000);
}

function startPanicCountdown() {
    clearInterval(panicTimer); panicTimeLeft = 8;
    const timerDisplay = document.getElementById('timer'); const pBar = document.getElementById('progress');
    if(timerDisplay) { timerDisplay.innerText = "00:08"; timerDisplay.classList.add('panic-text'); }
    if(pBar) pBar.classList.add('panic');
    panicTimer = setInterval(() => {
        panicTimeLeft--; if(timerDisplay) timerDisplay.innerText = `00:0${panicTimeLeft}`; if(pBar) pBar.style.width = `${(panicTimeLeft / 8) * 100}%`;
        if (panicTimeLeft <= 0) { clearInterval(panicTimer); handleCheck(""); }
    }, 1000);
}

function generateQcmOptions(correctAnswer) {
    let fakes = new Set(); fakes.add(correctAnswer);
    let norm = correctAnswer.toLowerCase();
    
    if (norm.startsWith("is ")) {
        fakes.add(norm.replace("is ", "are ")); fakes.add(norm.replace("is going to ", "will ")); fakes.add(norm.replace("is ", "am "));
    } else if (norm.startsWith("are ")) {
        fakes.add(norm.replace("are ", "is ")); fakes.add(norm.replace("are going to ", "will ")); fakes.add(norm.replace("are ", ""));
    } else if (norm.startsWith("isn't ")) {
        fakes.add(norm.replace("isn't ", "aren't ")); fakes.add(norm.replace("isn't going to ", "won't "));
    } else if (norm.startsWith("aren't ")) {
        fakes.add(norm.replace("aren't ", "isn't ")); fakes.add(norm.replace("aren't going to ", "won't "));
    } else if (norm === "is" || norm === "are" || norm === "am") {
        fakes.add("will"); fakes.add("do"); fakes.add("does"); fakes.add("going");
    } else if (norm === "aren't" || norm === "isn't") {
        fakes.add("won't"); fakes.add("don't"); fakes.add("doesn't");
    }

    while(fakes.size < 4) { fakes.add("should " + norm); fakes.add("going to"); }
    return Array.from(fakes).sort(() => Math.random() - 0.5);
}

function loadQuestion() {
    if (qIndex >= 10 || (qIndex > 0 && roundPool.length === 0 && !currentQuestions[qIndex])) { endGame(); return; }
    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    let pBar = document.getElementById('progress'); let timerDisp = document.getElementById('timer');
    if(pBar) pBar.classList.remove('panic'); if(timerDisp) timerDisp.classList.remove('panic-text');
    if (!isPanicActive && pBar) pBar.style.width = `${(qIndex / 10) * 100}%`;
    else if(isPanicActive) startPanicCountdown();
    
    if (!currentQuestions[qIndex]) {
        let matchedQ = getAdaptiveQuestion(roundPool);
        if (!matchedQ) { endGame(); return; }
        currentQuestions.push(matchedQ);
    }
    const q = currentQuestions[qIndex];
    let curQElem = document.getElementById('current-q'); let fbElem = document.getElementById('feedback'); let comboElem = document.getElementById('combo-display');
    if(curQElem) curQElem.innerText = qIndex + 1; if(fbElem) fbElem.innerHTML = "";
    if(comboElem) comboElem.innerText = (combo > 2 && !isExamMode) ? `x${combo >= 5 ? 3 : 2} 🔥` : "";

    const mode = document.getElementById('mode-select').value; displaySentenceWithHints(q, mode === 'dictation');
    if (mode === 'dictation') setTimeout(listenSentence, 400);
    const intZone = document.getElementById('interaction-zone'); if(!intZone) return;

    if (isQcmMode) {
        let options = generateQcmOptions(q.answer); intZone.innerHTML = `<div class="options-grid"></div>`;
        let grid = intZone.querySelector('.options-grid');
        options.forEach(opt => { 
            let btn = document.createElement('button'); btn.innerText = opt; btn.addEventListener('click', () => handleCheck(opt)); grid.appendChild(btn);
        });
    } else {
        intZone.innerHTML = `<input type="text" id="answer-input" placeholder="${mode==='dictation'?'Réalignez l\'énoncé tactique complet...':'Réponse...'}" autocomplete="off"><button class="btn-main" id="btn-validate-text">Vérifier <i class="fas fa-bolt"></i></button>`;
        let inputField = document.getElementById('answer-input'); let valBtn = document.getElementById('btn-validate-text');
        if(valBtn) valBtn.addEventListener('click', () => handleCheck());
        if(inputField) { inputField.focus(); inputField.addEventListener("keypress", (e) => { if(e.key === "Enter") handleCheck(); }); }
    }
}

function handleCheck(qcmValue = null) {
    clearInterval(panicTimer); if (!currentQuestions[qIndex]) return;
    const q = currentQuestions[qIndex]; const fb = document.getElementById('feedback'); const inputField = document.getElementById('answer-input');
    const rawInput = qcmValue !== null ? qcmValue : (inputField ? inputField.value : ""); const mode = document.getElementById('mode-select').value;
    
    let cleanInput = normalize(rawInput); let cleanAnswer = normalize(q.answer);
    if (mode === 'dictation') { cleanInput = cleanPunctuation(normalize(rawInput)); cleanAnswer = cleanPunctuation(normalize(getReconstructedSentence(q))); }
    const oldLvl = calculateCurrentLevel();

    if (cleanInput === cleanAnswer) {
        combo++; currentScore++; let mult = (combo >= 5) ? 3 : (combo >= 3) ? 2 : 1; if (isExamMode) mult = 1; totalXp += (10 * mult); sessionXpEarned += (10 * mult); 
        if(!isExamMode && fb) { fb.innerHTML = `<span style="color:var(--primary); font-weight:bold;">🔥 INSTRUCTION EXÉCUTÉE ! ${mult > 1 ? '(COMBO x'+mult+')' : '(+10 XP)'}</span>`; playSound('correct'); triggerConfetti(); }
        errorBook = errorBook.filter(item => item.text !== q.text);
    } else {
        combo = 0; let catKey = (mode === 'random' || mode === 'qcm' || mode === 'daily' || mode === 'dictation') ? 'affirmative' : mode;
        if(mistakesByCat[catKey] !== undefined) mistakesByCat[catKey]++;
        if(!cleanInput.includes("going") && mode !== "short") mistakesByCat.structure_assembly_errors++;
        if(!isExamMode && fb) {
            let targetAnswer = (mode === 'dictation') ? getReconstructedSentence(q) : q.answer;
            let errorMarkup = isQcmMode ? `Sélection : <span style="color:var(--error)">${rawInput || "Chrono expiré"}</span> ➔ Attendu : <b style="color:var(--primary)">${q.answer}</b>` : getErrorMarkup(rawInput, targetAnswer);
            fb.innerHTML = `<div class="error-highlight">${errorMarkup}</div><div style="color:#aaa; font-size:13px; margin-top:4px;">💡 ${q.rule}</div>`;
            playSound('wrong'); let mainCard = document.querySelector('.container'); if(mainCard) { mainCard.style.animation = "shake 0.4s"; setTimeout(() => mainCard.style.animation = "", 400); }
        } else if(fb) fb.innerHTML = `<span style="color:var(--secondary)">Rapport consigné.</span>`;
        if (!errorBook.some(item => item.text === q.text)) errorBook.push(q);
    }
    localStorage.setItem('gto_xp', totalXp); localStorage.setItem('gto_errors', JSON.stringify(errorBook)); localStorage.setItem('gto_mistakes_cat', JSON.stringify(mistakesByCat));
    const newLvl = calculateCurrentLevel(); if(newLvl > oldLvl && !isExamMode) setTimeout(() => { triggerLevelUp(newLvl); }, 400);
    updateProfileUI(); qIndex++; 
    nextQuestionTimeout = setTimeout(loadQuestion, isExamMode ? 600 : (cleanInput === cleanAnswer ? 1200 : 4500));
}

function updateProfileUI() {
    let currentLvl = calculateCurrentLevel(); let completedModes = getSafeLocalStorage('gto_completed_modes', []);
    let xpInCurrentLvl = totalXp % 500; let currentStreak = localStorage.getItem('gto_streak') || 0;
    let lvlElem = document.getElementById('player-lvl'); if(lvlElem) lvlElem.innerText = `RANG ${currentLvl}`;
    let streakElem = document.getElementById('streak-display'); if(streakElem) streakElem.innerText = `${currentStreak} 🔥`;
    const xpTextElem = document.getElementById('player-xp-text');
    if (xpTextElem) {
        if (completedModes.length < 6) { xpTextElem.innerText = `${totalXp} XP (Bloqué Lvl 1 : Validez ${6 - completedModes.length} schémas tactiques 🔴)`; xpTextElem.style.color = "var(--error)"; }
        else { xpTextElem.innerText = currentLvl === 30 ? `${totalXp} XP (MAX)` : `${xpInCurrentLvl} / 500 XP`; xpTextElem.style.color = "var(--primary)"; }
    }
    syncAvatarDropdown(); syncThemeDropdown(); updateMenuStateAndColors(); renderBadgesAndLeaderboard();
}

function renderBadgesAndLeaderboard() {
    let currentLvl = calculateCurrentLevel(); let totalUnlockedBadges = 0;
    for (let l = 1; l <= 30; l++) { if (currentLvl >= l) totalUnlockedBadges++; if (currentLvl >= l && perfectStreaks >= l) totalUnlockedBadges++; if (currentLvl >= l && gamesPlayed >= l * 2) totalUnlockedBadges++; }
    const bZone = document.getElementById('badges');
    if(bZone) bZone.innerHTML = `<div style="width:100%; margin-bottom:5px; font-weight:bold; color:var(--primary); font-family:'Orbitron'; font-size:0.85rem;">Plans d'opération scellés : ${totalUnlockedBadges} / 90</div><span class="badge-item unlocked">Schéma: Lvl ${currentLvl} 🥉</span><span class="badge-item ${perfectStreaks >= currentLvl ? 'unlocked' : ''}">Planificateur (${perfectStreaks}/${currentLvl}) 🥈</span><span class="badge-item ${gamesPlayed >= currentLvl * 2 ? 'unlocked' : ''}">Architecte (${gamesPlayed}/${currentLvl * 2}) 🥇</span>`;
    let highscores = getSafeLocalStorage('gto_lb', []); const lbZone = document.getElementById('leaderboard');
    if(lbZone) lbZone.innerHTML = highscores.slice(0, 10).map((s, idx) => `<li><span>#${idx+1} ${s.mode}</span><b style="color:var(--primary)">${s.score}/10 (${s.time})</b></li>`).join('') || `<li><span style="opacity:0.5">Aucune signature opérationnelle trouvée.</span></li>`;
}

function renderStats() {
    const container = document.getElementById('stats-container'); if (!container) return;
    let diag = (mistakesByCat.structure_assembly_errors > 4) ? "⚠️ Omission de l'indicateur d'intention 'going to' ! Rappel : n'oubliez pas d'aligner l'auxiliaire BE + going to + la base verbale !" : (mistakesByCat.negative > 4) ? "⚠️ Distorsion sur les contre-plans négatifs. Vérifiez la différence singulier/pluriel : isn't going to vs aren't going to." : (gamesPlayed === 0) ? "Terminal analytique vide. Complétez une opération de maillage !" : "✅ Grille de planification stable. Alignement et agencement syntaxique des clauses parfaits.";
    let xpHistory = getSafeLocalStorage('gto_xp_history', []); let displayHistory = [...xpHistory];
    while(displayHistory.length < 7) displayHistory.unshift(0);
    let maxXp = Math.max(...displayHistory, 100); 
    let chartHtml = `<h3 style="color:white; font-family:'Orbitron'; margin-top:25px; font-size:1rem; border-bottom:1px solid #222230; padding-bottom:6px; letter-spacing:0.5px;">📈 Intensité des calculs opérationnels (7 Cycles)</h3><div style="display:flex; align-items:flex-end; justify-content:space-between; height:100px; background:var(--surface-input); padding:20px 10px 5px 10px; border-radius:14px; border:1px solid #222230; margin-top:12px; gap:6px;">`;
    displayHistory.forEach((xp, idx) => {
        let heightPercent = (xp / maxXp) * 100;
        chartHtml += `<div style="display:flex; flex-direction:column; align-items:center; height:100%; justify-content:flex-end; flex:1;"><span style="font-size:10px; font-family:'Orbitron'; color:var(--primary); margin-bottom:2px; font-weight:700;">${xp}</span><div style="width:100%; height:${heightPercent}%; background:linear-gradient(to top, var(--secondary), var(--primary)); border-radius:4px 4px 0 0; box-shadow: 0 0 8px rgba(0,229,255,0.15); min-height:2px;"></div><span style="font-size:9px; color:#555566; margin-top:3px; font-weight:700;">S${idx+1}</span></div>`;
    });
    chartHtml += `</div>`;
    container.innerHTML = `<div class="rule-card" style="border-color:var(--accent); margin-top:10px;"><h3>🩺 Diagnostic Forensic des Schémas (Prof)</h3><p>${diag}</p></div><div class="stat-line"><span>Erreurs - Profils Affirmatifs</span><span style="color:var(--error)">${mistakesByCat.affirmative}</span></div><div class="stat-line"><span>Erreurs - Profils Négatifs</span><span style="color:var(--error)">${mistakesByCat.negative}</span></div><div class="stat-line"><span>Erreurs - Profils Interrogatifs</span><span style="color:var(--error)">${mistakesByCat.interrogative}</span></div><div class="stat-line"><span>Omissions de l'indicateur 'going to'</span><span style="color:var(--accent)">${mistakesByCat.structure_assembly_errors}</span></div><div class="stat-line"><span>Total de cycles réseau validés</span><span style="color:var(--secondary)">${gamesPlayed}</span></div>${chartHtml}`;
}

function copyScoreToClipboard(textToCopy) { navigator.clipboard.writeText(textToCopy).then(() => { alert("Manifeste d'opération dupliqué avec succès !"); }); }
function checkDailyStreak() { let today = new Date().toDateString(); let lastPlayed = localStorage.getItem('gto_last_played'); let streak = parseInt(localStorage.getItem('gto_streak')) || 0; if (lastPlayed) { if (lastPlayed === today) return; let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1); if (lastPlayed === yesterday.toDateString()) streak++; else streak = 1; } else { streak = 1; } localStorage.setItem('gto_streak', streak); localStorage.setItem('gto_last_played', today); }
function exportSave() { let keys = ['gto_xp', 'gto_errors', 'gto_games', 'gto_perfect', 'gto_mistakes_cat', 'gto_completed_modes', 'gto_streak', 'gto_last_played', 'gto_theme', 'gto_selected_avatar', 'gto_lb', 'gto_xp_history', 'gto_muted']; let data = {}; keys.forEach(k => { data[k] = localStorage.getItem(k); }); let base64Code = btoa(unescape(encodeURIComponent(JSON.stringify(data)))); prompt("Copiez ce code d'exportation d'infrastructure Cloud :", base64Code); }

function importSave() { 
    let code = prompt("Collez le manifeste d'infrastructure externe Cloud :"); if (!code) return; 
    try { 
        let jsonStr = decodeURIComponent(escape(atob(code))); let data = JSON.parse(jsonStr); 
        Object.keys(data).forEach(k => { if (data[k] !== null && data[k] !== undefined) localStorage.setItem(k, data[k]); }); 
        alert("Matrices réseau synchronisées !"); location.reload(); 
    } catch(e) { alert("Code de manifeste invalide."); } 
}

function resetAllStats() { 
    if(confirm("Émonder l'entièreté des dossiers de planification de l'élève ? Cette action est irréversible.")) { 
        let keys = ['gto_xp', 'gto_errors', 'gto_games', 'gto_perfect', 'gto_mistakes_cat', 'gto_completed_modes', 'gto_streak', 'gto_last_played', 'gto_theme', 'gto_selected_avatar', 'gto_lb', 'gto_xp_history', 'gto_muted']; 
        keys.forEach(k => localStorage.removeItem(k)); alert("Profil de sécurité utilisateur nettoyé !"); location.reload(); 
    } 
}

function toggleMute() { isMuted = !isMuted; localStorage.setItem('gto_muted', isMuted); updateAudioButtonUI(); }
function updateAudioButtonUI() { const btn = document.getElementById('audio-toggle-btn'); if (!btn) return; if (isMuted) { btn.innerHTML = `<i class="fas fa-volume-mute" style="color: var(--error);"></i>`; btn.style.borderColor = 'var(--error)'; } else { btn.innerHTML = `<i class="fas fa-volume-up" style="color: var(--primary);"></i>`; btn.style.borderColor = '#2a2a38'; } }

function endGame() {
    if (nextQuestionTimeout) clearTimeout(nextQuestionTimeout); clearInterval(timerInterval); clearInterval(panicTimer);
    let pBar = document.getElementById('progress'); if(pBar) pBar.style.width = "100%";
    let timerDisp = document.getElementById('timer'); const finalTime = timerDisp ? timerDisp.innerText : "00:00";
    const selectElem = document.getElementById('mode-select'); const mode = selectElem ? selectElem.value : 'affirmative';
    let modeName = selectElem ? selectElem.options[selectElem.selectedIndex].text.split('(')[0].trim() : 'Plan';
    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    
    gamesPlayed++; localStorage.setItem('gto_games', gamesPlayed);
    if (currentScore === 10) { perfectStreaks++; localStorage.setItem('gto_perfect', perfectStreaks); if(!isExamMode) triggerEndConfetti(); }
    const oldLvl = calculateCurrentLevel();
    if (mode !== 'revenge' && mode !== 'duel') {
        let done = getSafeLocalStorage('gto_completed_modes', []);
        if (!done.includes(mode)) { done.push(mode); localStorage.setItem('gto_completed_modes', JSON.stringify(done)); }
    }
    checkDailyStreak();
    let xpHistory = getSafeLocalStorage('gto_xp_history', []); xpHistory.push(sessionXpEarned); if (xpHistory.length > 7) xpHistory.shift();
    localStorage.setItem('gto_xp_history', JSON.stringify(xpHistory));

    let highscores = getSafeLocalStorage('gto_lb', []);
    highscores.push({ mode: modeName + (isPanicActive ? " 🚨" : ""), score: currentScore, time: finalTime, timestamp: Date.now() });
    highscores.sort((a, b) => b.score - a.score || a.time.localeCompare(b.time)); localStorage.setItem('gto_lb', JSON.stringify(highscores));
    const newLvl = calculateCurrentLevel(); if(newLvl > oldLvl && !isExamMode) setTimeout(() => { triggerLevelUp(newLvl); }, 400);
    
    let diagMsg = mistakesByCat.structure_assembly_errors > 3 ? "Axe:OmissionGoingTo" : mistakesByCat.negative > 3 ? "Axe:AuxiliairesBe" : "Stable";
    let shareText = `[BE GOING TO TACTICAL MASTERY] EXAM:${isExamMode?'OUI':'NON'} | Grade Planificateur Lvl:${newLvl} | Schéma: ${modeName} | Convergence: ${currentScore}/10 | Horloge Réseau: ${finalTime} | Profil:${diagMsg} | Clé: GTO-${totalXp}X`;
    let duelCode = btoa(unescape(encodeURIComponent(JSON.stringify({ challenger: localStorage.getItem('gto_selected_avatar') || "📋", score: currentScore, time: finalTime, qTexts: currentQuestions.map(q => q.text) }))));

    let gz = document.getElementById('game-zone');
    if(gz) {
        let endHtml = ``;
        if (mode === 'duel' && duelChallengerInfo) {
            let isWinner = (currentScore > duelChallengerInfo.score) || (currentScore === duelChallengerInfo.score && finalTime <= duelChallengerInfo.time);
            endHtml += `<h2 style="color:${isWinner?'var(--primary)':'var(--error)'}; font-family:'Orbitron'; margin-top:20px;">⚔️ PROTOCOLE STRATÉGIQUE ALLIGNÉ ! 🎉</h2><p style="font-size:1.15rem;">Votre signature : <b>${currentScore}/10</b> (${finalTime})</p><p style="font-size:1.15rem; color:#888;">Adversaire ${duelChallengerInfo.challenger} : <b>${duelChallengerInfo.score}/10</b> (${duelChallengerInfo.time})</p>`;
        } else {
            endHtml += `<h2 style="color:var(--primary); font-family:'Orbitron'; margin-top:20px;">🎮 ${isExamMode ? 'EXAMEN TACTIQUE SÉCURISÉ' : 'CONVERGENCE'} TERMINÉE !</h2><p style="font-size:1.2rem;">Schémas d'opérations validés : <b style="color:var(--primary)">${currentScore} / 10</b></p><p>Vitesse réseau : <b style="color:var(--secondary)">${finalTime}</b></p>`;
        }
        endHtml += `<button class="btn-main" id="btn-restart-game">AMORCER UNE AUTRE OPÉRATION</button><button class="btn-main btn-share" style="background:#1c1a24; border-color:var(--accent); color:var(--accent);" onclick="copyScoreToClipboard('${duelCode}')"><i class="fas fa-hand-fist"></i> RECRUTER UN DUEL BINAIRE (Ami)</button><button class="btn-main btn-share" onclick="copyScoreToClipboard('${shareText}')"><i class="fas fa-copy"></i> COPIER LA SIGNATURE ÉVALUATEUR (Prof)</button>`;
        gz.innerHTML = endHtml; let rBtn = document.getElementById('btn-restart-game'); if(rBtn) rBtn.addEventListener('click', () => resetGame());
    }
    updateProfileUI();
}

updateAudioButtonUI();
resetGame();