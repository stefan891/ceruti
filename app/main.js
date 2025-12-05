class App {
    constructor() {
        firebase.initializeApp(CONFIG.firebase);
        this.dbManager = new DatabaseManager(firebase.auth(), firebase.firestore(), CONFIG.appId, CONFIG.collection);
        this.sliderViewer = new SliderViewer('interaction-area', 'handle-x', 'layer-left-clipped');
        this.sideViewer = new SideBySideViewer(['grid-slot-1', 'grid-slot-2', 'grid-slot-3']);

        this.images = {
            1: "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?q=80&w=1000&auto=format&fit=crop",
            2: "https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?q=80&w=1000&auto=format&fit=crop",
            3: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=1000&auto=format&fit=crop"
        };

        this.viewMode = 'slider';
        this.adminMode = false;
        this.init();
    }

    async init() {
        // UI Bindings
        document.getElementById('btn-view-slider').onclick = () => this.switchView('slider');
        document.getElementById('btn-view-grid').onclick = () => this.switchView('grid');
        document.getElementById('btn-admin-toggle').onclick = () => this.toggleAdmin();
        document.getElementById('btn-save-folder').onclick = () => this.saveSet();

        document.getElementById('select-left').onchange = (e) => this.refreshImages();
        document.getElementById('select-right').onchange = (e) => this.refreshImages();

        const gridChecks = ['chk-grid-1', 'chk-grid-2', 'chk-grid-3'];
        gridChecks.forEach(id => document.getElementById(id).onchange = () => this.refreshGrid());

        // Database Events
        this.dbManager.onUpdate = (snap) => this.renderFolderList(snap);
        await this.dbManager.init();

        this.refreshImages();
        this.refreshGrid();
        lucide.createIcons();
    }

    // --- Business Logic ---

    switchView(mode) {
        this.viewMode = mode;
        const isSlider = mode === 'slider';
        document.getElementById('view-slider').classList.toggle('hidden', !isSlider);
        document.getElementById('view-grid').classList.toggle('hidden', isSlider);
        document.getElementById('controls-slider').classList.toggle('hidden', !isSlider);
        document.getElementById('controls-grid').classList.toggle('hidden', isSlider);
        if(!isSlider) document.getElementById('controls-grid').classList.add('flex');

        const container = document.getElementById('main-container');
        container.classList.toggle('aspect-video', isSlider);
        container.classList.toggle('h-auto', !isSlider);
        if(!isSlider) container.style.minHeight = "400px";

        this.sideViewer.reset();
        if(!isSlider) this.refreshGrid();
    }

    refreshImages() {
        const leftId = document.getElementById('select-left').value;
        const rightId = document.getElementById('select-right').value;

        document.getElementById('img-left-slider').src = this.images[leftId];
        document.getElementById('img-right-slider').src = this.images[rightId];

        document.getElementById('img-grid-1').src = this.images[1];
        document.getElementById('img-grid-2').src = this.images[2];
        document.getElementById('img-grid-3').src = this.images[3];

        document.getElementById('thumb-1').src = this.images[1];
        document.getElementById('thumb-2').src = this.images[2];
        document.getElementById('thumb-3').src = this.images[3];
    }

    refreshGrid() {
        const visible = [
            document.getElementById('chk-grid-1').checked,
            document.getElementById('chk-grid-2').checked,
            document.getElementById('chk-grid-3').checked
        ];
        if(this.viewMode === 'grid') this.sideViewer.updateLayout(visible);
    }

    toggleAdmin() {
        this.adminMode = !this.adminMode;
        const body = document.getElementById('body-app');
        const btn = document.getElementById('btn-admin-toggle');
        if(this.adminMode) {
            body.classList.remove('admin-locked');
            btn.innerHTML = `<i data-lucide="unlock" class="w-4 h-4 text-teal-400"></i>`;
            this.showStatus("Creator Mode Unlocked", "info");
        } else {
            body.classList.add('admin-locked');
            btn.innerHTML = `<i data-lucide="lock" class="w-4 h-4"></i>`;
        }
        lucide.createIcons();
    }

    renderFolderList(snapshot) {
        const list = document.getElementById('folder-list');
        list.innerHTML = "";
        if(snapshot.empty) { list.innerHTML = `<div class="text-slate-500 text-center text-xs">No sets.</div>`; return; }

        snapshot.forEach(doc => {
            const data = doc.data();
            const el = document.createElement('div');
            el.className = "flex justify-between items-center bg-slate-700/50 hover:bg-slate-700 p-2 rounded cursor-pointer transition-colors group mb-1";
            el.innerHTML = `
                        <div class="flex items-center gap-3 overflow-hidden">
                             <div class="w-8 h-8 bg-slate-800 rounded overflow-hidden flex-shrink-0 border border-slate-600">
                                <img src="${data.images[1]}" class="w-full h-full object-cover">
                             </div>
                            <div class="flex flex-col">
                                <span class="text-sm text-slate-200 truncate font-medium group-hover:text-teal-300 transition-colors">${data.name}</span>
                                <span class="text-[10px] text-slate-500">ID: ...${doc.id.slice(-4)}</span>
                            </div>
                        </div>
                        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-500"></i>`;
            el.onclick = () => {
                this.images = data.images;
                this.refreshImages();
                this.showStatus(`Loaded: ${data.name}`, "success");
            };
            list.appendChild(el);
        });
        lucide.createIcons();
    }

    async saveSet() {
        const name = document.getElementById('new-folder-name').value;
        if(!name) return this.showStatus("Enter name", "error");
        this.showStatus("Saving...", "info");
        try {
            await this.dbManager.saveFolder(name, this.images);
            this.showStatus("Saved!", "success");
            document.getElementById('new-folder-name').value = "";
        } catch(e) { this.showStatus("Save Error", "error"); }
    }

    handleFileSelect(e, slot) {
        const file = e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            this.images[slot] = evt.target.result;
            this.refreshImages();
            e.target.value = '';
        };
        reader.readAsDataURL(file);
    }

    // (Kept AI simple for brevity, logic remains same as previous versions)
    async aiGenerate(slot) {
        if(!CONFIG.apiKey) return this.showStatus("No API Key", "error");
        const prompt = document.getElementById('gen-prompt').value;
        if(!prompt) return this.showStatus("Enter prompt", "error");
        this.showStatus("Generating...", "info");
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:predict?key=${CONFIG.apiKey}`, {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1 } })
            });
            const d = await res.json();
            this.images[slot] = `data:image/png;base64,${d.predictions[0].bytesBase64Encoded}`;
            this.refreshImages();
            this.showStatus("Generated!", "success");
        } catch(e) { this.showStatus("Gen Error", "error"); }
    }

    showStatus(msg, type) {
        const box = document.getElementById('status-box');
        const icon = document.getElementById('status-icon');
        document.getElementById('status-text').textContent = msg;
        box.className = `mb-6 px-4 py-3 rounded-lg flex items-center gap-2 max-w-4xl w-full text-sm ${type==='error'?'bg-red-900/50 border border-red-500 text-red-200':'bg-teal-900/50 border border-teal-500 text-teal-200'}`;
        icon.setAttribute('data-lucide', type==='error'?'alert-circle':'check-circle');
        box.classList.remove('hidden');
        lucide.createIcons();
        setTimeout(() => box.classList.add('hidden'), 3000);
    }
}