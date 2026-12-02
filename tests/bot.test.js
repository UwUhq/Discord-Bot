const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const DatabaseService = require('../src/services/DatabaseService');
const LocaleService = require('../src/services/LocaleService');
const emojiService = require('../src/services/EmojiService');
const { EmojiService } = emojiService;

const ROOT = path.resolve(__dirname, '..');

function walk(dir, ext) {
    const out = [];
    for (const entry of fs.readdirSync(dir)) {
        if (entry === '.git' || entry === 'node_modules') continue;
        const full = path.join(dir, entry);
        if (fs.statSync(full).isDirectory()) out.push(...walk(full, ext));
        else if (full.endsWith(ext)) out.push(full);
    }
    return out;
}

test('all JavaScript files pass syntax validation', () => {
    const jsFiles = walk(ROOT, '.js');
    assert.ok(jsFiles.length > 0);
    for (const file of jsFiles) {
        execFileSync('node', ['-c', file]);
    }
});

test('all JSON files are valid', () => {
    const jsonFiles = walk(ROOT, '.json');
    assert.ok(jsonFiles.length > 0);
    for (const file of jsonFiles) {
        JSON.parse(fs.readFileSync(file, 'utf8'));
    }
});

test('DatabaseService persists and queries entries', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uwuhq-db-'));
    try {
        const dbPath = path.join(tmpDir, 'db.json');
        const db = new DatabaseService(dbPath);
        await db.set('guild_1', { prefix: '!' });
        assert.equal(await db.has('guild_1'), true);
        assert.deepEqual(await db.get('guild_1'), { prefix: '!' });
        assert.equal((await db.all()).length, 1);

        const reloaded = new DatabaseService(dbPath);
        assert.deepEqual(await reloaded.get('guild_1'), { prefix: '!' });

        assert.equal(await reloaded.delete('guild_1'), true);
        assert.equal(await reloaded.has('guild_1'), false);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});

test('LocaleService loads all 10 languages and resolves all static paths', () => {
    const locale = new LocaleService();
    const langs = locale.getSupportedLanguages();
    assert.equal(langs.length, 10);
    assert.ok(locale.t('EN', 'nonereason').length > 0);
    assert.ok(locale.t('FR', 'nonereason').length > 0);

    const dict = locale.getDictionary();
    const jsFiles = walk(path.join(ROOT, 'src'), '.js');
    const staticPathRe = /client\.schema\.path\(\)((?:\.[a-zA-Z0-9_]+)+)/g;
    const missing = [];

    for (const file of jsFiles) {
        const content = fs.readFileSync(file, 'utf8');
        let match;
        while ((match = staticPathRe.exec(content)) !== null) {
            const chain = match[1].slice(1).split('.');
            let cur = dict;
            for (const seg of chain) {
                if (cur && typeof cur === 'object' && seg in cur) {
                    cur = cur[seg];
                } else {
                    missing.push(`${path.relative(ROOT, file)}: ${chain.join('.')}`);
                    break;
                }
            }
        }
    }

    assert.deepEqual(missing, []);
});

test('EmojiService uploads, deduplicates, persists, and resolves semantic names', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uwuhq-emoji-'));
    try {
        const svc = new EmojiService();
        svc.configPath = path.join(tmpDir, 'emojis.json');
        svc.mapping = {};
        const db = new DatabaseService(path.join(tmpDir, 'db.json'));

        const names = Object.keys(svc.manifest);
        assert.equal(names.length, 67);
        for (const name of names) {
            assert.match(name, /^[a-z0-9_]{2,32}$/);
            assert.ok(fs.existsSync(path.join(svc.emojisDir, svc.manifest[name])));
        }

        const sampleName = names[0];
        assert.deepEqual(svc.toComponent(sampleName), { name: svc.resolve(sampleName) });

        let seq = 700000000000000001n;
        const cache = new Map();
        const mockGuild = {
            emojis: {
                cache: {
                    get: (id) => cache.get(id),
                    find: (fn) => [...cache.values()].find(fn),
                },
                fetch: async () => cache,
                create: async ({ attachment, name }) => {
                    assert.ok(fs.existsSync(attachment));
                    const id = String(seq++);
                    const record = { id, name };
                    cache.set(id, record);
                    return record;
                },
            },
        };

        const firstRun = await svc.uploadToGuild(mockGuild, db);
        assert.equal(firstRun.uploaded, 67);
        assert.equal(firstRun.skipped, 0);
        assert.equal(firstRun.failed, 0);

        const secondRun = await svc.uploadToGuild(mockGuild, db);
        assert.equal(secondRun.uploaded, 0);
        assert.equal(secondRun.skipped, 67);

        const mappedId = svc.resolve(sampleName);
        assert.match(mappedId, /^\d{17,20}$/);
        assert.deepEqual(svc.toComponent(sampleName), { id: mappedId });

        const freshSvc = new EmojiService();
        freshSvc.configPath = path.join(tmpDir, 'emojis-copy.json');
        freshSvc.mapping = {};
        await freshSvc.syncFromDatabase(db);
        assert.equal(freshSvc.resolve(sampleName), mappedId);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});
