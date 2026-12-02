const fs = require('fs');
const path = require('path');

const SUPPORTED_LANGUAGES = ['EN', 'RU', 'ES', 'FR', 'DE', 'JA', 'ZH', 'AR', 'PT', 'IT'];

class LocaleService {

    constructor(localesDir = path.resolve(__dirname, '../../locales')) {
        this.localesDir = localesDir;
        this.bundles = {};
        this.meta = {};
        this.dictionary = {};
        this.reload();
    }

    reload() {
        this.bundles = {};
        for (const lang of SUPPORTED_LANGUAGES) {
            const filePath = path.join(this.localesDir, `${lang.toLowerCase()}.json`);
            if (!fs.existsSync(filePath)) continue;
            try {
                this.bundles[lang] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            } catch (error) {
                console.error(`[Locale] Failed to parse ${filePath}:`, error.message);
                this.bundles[lang] = {};
            }
        }

        const metaPath = path.join(this.localesDir, 'meta.json');
        if (fs.existsSync(metaPath)) {
            try {
                this.meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
            } catch (error) {
                console.error(`[Locale] Failed to parse ${metaPath}:`, error.message);
                this.meta = {};
            }
        }

        this.dictionary = this._buildMergedDictionary();
    }

    getSupportedLanguages() {
        return [...SUPPORTED_LANGUAGES];
    }

    getDictionary() {
        return this.dictionary;
    }

    t(lang, keyPath, replacements = {}) {
        const bundle = this.bundles[lang] || this.bundles.EN || {};
        let current = bundle;

        for (const segment of keyPath.split('.')) {
            if (current && typeof current === 'object' && segment in current) {
                current = current[segment];
            } else {
                return keyPath;
            }
        }

        let text = typeof current === 'object' && current !== null && '_text' in current
            ? current._text
            : current;

        if (typeof text !== 'string') return keyPath;

        for (const [placeholder, value] of Object.entries(replacements)) {
            text = text.replace(new RegExp(`<${placeholder}>`, 'g'), String(value));
        }

        return text;
    }

    _buildMergedDictionary() {
        const merged = {};

        for (const lang of SUPPORTED_LANGUAGES) {
            const bundle = this.bundles[lang];
            if (bundle) {
                this._mergeLangBundle(merged, bundle, lang);
            }
        }

        this._deepMergeMeta(merged, this.meta);
        return merged;
    }

    _mergeLangBundle(target, source, lang) {
        for (const [key, value] of Object.entries(source)) {
            if (key === '_text') {
                target[lang] = value;
                continue;
            }

            if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
                if (!target[key] || typeof target[key] !== 'object') {
                    target[key] = {};
                }
                this._mergeLangBundle(target[key], value, lang);
            } else {
                if (!target[key] || typeof target[key] !== 'object') {
                    target[key] = {};
                }
                target[key][lang] = value;
            }
        }
    }

    _deepMergeMeta(target, metaSource) {
        for (const [key, value] of Object.entries(metaSource)) {
            if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
                if (!target[key] || typeof target[key] !== 'object') {
                    target[key] = {};
                }
                this._deepMergeMeta(target[key], value);
            } else {
                target[key] = value;
            }
        }
    }
}

module.exports = LocaleService;
