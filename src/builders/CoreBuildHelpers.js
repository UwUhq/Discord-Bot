const emojiService = require('../services/EmojiService');
const path = require('path');
const appRoot = require('app-root-path');
const axios = require('axios');
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelSelectMenuBuilder,
    ChannelType,
    ComponentType,
    PermissionsBitField,
    REST,
    RoleSelectMenuBuilder,
    Routes,
    StringSelectMenuBuilder,
    UserSelectMenuBuilder,
} = require('discord.js');

module.exports = {
checkIfFull: async (oneRow, inCase, component) => {
    if (oneRow.components.length + 1 >= 5) {
        if (!oneRow.components.some(r => r.customID === 'next')) {
            oneRow.components.push({
                type: 2,
                style: 3,
                customID: 'next',
                emoji: emojiService.toComponent('row_next')
            });
        }
        let backButton = {
            type: 2,
            style: 3,
            customID: 'back',
            emoji: emojiService.toComponent('page_prev')
        };

        if (inCase.components.some(r => r.customID === 'back')) {
            let backButt = inCase.components.find(r => r.customID === 'back');
            let backIndex = inCase.components.findIndex(r => r.customID === 'back');
            inCase.components.splice(backIndex, 1);
            inCase.components.push(component, backButt);
        } else {
            inCase.components.push(component, backButton);
        }
    } else {
        oneRow.components.push(component);
    }

    return [
        { ...oneRow, components: oneRow.components.length > 0 ? oneRow.components : [] },
        { ...inCase, components: inCase.components.length > 0 ? inCase.components : [] }
    ];
},
MessageCollector: async (client, message) => {
    return new Promise((resolve, reject) => {
        const filter = (m) => m.author.id === message.user.id;

        const mentionCollector = message.channel.createMessageCollector({ filter, time: 30000 });

        mentionCollector.on("collect", (m) => {
            m.delete();
            mentionCollector.stop();
            resolve(m.content);
        });

        mentionCollector.on("end", (collected) => {
            if (collected.size === 0) {
                resolve(null);
            }
        });
    });
},
formatTime: async (ms, client, lang) => {
    const seconds = Math.floor(ms / 1000) % 60;
    const minutes = Math.floor(ms / (1000 * 60)) % 60;
    const hours = Math.floor(ms / (1000 * 60 * 60)) % 24;
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    let parts = [];

    if (days > 0) {
        parts.push(`${days} ${client.schema.path().time.day[lang.current]}${days > 1 ? client.schema.path().times.day[lang.current] : ''}`);
    }
    if (hours > 0) {
        parts.push(`${hours} ${client.schema.path().time.hour[lang.current]}${hours > 1 ? client.schema.path().times.hour[lang.current] : ''}`);
    }
    if (minutes > 0) {
        parts.push(`${minutes} ${client.schema.path().time.min[lang.current]}${minutes > 1 ? client.schema.path().times.min[lang.current] : ''}`);
    }
    if (seconds > 0) {
        parts.push(`${seconds} ${client.schema.path().time.second[lang.current]}${seconds > 1 ? client.schema.path().times.second[lang.current] : ''}`);
    }
    return parts.join(', ') || `? ${client.schema.path().time.second[lang.current]}`;
},
convertToMs: async (input, client, lang) => {
    let totalMs = 0;
    const units = client.schema.path().units;
    const timeUnits = {
        day: 86400000,
        hour: 3600000,
        min: 60000,
        second: 1000,
        ms: 1
    };

    const currentLang = lang.current;

    for (let unit in units) {
        if (client.schema.path().time[unit] && client.schema.path().time[unit][currentLang]) {
            const keywords = units[unit][currentLang];
            keywords.forEach(keyword => {
                const regex = new RegExp(`(\\d+)\\s*${keyword}`, "gi");
                const matches = input.match(regex);
                if (matches) {
                    matches.forEach(match => {
                        const value = parseInt(match.match(/\d+/)[0], 10);
                        switch (unit) {
                            case 'day':
                                totalMs += value * timeUnits.day;
                                break;
                            case 'hour':
                                totalMs += value * timeUnits.hour;
                                break;
                            case 'min':
                                totalMs += value * timeUnits.min;
                                break;
                            case 'second':
                                totalMs += value * timeUnits.second;
                                break;
                            case 'ms':
                                totalMs += value * timeUnits.ms;
                                break;
                        }
                    });
                }
            });
        }
    }

    return totalMs > 0 ? totalMs : null;
},
convertToSeconds: async (input, client, lang) => {
    let totalSeconds = 0;
    const units = client.schema.path().units;
    const timeUnits = {
        day: 86400,
        hour: 3600,
        min: 60,
        second: 1,
        ms: 0.001
    };

    const currentLang = lang.current;

    for (let unit in units) {
        if (client.schema.path().time[unit] && client.schema.path().time[unit][currentLang]) {
            const keywords = units[unit][currentLang];
            keywords.forEach(keyword => {
                const regex = new RegExp(`(\\d+)\\s*${keyword}`, "gi");
                const matches = input.match(regex);
                if (matches) {
                    matches.forEach(match => {
                        const value = parseInt(match.match(/\d+/)[0], 10);
                        switch (unit) {
                            case 'day':
                                totalSeconds += value * timeUnits.day;
                                break;
                            case 'hour':
                                totalSeconds += value * timeUnits.hour;
                                break;
                            case 'min':
                                totalSeconds += value * timeUnits.min;
                                break;
                            case 'second':
                                totalSeconds += value * timeUnits.second;
                                break;
                            case 'ms':
                                totalSeconds += value * timeUnits.ms;
                                break;
                        }
                    });
                }
            });
        }
    }

    return totalSeconds > 0 ? totalSeconds : null;
},
showModal: async (i, title, text, custom) => {
    i.showModal({
        custom_id: `Modal_${custom}`, title: title,
        components: [{
            type: 1,
            components: [{
                type: 4, label: text, custom_id: `Input_${custom}`,
                style: 1, min_length: 1, max_length: 75, required: true
            }]
        }]
    });

    try {
        let modal = await i.awaitModalSubmit({ time: 60000 });

        if (modal.fields.fields.first().customId === `Input_${custom}`) {
            await modal.deferUpdate();
            return modal.fields.fields.first().value;
        }

    } catch (err) {
        return false;
    };
},
logManager: async (client, lang, antiraid, module, message, color, i) => {
    let data = await client.schema.guild.get(client, message.guild);
    let categoryId = data.category;
    let category = await message.guild.channels.cache.get(categoryId);

    const errorHandler = (description) => i.reply({ embeds: [{ description, color }], ephemeral: true });

    if (!category) {
        category = await message.guild.channels.create({
            name: '📁 ➜ UwUhq',
            type: ChannelType.GuildCategory,
            permissionOverwrites: [{ id: message.guild.roles.everyone, deny: [PermissionsBitField.Flags.ViewChannel] }]
        }).catch(() => errorHandler('`❌` **' + client.schema.path().command.administrator.panel.log.error[lang.current] + '**'));

        data.category = category.id
        await client.schema.guild.update(client, message.guild, data);
    }

    const existingLogChannelId = antiraid[module].log.channel;

    if (!existingLogChannelId) {
        const newChannel = await message.guild.channels.create({
            name: `_${client.schema.path().command.administrator.panel.log.channelName[module][lang.current]}`,
            type: ChannelType.GuildText,
            parent: category?.id,
            permissionOverwrites: [
                { id: message.guild.roles.everyone, deny: [PermissionsBitField.Flags.ViewChannel] },
                { id: client.user.id, allow: [PermissionsBitField.Flags.ViewChannel] }
            ]
        }).catch(() => errorHandler('`❌` **' + client.schema.path().command.administrator.panel.log.error[lang.current] + '**'));

        antiraid[module].log.state = true;
        antiraid[module].log.channel = newChannel.id;
        data.antiraid = antiraid;
        await client.schema.guild.update(client, message.guild, data);
    } else {
        const existingLogChannel = message.guild.channels.cache.get(existingLogChannelId);
        if (existingLogChannel?.parentId === categoryId) {
            await existingLogChannel.delete().catch(() => errorHandler('`❌` **' + client.schema.path().command.administrator.panel.log.error[lang.current] + '**'));
        }

        antiraid[module].log.state = false;
        antiraid[module].log.channel = false;
        data.antiraid = antiraid;
        await client.schema.guild.update(client, message.guild, data);
    }
},
generateId: async (gen) => {
    const prefix = `UWUHQ-${gen}`;
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = prefix + '-';

    for (let i = 0; i < 8; i++) {
        if (i === 4) result += '-';
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    return result;
},
countAllow: async (client, allow, message, module) => {
    let data = await client.schema.guild.get(client, message.guild);
    let antiraid =  data.antiraid
    const list = {
        OWNERLIST: () => { return Object.keys(data.ownerlist).length; },
        WHITELIST: () => { return Object.keys(data.whitelist).length; },
        INDEPENDENT: () => { return module?.bypass?.independent?.length || 0; },
        ROLE: () => { return module?.bypass?.role?.length || 0; }
    };
    if (list[allow]) { return await list[allow](); } else { return 0; }
},
variable: async (client, text, context, all = false) => {

    const data = await client.schema.guild.get(client, context?.guild);

    const replacements = {
        MemberId: async () => context.user.id,
        MemberName: async () => context.user.username,
        MemberDisplayName: async () => context.user.displayName,
        MemberTag: async () => context.user.username+"#"+context.user.discriminator,
        Member: async () => "<@"+context.user.id+">",

        Inviter: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];

            if (entry.inviter === "unknown") {
                return client.schema.path().unknown[data.lang.current];
            };

            if (entry.inviter === "vanity") {
                return client.schema.path().vanity[data.lang.current];
            };

            return `<@${entry.inviter}>`;
        },
        InviterId: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];
            return entry.inviter;
        },
        InviterTag: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];

            try {
                const user = await client.users.fetch(entry.inviter);
                return user.username+"#"+user.discriminator;
            } catch {
                return client.schema.path().unknown[data.lang.current];
            }
        },
        InviterName: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];

            try {
                const user = await client.users.fetch(entry.inviter);
                return user.username;
            } catch {
                return client.schema.path().unknown[data.lang.current];
            }
        },
        InviterDisplayName: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];

            try {
                const user = await client.users.fetch(entry.inviter);
                return user.globalName;
            } catch {
                return client.schema.path().unknown[data.lang.current];
            }
        },

        NumberJoin: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];
            return entry.join;
        },
        NumberLeave: async () => {
            const entry = data.tracker.inviter.find(invite => invite.user === context.user.id);
            if (!entry) return client.schema.path().unknown[data.lang.current];
            return entry.leave;
        },

        MemberCount: async () => context.guild.memberCount,
        GuildName: async () => context.guild.name,
        GuildId: async () => context.guild.id,

        Owner: async () => `<@${context.guild.ownerId}>`,
        OwnerId: async () => context.guild.ownerId,
        OwnerTag: async () => {
            try {
                const user = await client.users.fetch(context.guild.ownerId);
                return user.username+"#"+user.discriminator;
            } catch {
                return client.schema.path().unknown[data.lang.current];
            }
        },
        OwnerName: async () => {
            try {
                const user = await client.users.fetch(context.guild.ownerId);
                return user.username;
            } catch {
                return client.schema.path().unknown[data.lang.current];
            }
        },
        OwnerDisplayName: async () => {
            try {
                const user = await client.users.fetch(context.guild.ownerId);
                return user.globalName;
            } catch {
                return client.schema.path().unknown[data.lang.current];
            }
        },

        lineHeight: async () => "\n",
    };

    if (all) {
        return replacements;
    }

    const regex = /\{(\w+)\}/g;
    const matches = [...text.matchAll(regex)];

    for (const match of matches) {
        const variable = match[1];
        if (replacements[variable]) {
            const replacement = await replacements[variable]();
            text = text.replace(match[0], replacement);
        }
    }

    return text;
},
automod: {
    create: async (client, message, module) => {
        try {
            const data = await client.schema.guild.get(client, message.guild);
            if (module === 'antispam') {
                const rules = await message.guild.autoModerationRules.fetch();
                const existingRule = rules.find(rule => rule.triggerType === 5);
                if (existingRule) {
                    await existingRule.delete();
                };
                return await message.guild.autoModerationRules.create({
                    name: client.schema.path().command.administrator.panel.module[module][data.lang.current] +" | UwUhq",
                    creatorId: client.user.id,
                    enabled: true,
                    eventType: 1,
                    triggerType: 5,
                    triggerMetadata: {
                        maxMessageCount: data.antiraid[module]?.count,
                        intervalSeconds: data.antiraid[module]?.time / 1000,
                    },
                    actions: [{ type: 1, metadata: {
                        channel: false, durationSeconds: 10,
                        customMessage: client.schema.path().command.administrator.panel.module[module][data.lang.current] +" | UwUhq"
                    } }],
                });
            };
            if (module === 'antilink') {

                const rules = await message.guild.autoModerationRules.fetch();
                const existingRule = rules.find(rule => rule.triggerType === 6);

                if (existingRule) {
                    await existingRule.delete();
                };

                return await message.guild.autoModerationRules.create({
                    name: client.schema.path().command.administrator.panel.module[module][data.lang.current] +" | UwUhq",
                    creatorId: client.user.id,
                    enabled: true,
                    eventType: 1,
                    triggerType: 6,
                    exemptRoles: [],
                    exemptChannels: [],
                    triggerMetadata: { },
                    actions: [{ type: 1, metadata: {} }],
                });
            };
        } catch(error) {
            await client.error.event(client, { name: "automod create" }, error);
            return null;
        }
    },
    delete: async (client, message, module) => {
        try {
            const data = await client.schema.guild.get(client, message.guild);
            return await message.guild.autoModerationRules.delete(data.antiraid[module]?.automod?.automodId);
        } catch(error) {
            await client.error.event(client, { name: "automod delete" }, error);
        }
    },
},
contextCommand: {
    create: async (clientId, guildId, name, type, token) =>  {
        const rest = new REST({ version: '10' }).setToken(token);

        try {
            const commands = await rest.get(Routes.applicationGuildCommands(clientId, guildId));

            const typeCode = type === 'USER' ? 2 : 3;
            const commandToDelete = commands.find(cmd => cmd.name === name && cmd.type === typeCode);

            if (commandToDelete) {
                return false;
            }

            const commandData = {
                name: name,
                type: type === 'USER' ? 2 : 3,
            };

            const command = await rest.post(
                Routes.applicationGuildCommands(clientId, guildId),
                { body: commandData }
            );

            return command;
        } catch (error) {
            return false;
        }
    },
    delete: async (clientId, guildId, name, type, token) =>  {
        const rest = new REST({ version: '10' }).setToken(token);

        try {
            const commands = await rest.get(Routes.applicationGuildCommands(clientId, guildId));

            const typeCode = type === 'USER' ? 2 : 3;
            const commandToDelete = commands.find(cmd => cmd.name === name && cmd.type === typeCode);

            if (!commandToDelete) {
                return false;
            }

            const command = await rest.delete(
                Routes.applicationGuildCommand(clientId, guildId, commandToDelete.id)
            );

            return command;
        } catch (error) {
            return false;
        }
    },
    find: async (clientId, guildId, name, type, token) =>  {
        const rest = new REST({ version: '10' }).setToken(token);

        try {
            const commands = await rest.get(Routes.applicationGuildCommands(clientId, guildId));

            const typeCode = type === 'USER' ? 2 : 3;
            const commandToDelete = commands.find(cmd => cmd.name === name && cmd.type === typeCode);

            if (!commandToDelete) {
                return false;
            }

            return true;
        } catch (error) {
            return false;
        }
    },
    },
};
