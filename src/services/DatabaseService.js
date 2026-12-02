const fs = require('fs');
const path = require('path');

class DatabaseService {

    constructor(filePath) {
        this.filePath = path.resolve(filePath);
        this.store = new Map();
        this._initialize();
    }

    _initialize() {
        const dir = path.dirname(this.filePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        if (!fs.existsSync(this.filePath)) {
            fs.writeFileSync(this.filePath, '{}', 'utf8');
            return;
        }

        try {
            const raw = fs.readFileSync(this.filePath, 'utf8').trim();
            if (!raw) return;
            const parsed = JSON.parse(raw);
            for (const [key, value] of Object.entries(parsed)) {
                this.store.set(key, value);
            }
        } catch (error) {
            console.error(`[Database] Failed to parse database file (${this.filePath}):`, error.message);
        }
    }

    _persist() {
        const serialized = JSON.stringify(Object.fromEntries(this.store.entries()), null, 2);
        fs.writeFileSync(this.filePath, serialized, 'utf8');
    }

    async get(key) {
        return this.store.has(key) ? this.store.get(key) : null;
    }

    async set(key, value) {
        this.store.set(key, value);
        this._persist();
        return value;
    }

    async has(key) {
        return this.store.has(key);
    }

    async delete(key) {
        const deleted = this.store.delete(key);
        if (deleted) this._persist();
        return deleted;
    }

    async all() {
        return Array.from(this.store.entries()).map(([id, data]) => ({ id, data }));
    }
}

module.exports = DatabaseService;
