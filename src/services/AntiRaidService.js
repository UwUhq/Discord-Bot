const emojiService = require('./EmojiService');
const { serializeGuildChannels, serializeGuildRoles } = require('./SchemaService');

class AntiRaidService {
    constructor() {
        this.message = {

            link: async (client, message) => {
                const data = await client.schema.guild.get(client, message.guild);
                const linkPattern = /https?:\/\/[^\s]+/g;
                const imagePattern = /https?:\/\/.*\.(jpeg|jpg|gif|png|webp|bmp|svg)$/i;
                const invitePattern = /(https:\/\/)?(www\.)?(discord\.gg|discord\.me|discordapp\.com\/invite|discord\.com\/invite)\/([a-z0-9-.]+)?/i;
                const discordImagePattern = /https?:\/\/cdn\.discordapp\.com\/attachments\/[0-9]+\/[0-9]+\/[a-zA-Z0-9]+\.(jpeg|jpg|gif|png|webp|bmp|svg)/g;

                const blocked = data.antiraid.antilink.link?.noauthorized || [];

                if (blocked.includes('IMAGE') && (imagePattern.test(message.content) || discordImagePattern.test(message.content))) {
                    return true;
                }
                if (blocked.includes('DISCORD') && invitePattern.test(message.content)) {
                    return true;
                }
                if (blocked.includes('OTHER') && linkPattern.test(message.content)) {
                    return true;
                }
                return false;
            },
        };

        this.register = {
            permission: async (client, guild) => {
                const data = await client.schema.guild.get(client, guild);
                data.permission = Object.fromEntries(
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
                await client.schema.guild.update(client, guild, data);
            },

            channel: async (client, guild) => {
                const data = await client.schema.guild.get(client, guild);
                if (data.antiraid.antichanneldelete?.raids) return;
                data.channels = await serializeGuildChannels(guild);
                await client.schema.guild.update(client, guild, data);
            },

            role: async (client, guild) => {
                const data = await client.schema.guild.get(client, guild);
                if (data.antiraid.antiroledelete?.raids) return;
                data.roles = await serializeGuildRoles(guild);
                await client.schema.guild.update(client, guild, data);
            },

            invite: async (client, guild) => {
                const data = await client.schema.guild.get(client, guild);
                const inviteList = await guild.invites.fetch();

                data.tracker.invites = inviteList.map((inv) => ({
                    code: inv.code,
                    inviter: inv.inviter?.id,
                    channel: inv.channel?.id,
                    createdAt: inv.createdTimestamp,
                    maxUses: inv.maxUses || '',
                    uses: inv.uses || 0,
                    temporary: inv.temporary,
                }));

                await client.schema.guild.update(client, guild, data);
            },
        };

        this.raid = {
            state: async (client, guild, moduleName) => {
                const data = await client.schema.guild.get(client, guild);
                data.antiraid[moduleName].raids = !data.antiraid[moduleName].raids;
                await client.schema.guild.update(client, guild, data);
            },
            default: async (client, guild) => {
                const data = await client.schema.guild.get(client, guild);
                if (data.antiraid && typeof data.antiraid === 'object') {
                    for (const mod in data.antiraid) {
                        if (data.antiraid[mod] && Object.prototype.hasOwnProperty.call(data.antiraid[mod], 'raids')) {
                            data.antiraid[mod].raids = false;
                        }
                    }
                }
                await client.schema.guild.update(client, guild, data);
            },
        };
    }

    async log(client, guild, logEntry) {
        const data = await client.schema.guild.get(client, guild);
        const lang = data.lang.current;
        const dict = client.schema.path();

        const expire = logEntry?.expireAt
            ? `\n\`⌛\`${dict.command.administrator.action.expireAt[lang].replace(
                '<expire>',
                `${new Date(logEntry.expireAt) < new Date() ? '~~' : ''}<t:${Math.floor(new Date(logEntry.expireAt).getTime() / 1000)}:d>${new Date(logEntry.expireAt) < new Date() ? '~~' : ''} ${new Date(logEntry.expireAt) < new Date() ? '~~' : ''}<t:${Math.floor(new Date(logEntry.expireAt).getTime() / 1000)}:T>${new Date(logEntry.expireAt) < new Date() ? '~~' : ''}`
            )}`
            : '';

        const duration = logEntry?.sanction === 'TIMEOUT'
            ? `(${dict.command.administrator.panel.embeds.fields.value.duration[lang]}: ${await client.build.formatTime(data.antiraid[logEntry?.module].duration, client, data.lang)})`
            : '';

        const author = logEntry?.author !== undefined ? await client.users.fetch(logEntry.author).catch(() => null) : '';
        const target = logEntry?.target !== undefined ? await client.users.fetch(logEntry.target).catch(() => null) : '';
        const bot = logEntry?.bot !== undefined ? await client.users.fetch(logEntry.bot).catch(() => null) : '';

        const changes = logEntry?.changes
            ? logEntry.changes
                .map((change) => `   ・ ${dict.command?.administrator?.action?.details?.server?.[change.key]?.[lang] ?? dict.unknown[lang]}`)
                .join('\n')
            : '';

        const details = dict.command.administrator.action.details;
        const unknownLabel = dict.unknown[lang];
        const idLabel = dict.id[lang];

        const logDetails = {
            ...(logEntry?.author !== undefined ? { author: `${details.author[lang]}: ${author?.username || unknownLabel}#${author?.discriminator || '0'} (${idLabel}: ${logEntry.author})\n` } : {}),
            ...(logEntry?.changes !== undefined ? { changes: `${details.edit[lang]}: \n${changes}\n` } : {}),
            ...(logEntry?.bot !== undefined ? { bot: `${details.bot[lang]}: ${bot?.username || unknownLabel}#${bot?.discriminator || '0'} (${idLabel}: ${logEntry.bot})\n` } : {}),
            ...(logEntry?.target !== undefined ? { target: `${details.target[lang]}: ${target?.username || unknownLabel}#${target?.discriminator || '0'} (${idLabel}: ${logEntry.target})\n` } : {}),
            ...(logEntry?.role !== undefined ? { role: `${details.role[lang]}: ${guild.roles.cache.get(logEntry.role)?.name || logEntry.role?.name || unknownLabel} (${idLabel}: ${logEntry.role?.id || logEntry.role})\n` } : {}),
            ...(logEntry?.thread !== undefined ? { thread: `${details.thread[lang]}: #${guild.channels.cache.get(logEntry.thread)?.name || logEntry.thread?.name || unknownLabel} (${idLabel}: ${logEntry.thread?.id || logEntry.thread})\n` } : {}),
            ...(logEntry?.channel !== undefined ? { channel: `${details.channel[lang]}: #${guild.channels.cache.get(logEntry.channel)?.name || logEntry.channel?.name || unknownLabel} (${idLabel}: ${logEntry.channel?.id || logEntry.channel})\n` } : {}),
            ...(logEntry?.new !== undefined ? { new: `${details.new[lang]}: ${logEntry.new?.name || unknownLabel} (${idLabel}: ${logEntry.new?.id || logEntry.new})\n` } : {}),
            ...(logEntry?.old !== undefined ? { old: `${details.old[lang]}: ${logEntry.old?.name || unknownLabel} (${idLabel}: ${logEntry.old?.id || logEntry.old})\n` } : {}),
            ...(logEntry?.current !== undefined && logEntry?.count !== undefined ? { limite: `${details.limit[lang]}: ${logEntry.current}/${logEntry.count}\n` } : {}),
            ...(logEntry?.sanction !== undefined ? { sanction: `${details.sanction[lang]}: ${dict.command.administrator.panel.sanction[logEntry.sanction][lang]} ${duration}\n` } : {}),
            ...(logEntry?.react !== undefined ? {
                react: `${details.react[lang]}: ${
                    logEntry.react === 'NONE'
                        ? dict.none[lang]
                        : `${logEntry.current !== undefined && logEntry.size !== undefined ? `${logEntry.size}/${logEntry.current} ` : ''}${dict.command.administrator.panel.action[logEntry.react][lang]} ${logEntry.destined ? dict.command.administrator.panel.action[logEntry.destined][lang] : ''}`
                }\n`,
            } : {}),
            ...(logEntry?.reason !== undefined ? { reason: `${details.reason[lang]}: ${logEntry.reason}\n` } : {}),
            ...(logEntry?.permission !== undefined ? { permission: `${details.permission[lang]}: ${logEntry.permission ? details.enable[lang] : details.disable[lang]}\n` } : {}),
        };

        const allowed = logEntry?.allowed !== undefined
            ? ` \`\`\`diff\n${logEntry.allowed ? `+ ${details.allowed.true[lang]}` : `- ${details.allowed.false[lang]}`}\`\`\``
            : '';

        const updateTitle = logEntry?.module === 'antichannelupdate'
            ? dict.command.administrator.panel.module.antichannelupdatepermission[lang]
            : dict.command.administrator.panel.module.antiroleupdatepermission[lang];

        const embed = {
            color: data.color,
            title: `・${logEntry?.perm === true ? updateTitle : dict.command.administrator.panel.module[logEntry?.module][lang].replace('<size>', logEntry?.size)}`,
            description: `\`🕖\`${dict.command.administrator.action.createdAt[lang].replace('<date>', `<t:${Math.floor(new Date(logEntry.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(logEntry.createdAt).getTime() / 1000)}:T>`)}${expire}\n\`\`\`fix\n${Object.values(logDetails).join('')}\`\`\`${allowed}`,
        };

        const components = [];
        if (logEntry?.permission !== undefined && !logEntry?.permission) {
            components.push({
                type: 2,
                style: 2,
                customID: `reset_${logEntry?.module}`,
                emoji: emojiService.toComponent('reset_action'),
                label: details.resetbutton[lang],
            });
        }

        try {
            const logChannel = client.channels.cache.get(data.antiraid[logEntry?.module]?.log?.channel);
            if (!logChannel) return;
            await logChannel.send({
                embeds: [embed],
                components: components.length ? [{ type: 1, components }] : [],
            });
        } catch {

        }
    }

    async sanction(client, user, moduleName, guild) {
        try {
            await guild.members.fetch();
            const data = await client.schema.guild.get(client, guild);
            const member = guild.members.cache.get(user.id) || (await guild.members.fetch(user.id)) || null;
            const reason = `${client.schema.path().command.administrator.panel.module[moduleName][data.lang.current]} | UwUhq`;

            const actions = {
                KICK: async () => guild.members.kick(member.id, reason),
                BAN: async () => guild.members.ban(member.id, { reason }),
                TIMEOUT: async () => member.timeout(data.antiraid[moduleName]?.duration, reason),
                DERANK: async () => member.roles.remove(member.roles.cache.filter((role) => role.id !== guild.id), reason),
                STRIKE: async () => {},
                WARN: async () => {
                    const db = await client.schema.guild.get(client, guild);
                    const warnId = await client.build.generateId('WARN');
                    db.warn.push({
                        id: warnId,
                        target: user.id,
                        author: client.user.id,
                        createdAt: Date.now(),
                        reason,
                    });
                    await client.schema.guild.update(client, guild, db);
                },
                NONE: () => {},
            };

            const actionType = data.antiraid[moduleName].type;
            if (actions[actionType]) {
                await actions[actionType]();
            }
            return actionType;
        } catch {
            return 'NONE';
        }
    }

    async permission(client, moduleName, guild) {
        const data = await client.schema.guild.get(client, guild);
        const recent = data.antiraid[moduleName].record.filter((entry) => Date.now() - entry.createdAt < 120000);
        let strippedCount = 0;

        if (recent.length >= 10 && data.antiraid[moduleName]?.permission?.state) {
            const roles = guild.roles.cache.filter((role) => guild.members.me.roles.highest.position > role.position);
            let storedEntry = data.button.find((entry) => entry.module === moduleName);

            if (!storedEntry) {
                storedEntry = { module: moduleName, roles: [] };
                data.button.push(storedEntry);
            }

            await Promise.all(
                roles.map(async (role) => {
                    if (data.antiraid[moduleName].permission.list.some((perm) => role.permissions.has(perm))) {
                        try {
                            storedEntry.roles.push({ id: role.id, permissions: role.permissions.toArray() });
                            await role.setPermissions([]);
                            strippedCount++;
                        } catch (error) {
                            await client.error.event(client, { name: `Failed to reset permissions for role ${role.name}` }, error);
                        }
                    }
                })
            );

            if (strippedCount > 0) {
                await client.schema.guild.update(client, guild, data);
                return false;
            }
        }
        return true;
    }

    async allowed(client, guild, member, moduleName) {
        const data = await client.schema.guild.get(client, guild);
        let isAllowed = guild.ownerId === member?.id;

        const isInList = (listName) => data[listName]?.some((entry) => entry.target === member?.id);

        if (data.antiraid[moduleName].bypass.authorized.includes('OWNERLIST') && isInList('ownerlist')) {
            isAllowed = true;
        }
        if (data.antiraid[moduleName].bypass.authorized.includes('WHITELIST') && isInList('whitelist')) {
            isAllowed = true;
        }
        if (data.antiraid[moduleName].bypass.independent.includes(member?.id)) {
            isAllowed = true;
        }

        return isAllowed;
    }

    async action(client, moduleName, guild, context) {
        try {
            const data = await client.schema.guild.get(client, guild);
            const reason = `${client.schema.path().command.administrator.panel.module[moduleName][data.lang.current]} | UwUhq`;

            await guild.members.fetch();
            const member = guild.members.cache.get(context.target.id) || (await guild.members.fetch(context.target.id)) || null;

            const reactions = {
                UNBAN: async () => guild.members.unban(context.target.id, { reason }),
                BAN: async () => guild.members.ban(member.id, { reason }),
                KICK: async () => guild.members.kick(member.id, reason),
                UNTIMEOUT: async () => member.disableCommunicationUntil(null, { reason }),
                TIMEOUT: async () => member.timeout(context?.duration, reason),
                REMOVE: async () => member.roles.remove(context?.role, reason),
                ADD: async () => member.roles.add(context?.role, reason),
                UNMUTE: async () => member.voice.setMute(false, reason),
                UNDEAFEN: async () => member.voice.setDeaf(false, reason),
            };

            const reactionType = data.antiraid[moduleName].react;
            if (reactions[reactionType]) {
                await reactions[reactionType]();
            }
            return reactionType;
        } catch (error) {
            await client.error.event(client, { name: moduleName }, error);
            return 'NONE';
        }
    }

    async record(client, moduleName, guild, member) {
        const data = await client.schema.guild.get(client, guild);
        data.antiraid?.[moduleName]?.record.push({ author: member?.id, createdAt: Date.now() });
        await client.schema.guild.update(client, guild, data);
    }
}

module.exports = AntiRaidService;
