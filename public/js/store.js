// ================================================
// Global State Store - Physics LMS
// ================================================

class Store {
    constructor() {
        this.state = {
            user: null,           // Firebase auth user
            userProfile: null,    // Firestore user doc
            role: null,           // 'admin' | 'instructor' | 'student'
            selectedBatch: null,  // A/L Year: '2026' | '2027' | '2028'
            sidebarCollapsed: false,
            loading: true,
        };
        this.listeners = {};
    }

    get(key) {
        return this.state[key];
    }

    set(key, value) {
        this.state[key] = value;
        this.notify(key, value);
    }

    on(key, callback) {
        if (!this.listeners[key]) this.listeners[key] = [];
        this.listeners[key].push(callback);
        return () => {
            this.listeners[key] = this.listeners[key].filter(cb => cb !== callback);
        };
    }

    notify(key, value) {
        if (this.listeners[key]) {
            this.listeners[key].forEach(cb => cb(value));
        }
    }

    reset() {
        this.state.user = null;
        this.state.userProfile = null;
        this.state.role = null;
        this.state.selectedBatch = null;
    }
}

export const store = new Store();
