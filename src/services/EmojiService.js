const fs = require('fs');
const path = require('path');

const FALLBACK_UNICODE = {
    add_create: '➕',
    arrow_left: '◀️',
    arrow_right: '▶️',
    auto_delete: '🧹',
    automod_shield: '🛡️',
    backup_auto: '🔄',
    backup_auto_on: '🔄',
    backup_manual: '💾',
    border_frame: '🖼️',
    bypass_active: '✅',
    bypass_inactive: '⬜',
    channel_icon: '#️⃣',
    color_palette: '🎨',
    config_logs: '📋',
    copy_duplicate: '📋',
    delete_trash: '🗑️',
    duration_clock: '⏱️',
    edit_pencil: '✏️',
    embed_card: '🪪',
    example_preview: '👁️',
    ignored_channels: '🚫',
    image_picture: '🖼️',
    included_list: '📑',
    load_setup: '📥',
    loading_spinner: '⏳',
    logs_disabled: '🔕',
    logs_enabled: '🔔',
    max_limit: '🔢',
    message_chat: '💬',
    module_disabled: '🔴',
    module_enabled: '🟢',
    move_down: '⬇️',
    move_left: '⬅️',
    move_right: '➡️',
    move_up: '⬆️',
    page_first: '⏮️',
    page_last: '⏭️',
    page_next: '▶️',
    page_prev: '◀️',
    permission_disabled: '🔓',
    permission_enabled: '🔒',
    permission_lock: '🔐',
    prefix_tag: '🏷️',
    react_active: '✅',
    react_inactive: '⬜',
    remove_minus: '➖',
    rename_tag: '🏷️',
    reset_action: '♻️',
    return_back: '↩️',
    role_badge: '🎭',
    row_next: '➡️',
    sanction_active: '✅',
    sanction_inactive: '⬜',
    search_info: '🔍',
    send_paperplane: '📨',
    settings_gear: '⚙️',
    shape_rounded: '🔵',
    slash_command: '⚡',
    state_disabled: '🔴',
    state_enabled: '🟢',
    text_edit: '📝',
    thread_channel: '🧵',
    timer_interval: '⏲️',
    user_independent: '👤',
    variable_brackets: '🔣',
    voice_channel: '🔊',
    webhook_hook: '🪝',
};

class EmojiService {
    constructor() {
        this.rootDir = path.resolve(__dirname, '../..');
        this.emojisDir = path.join(this.rootDir, 'assets/emojis');
        this.manifestPath = path.join(this.emojisDir, 'manifest.json');
        this.configPath = path.join(this.rootDir, 'config/emojis.json');
        this.manifest = {};
        this.mapping = {};
        this.reload();
    }

    reload() {
        try {
            if (fs.existsSync(this.manifestPath)) {
                this.manifest = JSON.parse(fs.readFileSync(this.manifestPath, 'utf8'));
            }
        } catch (error) {
            console.error('[Emoji] Failed to parse assets/emojis/manifest.json:', error.message);
            this.manifest = {};
        }

        try {
            if (fs.existsSync(this.configPath)) {
                this.mapping = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
            }
        } catch (error) {
            console.error('[Emoji] Failed to parse config/emojis.json:', error.message);
            this.mapping = {};
        }
    }

    resolve(name) {
        const customId = this.mapping[name];
        if (customId && /^\d{17,20}$/.test(customId)) {
            return customId;
        }
        return FALLBACK_UNICODE[name] || '❔';
    }

    toComponent(name) {
        const customId = this.mapping[name];
        if (customId && /^\d{17,20}$/.test(customId)) {
            return { id: customId };
        }
        return { name: FALLBACK_UNICODE[name] || '❔' };
    }

    async syncFromDatabase(db) {
        if (!db) return;
        try {
            const stored = await db.get('BOT_EMOJIS');
            if (stored && typeof stored === 'object') {
                for (const name of Object.keys(this.manifest)) {
                    if (stored[name] && /^\d{17,20}$/.test(stored[name])) {
                        this.mapping[name] = stored[name];
                    }
                }
                this._writeConfigFile();
            }
        } catch (error) {
            console.error('[Emoji] Failed to sync emoji mapping from database:', error.message);
        }
    }

    async saveMapping(updates, db = null) {
        this.mapping = { ...this.mapping, ...updates };
        this._writeConfigFile();

        if (db) {
            try {
                await db.set('BOT_EMOJIS', this.mapping);
            } catch (error) {
                console.error('[Emoji] Failed to save emoji mapping to database:', error.message);
            }
        }
    }

    _writeConfigFile() {
        fs.writeFileSync(this.configPath, JSON.stringify(this.mapping, null, 2) + '\n', 'utf8');
    }

    async uploadToGuild(guild, db = null) {
        await guild.emojis.fetch();

        const entries = Object.entries(this.manifest);
        const updates = {};
        const errors = [];
        let uploaded = 0;
        let skipped = 0;
        let failed = 0;

        for (const [name, file] of entries) {
            const currentMappedId = this.mapping[name];

            const existing = (currentMappedId ? guild.emojis.cache.get(currentMappedId) : null)
                || guild.emojis.cache.find((e) => e.name === name);

            if (existing) {
                updates[name] = existing.id;
                skipped++;
                continue;
            }

            const filePath = path.join(this.emojisDir, file);
            if (!fs.existsSync(filePath)) {
                failed++;
                errors.push(`Missing file: ${file}`);
                continue;
            }

            try {
                const created = await guild.emojis.create({
                    attachment: filePath,
                    name,
                    reason: 'UwUhq custom emoji setup',
                });
                updates[name] = created.id;
                uploaded++;
            } catch (error) {
                failed++;
                const msg = error?.rawError?.message || error?.message || 'Upload failed';
                if (!errors.includes(msg)) errors.push(msg);
            }
        }

        if (Object.keys(updates).length > 0) {
            await this.saveMapping(updates, db);
        }

        return { total: entries.length, uploaded, skipped, failed, errors };
    }

    async uploadToApplication(client, db = null) {
        const { REST } = require('discord.js');
        const token = process.env.DISCORD_TOKEN || client.config?.token;
        const rest = new REST({ version: '10' }).setToken(token);
        const appId = client.user.id;
        const emojiRoute = `/applications/${appId}/emojis`;

        const existingRes = await rest.get(emojiRoute);
        const existingList = existingRes?.items || [];

        const entries = Object.entries(this.manifest);
        const updates = {};
        const errors = [];
        let uploaded = 0;
        let skipped = 0;
        let failed = 0;

        for (const [name, file] of entries) {
            const currentMappedId = this.mapping[name];

            const existing = existingList.find((e) => e.id === currentMappedId || e.name === name);
            if (existing) {
                updates[name] = existing.id;
                skipped++;
                continue;
            }

            const filePath = path.join(this.emojisDir, file);
            if (!fs.existsSync(filePath)) {
                failed++;
                errors.push(`Missing file: ${file}`);
                continue;
            }

            try {
                const mime = file.endsWith('.gif') ? 'image/gif' : 'image/png';
                const base64 = fs.readFileSync(filePath).toString('base64');
                const created = await rest.post(emojiRoute, {
                    body: {
                        name,
                        image: `data:${mime};base64,${base64}`,
                    },
                });
                updates[name] = created.id;
                uploaded++;
            } catch (error) {
                failed++;
                const msg = error?.rawError?.message || error?.message || 'Upload failed';
                if (!errors.includes(msg)) errors.push(msg);
            }
        }

        if (Object.keys(updates).length > 0) {
            await this.saveMapping(updates, db);
        }

        return { total: entries.length, uploaded, skipped, failed, errors };
    }
}

const emojiService = new EmojiService();
emojiService.EmojiService = EmojiService;

module.exports = emojiService;
