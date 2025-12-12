const timersGrid = document.getElementById('timersGrid');

// Configuration for the 6 timers with unique themes
const TIMERS_CONFIG = [
    { id: 1, theme: '#3b82f6' }, // Blue
    { id: 2, theme: '#10b981' }, // Emerald
    { id: 3, theme: '#8b5cf6' }, // Violet
    { id: 4, theme: '#f59e0b' }, // Amber
    { id: 5, theme: '#ec4899' }, // Pink
    { id: 6, theme: '#06b6d4' }  // Cyan
];

class Timer {
    constructor(config) {
        this.id = config.id;
        this.theme = config.theme;
        this.element = null;
        this.durationHours = 12; // Default
        this.startTime = null;
        this.interval = null;
        this.isOvertime = false;

        // Restore state or defaults
        this.loadState();

        // Build UI
        this.render();

        // Start ticking
        this.startTicker();
    }

    loadState() {
        const storedStart = localStorage.getItem(`timer_${this.id}_start`);
        const storedDuration = localStorage.getItem(`timer_${this.id}_duration`);

        if (storedStart) {
            this.startTime = parseInt(storedStart, 10);
        } else {
            this.startTime = Date.now();
            localStorage.setItem(`timer_${this.id}_start`, this.startTime);
        }

        if (storedDuration) {
            this.durationHours = parseInt(storedDuration, 10);
        } else {
            // Default to 12h if new
            this.durationHours = 12;
            localStorage.setItem(`timer_${this.id}_duration`, this.durationHours);
        }
    }

    getDurationMs() {
        return this.durationHours * 60 * 60 * 1000;
        // For testing/debugging, you can uncomment:
        // return this.durationHours * 5 * 1000; // 5 seconds per hour unit
    }

    reset() {
        this.startTime = Date.now();
        localStorage.setItem(`timer_${this.id}_start`, this.startTime);
        this.isOvertime = false;
        this.updateUI();
    }

    setDuration(hours) {
        this.durationHours = hours;
        localStorage.setItem(`timer_${this.id}_duration`, this.durationHours);

        // When changing duration, do we reset? 
        // User logic: "cuando un boton ... cambirara ... la barra cambiara a el tiempo seleccionado"
        // Usually safer to NOT reset start time, but just adjust the target.
        // If we want to reset on duration change, we would call this.reset().
        // For now, let's keep the current elapsed time but apply new limit.
        this.updateUI();
    }

    render() {
        const wrapper = document.createElement('div');
        wrapper.className = 'timer-container-wrapper';
        wrapper.style.setProperty('--theme-primary', this.theme);
        wrapper.style.setProperty('--theme-glow', `${this.theme}66`); // 40% opacity hex

        wrapper.innerHTML = `
            <div class="big-number" style="color: ${this.theme}">${this.id}</div>
            <div class="timer-card" id="card-${this.id}">
                <div class="card-header">
                    <div class="duration-controls">
                        <button class="duration-btn ${this.durationHours === 8 ? 'active' : ''}" data-hours="8">8H</button>
                        <button class="duration-btn ${this.durationHours === 12 ? 'active' : ''}" data-hours="12">12H</button>
                        <button class="duration-btn ${this.durationHours === 24 ? 'active' : ''}" data-hours="24">24H</button>
                    </div>
                    <h2 class="title" id="title-${this.id}">Contando ${this.durationHours} Horas</h2>
                </div>
                
                <div class="time-display" id="display-${this.id}">00:00:00</div>
                <div class="status-message" id="status-${this.id}">En tiempo</div>

                <div class="progress-container">
                    <div class="progress-bar-wrapper">
                        <div class="progress-bar" id="bar-${this.id}" style="width: 100%"></div>
                    </div>
                </div>

                <button class="reset-btn" id="reset-${this.id}">Reiniciar</button>
            </div>
        `;

        // Bind events
        const buttons = wrapper.querySelectorAll('.duration-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const hours = parseInt(e.target.dataset.hours, 10);
                this.setDuration(hours);

                // Update visuals for buttons
                buttons.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        wrapper.querySelector(`#reset-${this.id}`).addEventListener('click', () => {
            this.reset();
        });

        this.element = wrapper;
        timersGrid.appendChild(wrapper);
    }

    startTicker() {
        this.updateUI(); // Run once immediately
        this.interval = setInterval(() => this.updateUI(), 1000);
    }

    updateUI() {
        const now = Date.now();
        const elapsed = now - this.startTime;
        const totalMs = this.getDurationMs();

        // Update Title
        const titleEl = this.element.querySelector(`#title-${this.id}`);
        titleEl.textContent = `Contando ${this.durationHours} Horas`;

        // Update Time Display
        const displayEl = this.element.querySelector(`#display-${this.id}`);
        displayEl.textContent = this.formatTime(elapsed);

        // Update Progress & Status
        const barEl = this.element.querySelector(`#bar-${this.id}`);
        const statusEl = this.element.querySelector(`#status-${this.id}`);
        const cardEl = this.element.querySelector(`#card-${this.id}`);

        if (elapsed >= totalMs) {
            // Overtime
            if (!this.isOvertime) {
                this.isOvertime = true;
                cardEl.classList.add('overtime');
                statusEl.textContent = '¡TIEMPO EXCEDIDO!';
                statusEl.style.color = '#ef4444';
            }
            // Bar goes to 0 or full red? 
            // User request earlier: "cambiara a el tiempo seleccionado"
            // Let's make it 0 width or maybe full width red.
            // Previous code did 0. Let's stick to 0 for "empty/done".
            barEl.style.width = '0%';
        } else {
            // Normal operation
            if (this.isOvertime) {
                this.isOvertime = false;
                cardEl.classList.remove('overtime');
                statusEl.textContent = 'En tiempo';
                statusEl.style.color = '';
            }
            const percentage = 100 - ((elapsed / totalMs) * 100);
            barEl.style.width = `${Math.max(0, percentage)}%`;
        }
    }

    formatTime(ms) {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return [
            hours.toString().padStart(2, '0'),
            minutes.toString().padStart(2, '0'),
            seconds.toString().padStart(2, '0')
        ].join(':');
    }
}

// Initialize all timers
document.addEventListener('DOMContentLoaded', () => {
    TIMERS_CONFIG.forEach(config => new Timer(config));
});
