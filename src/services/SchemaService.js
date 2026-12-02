const LocaleService = require('./LocaleService');

const DISCORD_TO_BOT_LOCALE = {
    'en-US': 'EN', 'en-GB': 'EN', 'en-IN': 'EN',
    'ru': 'RU',
    'es-ES': 'ES', 'es-419': 'ES', 'es-MX': 'ES',
    'fr': 'FR',
    'de': 'DE',
    'ja': 'JA',
    'zh-CN': 'ZH', 'zh-TW': 'ZH',
    'ar': 'AR',
    'pt-BR': 'PT', 'pt-PT': 'PT',
    'it': 'IT',
};

async function serializeGuildChannels(guild) {
    if (!guild.channels?.cache) return [];

    const results = await Promise.all(
        guild.channels.cache.map(async (channel) => {
            try {
                const fetched = await guild.channels.fetch(channel.id);
                const permissions = fetched.permissionOverwrites?.cache.map((perm) => ({
                    ...perm.toJSON(),
                    permission: perm.toJSON().permission,
                })) || [];

                return {
                    parentId: fetched.parentId || null,
                    parent: fetched.type === 4,
                    id: fetched.id,
                    name: fetched.name,
                    type: fetched.type,
                    user_limit: fetched.userLimit || null,
                    permissions,
                    position: fetched.rawPosition || 0,
                    topic: fetched.topic || null,
                    guildID: guild.id,
                };
            } catch (error) {
                console.error(`[Schema] Failed to process channel ${channel.id}:`, error.message);
                return null;
            }
        })
    );

    return results.filter(Boolean);
}

async function serializeGuildRoles(guild) {
    if (!guild.roles?.cache) return [];

    const results = await Promise.all(
        guild.roles.cache.map(async (role) => {
            try {
                const fetched = await guild.roles.fetch(role.id);
                return {
                    id: fetched.id,
                    name: fetched.name,
                    color: fetched.color,
                    hoist: fetched.hoist,
                    position: fetched.position,
                    permissions: fetched.permissions.toArray(),
                    managed: fetched.managed,
                    mentionable: fetched.mentionable,
                    guildID: guild.id,
                };
            } catch (error) {
                console.error(`[Schema] Failed to process role ${role.id}:`, error.message);
                return null;
            }
        })
    );

    return results.filter(Boolean);
}

async function buildDefaultGuildSchema(client, guild) {
    const [channels, roles] = await Promise.all([
        serializeGuildChannels(guild),
        serializeGuildRoles(guild),
    ]);

    const permissions = Object.fromEntries(
        client.globalCommand.map((command) => [
            command.name,
            {
                state: true,
                permission: false,
                context: command.context,
                type: command.category,
                perm: command.perm,
                bypass: {
                    independent: [],
                    role: [],
                    authorized: command.perm,
                    actions: ['ownerlist', 'whitelist', 'independent', 'role'],
                },
            },
        ])
    );

    return {
        createdAt: Date.now(),
        color: 3092790,
        prefix: '!',
        reply: true,
        messages: {
            permission: false,
            response: { current: 'SEND', actions: ['REPLY', 'SEND'] },
            style: { current: 'MESSAGE', actions: ['MESSAGE', 'EMBED'] },
        },
        lang: {
            current: DISCORD_TO_BOT_LOCALE[guild.preferredLocale] || 'EN',
            available: ['EN', 'RU', 'ES', 'FR', 'DE', 'JA', 'ZH', 'AR', 'PT', 'IT'],
        },
        permission: permissions,
        role: roles,
        channel: channels,
        category: String,
        warn: [],
        temp: [],
        image: [],
        embed: [],
        button: [],
        config: {
            permissions: {
                authorized: [],
                actions: ['OWNERLIST', 'WHITELIST'],
            },
        },
        blacklistrank: [],
        blacklist: [],
        whitelist: [],
        ownerlist: [],
        tracker: {
            messages: [],
            invites: [],
            inviter: [],
            voice: [],
        },
        join: {
            webhook: false,
            state: false,
            role: null,
            delete: { timeout: 10000, state: false },
            message: {
                image: null,
                embed: null,
                content: null,
                type: 'CONTENT',
                actions: ['CONTENT', 'IMAGE', 'EMBED'],
            },
            send: {
                channel: null,
                type: 'CHANNEL',
                threadName: '{MemberName}',
                actions: ['THREAD', 'CHANNEL'],
            },
        },
        leave: {
            state: false,
            image: String,
            embed: String,
            type: 'CHANNEL',
            channel: String,
        },
        antiraid: {
            antibot: {
                actions: ['NONE', 'BAN', 'KICK'], react: 'KICK', destined: 'BOT',
                state: false, duration: 604800000, permission: { state: false, list: ['ManageGuild'] }, type: 'KICK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiguildupdate: {
                state: false, duration: 604800000, permission: { state: false, list: ['ManageGuild'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiroleupdate: {
                actions: ['NONE', 'RESTORE'], react: 'RESTORE', destined: 'ROLE',
                state: false, duration: 86400000, permission: { state: false, list: ['ManageRoles'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiroledelete: {
                react: 'CREATE', destined: 'ROLE', raids: false,
                state: false, duration: 86400000, permission: { state: false, list: ['ManageRoles'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antirolecreate: {
                actions: ['NONE', 'DELETE'], react: 'DELETE', destined: 'ROLE',
                state: false, duration: 86400000, permission: { state: false, list: ['ManageRoles'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antichannelupdate: {
                react: 'RESTORE', destined: 'CHANNEL',
                state: false, duration: 86400000, permission: { state: false, list: ['ManageChannels'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antichanneldelete: {
                react: 'CREATE', destined: 'CHANNEL', raids: false,
                state: false, duration: 86400000, permission: { state: false, list: ['ManageChannels'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antichannelcreate: {
                react: 'DELETE', destined: 'CHANNEL',
                state: false, duration: 86400000, permission: { state: false, list: ['ManageChannels'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antithreaddelete: {
                state: false, duration: 86400000, permission: { state: false, list: ['ManageThreads', 'CreatePublicThreads'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antithreadcreate: {
                state: false, duration: 86400000, permission: { state: false, list: ['ManageThreads', 'CreatePublicThreads'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antitimeout: {
                actions: ['NONE', 'UNTIMEOUT'], react: 'UNTIMEOUT', destined: 'TARGET',
                state: false, duration: 7200000, permission: { state: false, list: ['ModerateMembers'] }, type: 'DERANK', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antikick: {
                state: false, duration: 7200000, permission: { state: false, list: ['KickMembers'] }, type: 'DERANK', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiban: {
                actions: ['NONE', 'UNBAN'], react: 'UNBAN', destined: 'TARGET',
                state: false, duration: 7200000, permission: { state: false, list: ['BanMembers'] }, type: 'DERANK', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiunban: {
                actions: ['NONE', 'BAN'], react: 'BAN', destined: 'TARGET',
                state: false, duration: 7200000, permission: { state: false, list: ['BanMembers'] }, type: 'DERANK', record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antideco: {
                state: false, duration: 600000, permission: { state: false, list: ['MoveMembers'] }, type: 'WARN', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antimove: {
                actions: ['NONE', 'MOVE'], react: 'MOVE', destined: 'TARGET',
                state: false, duration: 600000, permission: { state: false, list: ['MoveMembers'] }, type: 'WARN', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antideafen: {
                actions: ['NONE', 'UNDEAFEN'], react: 'UNDEAFEN', destined: 'TARGET',
                state: false, duration: 600000, permission: { state: false, list: ['DeafenMembers'] }, type: 'WARN', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antimute: {
                actions: ['NONE', 'UNMUTE'], react: 'UNMUTE', destined: 'TARGET',
                state: false, duration: 600000, permission: { state: false, list: ['MuteMembers'] }, type: 'WARN', time: 600000, count: 5, record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiwebhookupdate: {
                actions: ['NONE', 'CLONE', 'DELETE'], react: 'CLONE', destined: 'CHANNEL',
                state: false, duration: 604800000, permission: { state: false, list: ['ManageWebhooks'] }, type: 'DERANK', record: [],
                bypass: { authorized: [], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'DERANK'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiroleadd: {
                actions: ['NONE', 'REMOVE'], react: 'REMOVE', destined: 'ROLE',
                state: false, duration: 7200000, permission: { state: false, list: ['ManageRoles'] }, type: 'DERANK', record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antiroleremove: {
                actions: ['NONE', 'ADD'], react: 'ADD', destined: 'ROLE',
                state: false, duration: 7200000, permission: { state: false, list: ['ManageRoles'] }, type: 'DERANK', record: [],
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antilink: {
                actions: ['NONE', 'DELETE'], react: 'DELETE', destined: 'MESSAGE',
                state: false, duration: 600000, type: 'TIMEOUT', ignored: [], automod: { state: false, automodId: String },
                bypass: { authorized: ['OWNERLIST', 'WHITELIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                link: { noauthorized: ['DISCORD', 'OTHER', 'IMAGE'], independent: [], actions: ['DISCORD', 'OTHER', 'IMAGE'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
            antispam: {
                actions: ['NONE', 'DELETE'], react: 'DELETE', destined: 'MESSAGE',
                state: false, duration: 600000, type: 'TIMEOUT', time: 3000, count: 3, record: [], ignored: [], automod: { state: false, automodId: String },
                bypass: { authorized: ['OWNERLIST'], independent: [], actions: ['OWNERLIST', 'WHITELIST', 'INDEPENDENT'] },
                sanctions: ['NONE', 'BAN', 'KICK', 'TIMEOUT', 'DERANK', 'WARN'], log: { state: false, channel: String }, message: { state: false, content: String },
            },
        },
    };
}

class SchemaService {

    constructor(localeService = new LocaleService()) {
        this.locale = localeService;
        this.guild = {
            get: async (client, guild) => client.db.get(`${client.user.id}_${guild.id}`),
            reset: async (client, guild) => {
                const defaultData = await buildDefaultGuildSchema(client, guild);
                await client.db.set(`${client.user.id}_${guild.id}`, defaultData);
            },
            update: async (client, guild, data) => client.db.set(`${client.user.id}_${guild.id}`, data),
            config: async (client, guild) => {
                const defaultData = await buildDefaultGuildSchema(client, guild);
                const existing = await client.db.get(`${client.user.id}_${guild.id}`);

                if (!existing) {
                    await client.db.set(`${client.user.id}_${guild.id}`, defaultData);
                    return true;
                }

                const migrateGuild = async () => {
                    const db = await client.schema.guild.get(client, guild);
                    let changed = false;

                    if (db.createdAt === undefined) {
                        db.createdAt = Date.now();
                        changed = true;
                    }

                    if (db?.join?.state === undefined) {
                        db.join = defaultData.join;
                        changed = true;
                    }

                    if (changed) {
                        await client.schema.guild.update(client, guild, db);
                    }
                };

                await migrateGuild();
                return false;
            },
        };
    }

    path() {
        return this.locale.getDictionary();
    }
}

module.exports = {
    SchemaService,
    serializeGuildChannels,
    serializeGuildRoles,
};
