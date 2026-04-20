/**
 * Quantum Calc - High-End Scientific Calculator Logic
 * Includes: Math.js engine, History, Memory, Graphing, Voice, and Units.
 */

class CalculatorApp {
    constructor() {
        this.currentExpr = '0';
        this.memory = 0;
        this.history = JSON.parse(localStorage.getItem('calc_history')) || [];
        this.isScientific = false;
        this.isVoiceActive = false;
        this.theme = localStorage.getItem('calc_theme') || 'dark';
        
        // DOM Elements
        this.mainDisplay = document.getElementById('main-display');
        this.prevDisplay = document.getElementById('prev-display');
        this.livePreview = document.getElementById('live-preview');
        this.historyContent = document.getElementById('history-content');
        this.memIndicator = document.getElementById('mem-indicator');
        this.clickSound = document.getElementById('click-sound');
        
        this.init();
    }

    init() {
        this.updateTheme();
        this.renderHistory();
        this.updateUnits();
        this.initVoice();
        this.addKeyboardSupport();
    }

    // --- Core Math Operations ---
    input(char) {
        this.playSound();
        const isOperator = ['+', '-', '*', '/', '%', '.', ')'].includes(char);
        
        if ((this.currentExpr.toString().trim() === '0' || this.currentExpr === '') && !isOperator) {
            this.currentExpr = char;
        } else {
            // Prevent multiple dots in a number
            if (char === '.') {
                const parts = this.currentExpr.split(/[+\-*/%()]/);
                const lastPart = parts[parts.length - 1];
                if (lastPart && lastPart.includes('.')) return;
            }
            this.currentExpr += char;
        }
        this.updateUI();
    }

    backspace() {
        this.playSound();
        if (this.currentExpr.length <= 1) {
            this.currentExpr = '0';
        } else {
            this.currentExpr = this.currentExpr.slice(0, -1);
        }
        this.updateUI();
    }

    clearAll() {
        this.playSound();
        this.currentExpr = '0';
        this.prevDisplay.innerText = '';
        this.updateUI();
    }

    evaluateExpr() {
        try {
            const result = math.evaluate(this.currentExpr);
            const formattedResult = math.format(result, { precision: 10 });
            
            // Add to history
            this.addToHistory(this.currentExpr, formattedResult);
            
            this.prevDisplay.innerText = this.currentExpr + ' =';
            this.currentExpr = formattedResult.toString();
            this.updateUI();
        } catch (err) {
            this.mainDisplay.classList.add('error');
            setTimeout(() => this.mainDisplay.classList.remove('error'), 500);
        }
    }

    updateUI() {
        this.mainDisplay.innerText = this.currentExpr;
        
        // Live Preview calculation
        try {
            if (this.currentExpr.length > 0 && this.currentExpr !== '0') {
                const result = math.evaluate(this.currentExpr);
                this.livePreview.innerText = math.format(result, { precision: 6 });
            } else {
                this.livePreview.innerText = '';
            }
        } catch {
            this.livePreview.innerText = '';
        }
    }

    // --- Memory Operations ---
    memOp(type) {
        this.playSound();
        try {
            const currentVal = parseFloat(math.evaluate(this.currentExpr));
            switch (type) {
                case 'M+': this.memory += currentVal; break;
                case 'M-': this.memory -= currentVal; break;
                case 'MR': this.input(this.memory.toString()); break;
                case 'MC': this.memory = 0; break;
            }
            this.memIndicator.innerText = this.memory !== 0 ? 'M' : '';
        } catch (e) {}
    }

    // --- History ---
    addToHistory(expr, result) {
        this.history.unshift({ expr, result, date: new Date().toLocaleTimeString() });
        if (this.history.length > 20) this.history.pop();
        localStorage.setItem('calc_history', JSON.stringify(this.history));
        this.renderHistory();
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyContent.innerHTML = '<p class="empty-msg">No calculations yet</p>';
            return;
        }
        this.historyContent.innerHTML = this.history.map(item => `
            <div class="history-item" onclick="app.loadHistory('${item.expr}')">
                <div style="font-size: 0.8rem; color: var(--text-muted)">${item.date}</div>
                <div style="font-weight: 500">${item.expr}</div>
                <div style="color: var(--accent)">= ${item.result}</div>
            </div>
        `).join('');
    }

    loadHistory(expr) {
        this.currentExpr = expr;
        this.updateUI();
        this.switchTab('calc');
    }

    clearHistory() {
        this.history = [];
        localStorage.setItem('calc_history', JSON.stringify(this.history));
        this.renderHistory();
    }

    // --- UI Helpers ---
    switchTab(tab) {
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        
        document.getElementById(`${tab}-tab`).classList.add('active');
        const navIndex = { 'calc': 0, 'history': 1, 'converter': 2, 'age': 3 }[tab];
        if (navIndex !== undefined) {
            document.querySelectorAll('.nav-item')[navIndex].classList.add('active');
        }
    }

    toggleScientific() {
        this.isScientific = !this.isScientific;
        const numpad = document.getElementById('numpad');
        const modeText = document.getElementById('mode-text');
        
        if (this.isScientific) {
            numpad.classList.remove('basic-mode');
            numpad.classList.add('scientific-mode');
            modeText.innerText = 'Scientific Mode';
        } else {
            numpad.classList.remove('scientific-mode');
            numpad.classList.add('basic-mode');
            modeText.innerText = 'Basic Mode';
        }
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        this.updateTheme();
    }

    updateTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        localStorage.setItem('calc_theme', this.theme);
        const themeIcon = document.getElementById('theme-icon');
        themeIcon.setAttribute('data-lucide', this.theme === 'dark' ? 'sun' : 'moon');
        lucide.createIcons();
    }

    playSound() {
        this.clickSound.currentTime = 0;
        this.clickSound.play().catch(() => {});
    }

    copyResult() {
        navigator.clipboard.writeText(this.mainDisplay.innerText);
        const icon = document.querySelector('.btn-copy i');
        icon.setAttribute('data-lucide', 'check');
        lucide.createIcons();
        setTimeout(() => {
            icon.setAttribute('data-lucide', 'copy');
            lucide.createIcons();
        }, 2000);
    }

    // --- Voice Recognition ---
    initVoice() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            document.getElementById('voice-btn').style.display = 'none';
            return;
        }
        
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        this.recognition.onresult = (event) => {
            const command = event.results[0][0].transcript.toLowerCase();
            this.handleVoiceCommand(command);
            this.toggleVoice(false);
        };

        this.recognition.onend = () => this.toggleVoice(false);
    }

    toggleVoice(forceState) {
        this.isVoiceActive = forceState !== undefined ? forceState : !this.isVoiceActive;
        const btn = document.getElementById('voice-btn');
        if (this.isVoiceActive) {
            btn.classList.add('active');
            this.recognition.start();
        } else {
            btn.classList.remove('active');
            try { this.recognition.stop(); } catch(e) {}
        }
    }

    handleVoiceCommand(text) {
        console.log("Voice Command:", text);
        if (text.includes('clear')) this.clearAll();
        else if (text.includes('equal') || text.includes('calculate')) this.evaluateExpr();
        else {
            // Map words to symbols
            const map = { 'plus': '+', 'minus': '-', 'times': '*', 'divided': '/', 'point': '.' };
            let processed = text;
            Object.keys(map).forEach(word => processed = processed.replace(new RegExp(word, 'g'), map[word]));
            processed = processed.replace(/[^0-9+\-*/().^%]/g, '');
            if (processed) this.input(processed);
        }
    }

    // --- Graphing ---
    plotGraph() {
        const expr = document.getElementById('graph-expr').value || this.currentExpr;
        const ctx = document.getElementById('graph-canvas').getContext('2d');
        
        const xValues = [];
        const yValues = [];
        for (let x = -10; x <= 10; x += 0.5) {
            try {
                const scope = { x: x };
                const y = math.evaluate(expr, scope);
                xValues.push(x);
                yValues.push(y);
            } catch (e) {}
        }

        if (this.chart) this.chart.destroy();
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: xValues,
                datasets: [{
                    label: `f(x) = ${expr}`,
                    data: yValues,
                    borderColor: '#6366f1',
                    borderWidth: 2,
                    tension: 0.4,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }
                },
                plugins: { legend: { labels: { color: '#f8fafc' } } }
            }
        });
    }

    // --- Converter ---
    updateUnits() {
        const type = document.getElementById('unit-type').value;
        const fromSelect = document.getElementById('unit-from');
        const toSelect = document.getElementById('unit-to');
        
        const units = {
            length: ['meter', 'centimeter', 'inch', 'feet', 'mile'],
            weight: ['kilogram', 'gram', 'pound', 'ounce'],
            temp: ['celsius', 'fahrenheit', 'kelvin'],
            currency: ['USD', 'EUR', 'GBP', 'INR', 'JPY']
        };
        
        fromSelect.innerHTML = units[type].map(u => `<option value="${u}">${u}</option>`).join('');
        toSelect.innerHTML = units[type].map(u => `<option value="${u}">${u}</option>`).join('');
        this.convertUnits();
    }

    async convertUnits() {
        const type = document.getElementById('unit-type').value;
        const val = parseFloat(document.getElementById('unit-from-val').value);
        const from = document.getElementById('unit-from').value;
        const to = document.getElementById('unit-to').value;
        const display = document.getElementById('unit-to-val');

        if (isNaN(val)) return;

        if (type === 'currency') {
            display.value = "Loading...";
            try {
                const res = await fetch(`https://open.er-api.com/v6/latest/${from}`);
                const data = await res.json();
                const rate = data.rates[to];
                display.value = (val * rate).toFixed(2);
            } catch (e) { display.value = "Error"; }
        } else {
            try {
                // Use math.evaluate for unit conversion as it handles offsets (temperature) better
                const result = math.evaluate(`${val} ${from} to ${to}`);
                // math.evaluate returns a Unit object for these expressions
                display.value = math.format(result.toNumber(to), { precision: 6 });
            } catch (e) {
                try {
                    // Fallback to unit API
                    const result = math.unit(val, from).to(to);
                    display.value = math.format(result.toNumber(to), { precision: 6 });
                } catch (e2) {
                    display.value = "Error";
                }
            }
        }
    }

    // --- Age Calculator ---
    calculateAge() {
        const dobVal = document.getElementById('dob-input').value;
        if (!dobVal) return;

        const dob = new Date(dobVal);
        const now = new Date();

        let years = now.getFullYear() - dob.getFullYear();
        let months = now.getMonth() - dob.getMonth();
        let days = now.getDate() - dob.getDate();

        if (days < 0) {
            months--;
            days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
        }
        if (months < 0) {
            years--;
            months += 12;
        }

        document.getElementById('age-years').innerText = years;
        document.getElementById('age-months').innerText = months;
        document.getElementById('age-days').innerText = days;

        // Next Birthday
        let nextBday = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
        if (nextBday < now) {
            nextBday.setFullYear(now.getFullYear() + 1);
        }
        const diff = nextBday - now;
        const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
        document.getElementById('next-birthday').innerText = `${daysLeft} days`;
    }

    // --- Keyboard ---
    addKeyboardSupport() {
        window.addEventListener('keydown', (e) => {
            if (e.key >= '0' && e.key <= '9') this.input(e.key);
            if ('+-*/%().'.includes(e.key)) this.input(e.key);
            if (e.key === 'Enter') { e.preventDefault(); this.evaluateExpr(); }
            if (e.key === 'Backspace') this.backspace();
            if (e.key === 'Escape') this.clearAll();
        });
    }
}

// Global functions for HTML access
const app = new CalculatorApp();
window.input = (char) => app.input(char);
window.evaluateExpr = () => app.evaluateExpr();
window.clearAll = () => app.clearAll();
window.backspace = () => app.backspace();
window.memOp = (op) => app.memOp(op);
window.toggleScientific = () => app.toggleScientific();
window.toggleTheme = () => app.toggleTheme();
window.toggleVoice = () => app.toggleVoice();
window.switchTab = (tab) => app.switchTab(tab);
window.updateUnits = () => app.updateUnits();
window.convertUnits = () => app.convertUnits();
window.copyResult = () => app.copyResult();
window.openGraph = () => { document.getElementById('graph-modal').classList.add('active'); app.plotGraph(); };
window.closeGraph = () => document.getElementById('graph-modal').classList.remove('active');
window.plotGraph = () => app.plotGraph();
window.clearHistory = () => app.clearHistory();
