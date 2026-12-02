const fs = require('fs');
const path = require('path');
const appRoot = require('app-root-path');

class VersionService {
    constructor() {
        this.changelogPath = path.resolve(appRoot.path, 'config/changelog.json');
    }

    incrementVersion(currentVersion, type) {
        const parts = (currentVersion || '1.0.0.0').split('.').map(Number);
        switch (type) {
            case 'major':
                parts[0] += 1;
                parts[1] = 0;
                parts[2] = 0;
                parts[3] = 0;
                break;
            case 'minor':
                parts[1] += 1;
                parts[2] = 0;
                parts[3] = 0;
                break;
            case 'patch':
                parts[2] += 1;
                parts[3] = 0;
                break;
            case 'build':
                parts[3] += 1;
                break;
            default:
                break;
        }
        return parts.join('.');
    }

    update() {
        fs.readFile(this.changelogPath, 'utf8', (readErr, data) => {
            if (readErr) {
                console.error('[Version] Failed to read changelog.json:', readErr.message);
                return;
            }

            const entries = JSON.parse(data);
            const now = Date.now();
            let previousVersion = null;

            for (const entry of entries) {
                if (!entry.version) {
                    const bumpType = ['major', 'minor', 'patch'].includes(entry.type) ? entry.type : 'build';
                    entry.version = this.incrementVersion(previousVersion, bumpType);
                }
                if (!entry.date) {
                    entry.date = now;
                }
                previousVersion = entry.version;
            }

            fs.writeFile(this.changelogPath, JSON.stringify(entries, null, 2), (writeErr) => {
                if (writeErr) {
                    console.error('[Version] Failed to save changelog.json:', writeErr.message);
                }
            });
        });
    }

    path() {
        try {
            return JSON.parse(fs.readFileSync(this.changelogPath, 'utf8'));
        } catch (error) {
            console.error('[Version] Failed to parse changelog.json:', error.message);
            return {};
        }
    }
}

module.exports = VersionService;
