const { readdirSync, statSync } = require('fs');
const path = require('path');

function collectJsFiles(dir) {
    const files = [];
    for (const entry of readdirSync(dir)) {
        const fullPath = path.join(dir, entry);
        if (statSync(fullPath).isDirectory()) {
            files.push(...collectJsFiles(fullPath));
        } else if (entry.endsWith('.js')) {
            files.push(fullPath);
        }
    }
    return files;
}

class EventRegistry {

    constructor(client) {
        this.client = client;
    }

    registerFile(filePath) {
        const eventModule = require(filePath);
        const eventName = path.basename(filePath, '.js');

        if (eventModule && typeof eventModule.run === 'function') {
            try {
                this.client.on(eventName, eventModule.run.bind(null, this.client));
            } catch (error) {
                this.client.error.display(error);
            }
        } else {
            console.error(`[EVENT] => Event "${eventName}" is missing a valid 'run' handler.`.red);
        }
    }

    loadAll(directories) {
        for (const dir of directories) {
            const files = collectJsFiles(dir);
            files.forEach((file) => this.registerFile(file));
        }
    }
}

module.exports = { EventRegistry, collectJsFiles };
