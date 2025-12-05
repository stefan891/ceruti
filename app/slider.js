class SliderViewer {
    constructor(containerId, handleId, leftLayerId) {
        this.container = document.getElementById(containerId);
        this.handle = document.getElementById(handleId);
        this.leftLayer = document.getElementById(leftLayerId);
        this.position = 50;
        this.isDragging = false;

        this._bindEvents();
    }

    _bindEvents() {
        this.container.addEventListener('mousedown', (e) => this._start(e));
        this.container.addEventListener('touchstart', (e) => this._start(e), {passive: false});
        window.addEventListener('mousemove', (e) => this._move(e));
        window.addEventListener('touchmove', (e) => this._move(e), {passive: false});
        window.addEventListener('mouseup', () => this.isDragging = false);
        window.addEventListener('touchend', () => this.isDragging = false);
    }

    _start(e) {
        if(e.cancelable) e.preventDefault();
        this.isDragging = true;
    }

    _move(e) {
        if(!this.isDragging) return;
        if(e.cancelable) e.preventDefault();
        const rect = this.container.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        this.position = (x / rect.width) * 100;
        this.update();
    }

    update() {
        this.leftLayer.style.clipPath = `inset(0 ${100 - this.position}% 0 0)`;
        this.handle.style.left = `${this.position}%`;
    }
}