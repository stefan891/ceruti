class SideBySideViewer {
    constructor(slotIds) {
        this.slots = slotIds.map(id => document.getElementById(id));
        this.images = this.slots.map(el => el.querySelector('img'));
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.isDragging = false;
        this.lastX = 0;
        this.lastY = 0;

        this._bindEvents();
    }

    _bindEvents() {
        this.slots.forEach(slot => {
            slot.addEventListener('wheel', (e) => this._zoom(e), {passive: false});
            slot.addEventListener('mousedown', (e) => this._start(e));
            slot.addEventListener('touchstart', (e) => this._start(e), {passive: false});
            slot.addEventListener('dblclick', () => this.reset());
        });
        window.addEventListener('mousemove', (e) => this._move(e));
        window.addEventListener('touchmove', (e) => this._move(e), {passive: false});
        window.addEventListener('mouseup', () => this.isDragging = false);
        window.addEventListener('touchend', () => this.isDragging = false);
    }

    _zoom(e) {
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = Math.exp((e.deltaY < 0 ? 1 : -1) * 0.1);
        const newZoom = Math.max(1, Math.min(10, this.zoom * factor));
        const wx = (mx - this.panX) / this.zoom;
        const wy = (my - this.panY) / this.zoom;

        this.panX = mx - wx * newZoom;
        this.panY = my - wy * newZoom;
        this.zoom = newZoom;
        if(this.zoom === 1) { this.panX=0; this.panY=0; }
        this.update();
    }

    _start(e) {
        if(e.cancelable) e.preventDefault();
        this.isDragging = true;
        this.lastX = e.touches ? e.touches[0].clientX : e.clientX;
        this.lastY = e.touches ? e.touches[0].clientY : e.clientY;
    }

    _move(e) {
        if(!this.isDragging) return;
        if(e.cancelable) e.preventDefault();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        this.panX += cx - this.lastX;
        this.panY += cy - this.lastY;
        this.lastX = cx;
        this.lastY = cy;
        this.update();
    }

    reset() {
        this.zoom = 1; this.panX = 0; this.panY = 0;
        this.update();
    }

    update() {
        const transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
        this.images.forEach(img => img.style.transform = transform);
    }

    updateLayout(visibleArray) {
        const count = visibleArray.filter(Boolean).length;
        this.slots.forEach((slot, i) => slot.classList.toggle('hidden', !visibleArray[i]));
        const container = document.getElementById('view-grid');
        container.className = "hidden grid gap-2 h-full"; // reset
        if (count > 0) container.classList.remove('hidden');
        if (count === 1) container.classList.add('grid-cols-1');
        else if (count === 2) container.classList.add('grid-cols-2');
        else if (count === 3) container.classList.add('grid-cols-3');
    }
}