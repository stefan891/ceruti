// --- 1. FILE: database.js (Class Definition) ---
class DatabaseManager {
    constructor(auth, db, appId, collection) {
        this.auth = auth;
        this.db = db;
        this.appId = appId;
        this.collection = collection;
        this.userId = null;
    }

    async init() {
        try {
            if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                await this.auth.signInWithCustomToken(__initial_auth_token);
            } else {
                await this.auth.signInAnonymously();
            }
            this.auth.onAuthStateChanged(user => {
                if(user) { this.userId = user.uid; this.listenForFolders(); }
            });
        } catch(e) { console.error("Auth Error", e); }
    }

    async saveFolder(name, images) {
        if(!this.userId) throw new Error("Not authenticated");
        // Compress images here ideally
        const compressedImages = {};
        for(const [key, val] of Object.entries(images)) {
            compressedImages[key] = await this._compressImage(val);
        }

        await this.db.collection('artifacts').doc(this.appId).collection('public').doc('data')
            .collection(this.collection).add({
                name: name,
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                images: compressedImages
            });
    }

    listenForFolders(callback) {
        this.db.collection('artifacts').doc(this.appId).collection('public').doc('data')
            .collection(this.collection).orderBy('timestamp', 'desc').limit(20)
            .onSnapshot(snapshot => {
                if(this.onUpdate) this.onUpdate(snapshot);
            });
    }

    _compressImage(base64Str) {
        return new Promise(resolve => {
            const img = new Image();
            img.src = base64Str;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const scale = 600 / img.width;
                if(scale >= 1) { resolve(base64Str); return; }
                canvas.width = 600;
                canvas.height = img.height * scale;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            };
            img.onerror = () => resolve(base64Str);
        });
    }
}