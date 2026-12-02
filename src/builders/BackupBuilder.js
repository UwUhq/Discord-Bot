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
backup: {
    data: {
        get: async (client) => {
            return await client.db.get("BACKUP") || [];
        },
        update: async (client, data) => {
            return await client.db.set("BACKUP", data);
        }
    },
    create: async (client, message, backupId) => {

        let data = await client.build.backup.data.get(client);

        const channels = message.guild.channels?.cache
            ? await Promise.all(
                message.guild.channels.cache.map(async (channel) => {
                    try {
                        const fetchedChannel = await message.guild.channels.fetch(channel.id);
                        const permissions = fetchedChannel.permissionOverwrites?.cache.map(perm => ({
                            ...perm.toJSON(),
                            permission: perm.toJSON().permission,
                        })) || [];

                        const threads = fetchedChannel.threads?.cache.map(thread => ({
                            id: thread.id,
                            name: thread.name,
                            autoArchiveDuration: thread.autoArchiveDuration,
                            locked: thread.locked,
                            creatorId: thread.creatorId,
                            messageCount: thread.messageCount,
                            memberCount: thread.memberCount
                        })) || [];

                        return {
                            parentId: fetchedChannel.parentId || null,
                            parent: fetchedChannel.type === 4,
                            id: fetchedChannel.id,
                            name: fetchedChannel.name,
                            type: fetchedChannel.type,
                            user_limit: fetchedChannel.userLimit || null,
                            permissions,
                            threads,
                            position: fetchedChannel.rawPosition || 0,
                            topic: fetchedChannel.topic || null,
                            guildID: message.guild.id,
                        };
                    } catch (error) {
                        console.error(`Failed to process channel ${channel.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(channel => channel !== null))
            : [];

        const roles = message.guild.roles?.cache
            ? await Promise.all(
                message.guild.roles.cache.map(async (role) => {
                    try {
                        const fetchedRole = await message.guild.roles.fetch(role.id);
                        return {
                            id: fetchedRole.id,
                            name: fetchedRole.name,
                            color: fetchedRole.color,
                            hoist: fetchedRole.hoist,
                            position: fetchedRole.position,
                            permissions: fetchedRole.permissions.toArray(),
                            managed: fetchedRole.managed,
                            mentionable: fetchedRole.mentionable,
                            guildID: message.guild.id,
                        };
                    } catch (error) {
                        console.error(`Failed to process role ${role.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(role => role !== null))
            : [];

        const members = message.guild.members?.cache
            ? await Promise.all(
                message.guild.members.cache.map(async (member) => {
                    try {
                        return {
                            id: member.id,
                            nickname: member.nickname || null,
                            username: member.user.username,
                            discriminator: member.user.discriminator,
                            roles: member.roles.cache.map(role => role.id)
                        };
                    } catch (error) {
                        console.error(`Failed to process member ${member.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(member => member !== null))
            : [];

        const emojis = message.guild.emojis?.cache
            ? await Promise.all(
                message.guild.emojis.cache.map(async (emoji) => {
                    try {
                        return {
                            ...emoji,
                            id: emoji.id,
                        };
                    } catch (error) {
                        console.error(`Failed to process emoji ${emoji.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(emoji => emoji !== null))
            : [];

        const stickers = message.guild.stickers?.cache
            ? await Promise.all(
                message.guild.stickers.cache.map(async (sticker) => {
                    try {
                        return {
                            name: sticker.name,
                            id: sticker.id,
                            url: sticker.url,
                            animated: sticker.animated,
                        };
                    } catch (error) {
                        console.error(`Failed to process sticker ${sticker.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(sticker => sticker !== null))
            : [];

        const bans = await message.guild.bans.fetch().catch(() => []);

        const bansArray = Array.from(bans.values()).map(ban => ({
            userId: ban.user.id,
            username: ban.user.username,
            reason: ban.reason || null,
        }));

        const newBackup = {
            author: message.user.id,
            createdAt: Date.now(),
            channels: channels,
            stickers: stickers,
            members: members,
            emojis: emojis,
            roles: roles,
            bans: bansArray,
            guild: {
                name: message.guild.name,
                id: message.guild.id,
                icon: message.guild.iconURL() || null,
                region: message.guild.preferredLocale,
                verificationLevel: message.guild.verificationLevel,
                mfaLevel: message.guild.mfaLevel,
                explicitContentFilter: message.guild.explicitContentFilter,
                defaultMessageNotifications: message.guild.defaultMessageNotifications,
                premiumTier: message.guild.premiumTier,
                premiumSubscriptionCount: message.guild.premiumSubscriptionCount || 0,
                afkChannelId: message.guild.afkChannelId || null,
                afkTimeout: message.guild.afkTimeout,
                systemChannelId: message.guild.systemChannelId || null,
                rulesChannelId: message.guild.rulesChannelId || null,
                publicUpdatesChannelId: message.guild.publicUpdatesChannelId || null,
                maxMembers: message.guild.maximumMembers || 0,
                maxPresences: message.guild.maximumPresences || 0,
                description: message.guild.description || null,
                vanityUrlCode: message.guild.vanityURLCode || null
            },
            id: backupId,
            auto: false
        }

        data.push(newBackup);

        await client.build.backup.data.update(client, data);
    },
    update: async (client, guild) => {

        let data = await client.build.backup.data.get(client);
        let index = data.find(index => index.guild.id === guild.id);

        if (!index) return;

        const channels = guild.channels?.cache
            ? await Promise.all(
                guild.channels.cache.map(async (channel) => {
                    try {
                        const fetchedChannel = await guild.channels.fetch(channel.id);
                        const permissions = fetchedChannel.permissionOverwrites?.cache.map(perm => ({
                            ...perm.toJSON(),
                            permission: perm.toJSON().permission,
                        })) || [];

                        const threads = fetchedChannel.threads?.cache.map(thread => ({
                            id: thread.id,
                            name: thread.name,
                            autoArchiveDuration: thread.autoArchiveDuration,
                            locked: thread.locked,
                            creatorId: thread.creatorId,
                            messageCount: thread.messageCount,
                            memberCount: thread.memberCount
                        })) || [];

                        return {
                            parentId: fetchedChannel.parentId || null,
                            parent: fetchedChannel.type === 4,
                            id: fetchedChannel.id,
                            name: fetchedChannel.name,
                            type: fetchedChannel.type,
                            user_limit: fetchedChannel.userLimit || null,
                            permissions,
                            threads,
                            position: fetchedChannel.rawPosition || 0,
                            topic: fetchedChannel.topic || null,
                            guildID: guild.id,
                        };
                    } catch (error) {
                        console.error(`Failed to process channel ${channel.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(channel => channel !== null))
            : [];

        const roles = guild.roles?.cache
            ? await Promise.all(
                guild.roles.cache.map(async (role) => {
                    try {
                        const fetchedRole = await guild.roles.fetch(role.id);
                        return {
                            id: fetchedRole.id,
                            name: fetchedRole.name,
                            color: fetchedRole.color,
                            hoist: fetchedRole.hoist,
                            position: fetchedRole.position,
                            permissions: fetchedRole.permissions.toArray(),
                            managed: fetchedRole.managed,
                            mentionable: fetchedRole.mentionable,
                            guildID: guild.id,
                        };
                    } catch (error) {
                        console.error(`Failed to process role ${role.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(role => role !== null))
            : [];

        const members = guild.members?.cache
            ? await Promise.all(
                guild.members.cache.map(async (member) => {
                    try {
                        return {
                            id: member.id,
                            nickname: member.nickname || null,
                            username: member.user.username,
                            discriminator: member.user.discriminator,
                            roles: member.roles.cache.map(role => role.id)
                        };
                    } catch (error) {
                        console.error(`Failed to process member ${member.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(member => member !== null))
            : [];

        const emojis = guild.emojis?.cache
            ? await Promise.all(
                guild.emojis.cache.map(async (emoji) => {
                    try {
                        return {
                            ...emoji,
                            id: emoji.id,
                        };
                    } catch (error) {
                        console.error(`Failed to process emoji ${emoji.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(emoji => emoji !== null))
            : [];

        const stickers = guild.stickers?.cache
            ? await Promise.all(
                guild.stickers.cache.map(async (sticker) => {
                    try {
                        return {
                            name: sticker.name,
                            id: sticker.id,
                            url: sticker.url,
                            animated: sticker.animated,
                        };
                    } catch (error) {
                        console.error(`Failed to process sticker ${sticker.id}:`, error);
                        return null;
                    }
                })
            ).then(results => results.filter(sticker => sticker !== null))
            : [];

        const bans = await guild.bans.fetch().catch(() => []);

        const bansArray = Array.from(bans.values()).map(ban => ({
            userId: ban.user.id,
            username: ban.user.username,
            reason: ban.reason || null,
        }));

        index = {
            author: index.author,
            createdAt: index.createdAt,
            channels: channels,
            stickers: stickers,
            members: members,
            emojis: emojis,
            roles: roles,
            bans: bansArray,
            guild: {
                name: guild.name,
                id: guild.id,
                icon: guild.iconURL() || null,
                region: guild.preferredLocale,
                verificationLevel: guild.verificationLevel,
                mfaLevel: guild.mfaLevel,
                explicitContentFilter: guild.explicitContentFilter,
                defaultMessageNotifications: guild.defaultMessageNotifications,
                premiumTier: guild.premiumTier,
                premiumSubscriptionCount: guild.premiumSubscriptionCount || 0,
                afkChannelId: guild.afkChannelId || null,
                afkTimeout: guild.afkTimeout,
                systemChannelId: guild.systemChannelId || null,
                rulesChannelId: guild.rulesChannelId || null,
                publicUpdatesChannelId: guild.publicUpdatesChannelId || null,
                maxMembers: guild.maximumMembers || 0,
                maxPresences: guild.maximumPresences || 0,
                description: guild.description || null,
                vanityUrlCode: guild.vanityURLCode || null
            },
            id: index.id,
            auto: index.auto
        }

        await client.build.backup.data.update(client, data);
    },
    delete: async (client, message, backupId) => {
        let data = await client.build.backup.data.get(client);
        const index = data.find(entry => entry.id === backupId);
        data.splice(index, 1);
        await client.build.backup.data.update(client, data)
    },
    load: async (client, message, lang, backupId, selectLoad) => {
        let data = await client.build.backup.data.get(client);
        const index = data.find(entry => entry.id === backupId);
        const reason = client.schema.path().command.owner.backup.reason[lang.current];

        const newCategorys = new Map();
        const newChannels = new Map();
        const newRoles = new Map();

        selectLoad.forEach(async (value) => {
            switch (value) {
                case 'deleteRoles':
                    await deleteRoles(message.guild);
                    break;
                case 'deleteChannels':
                    await deleteChannels(message.guild);
                    break;
                case 'deleteStickers':
                    await deleteStickers(message.guild);
                    break;
                case 'deleteEmojis':
                    await deleteEmojis(message.guild);
                    break;
                case 'loadChannels':
                    await loadChannels(message.guild);
                    break;
                case 'loadRoles':
                    await loadRoles(message.guild);
                    break;
                case 'loadStickers':
                    await loadStickers(message.guild);
                    break;
                case 'loadEmojis':
                    await loadEmojis(message.guild);
                    break;
                case 'loadSettings':
                    await loadSettings(message.guild);
                    break;
                case 'loadBans':
                    await loadBans(message.guild);
                    break;
                case 'loadMembersInfo':
                    await loadMembersInfo(message.guild);
                    break;
                default:
                    break;
            }
        });

        async function deleteRoles() {
            const rolesToDelete = message.guild.roles.cache.filter(role => !role.managed);
            for (const [roleId, role] of rolesToDelete) {
                try {
                    if (role.name !== '@everyone') {
                        await role.delete(reason);
                    }
                } catch(error) {
                    console.log('[Backup] Failed to delete roles:', error)
                };
            }
        };

        async function deleteChannels() {
            const channelsToDelete = message.guild.channels.cache.filter(channel => channel.deletable);
            for (const [channelId, channel] of channelsToDelete) {
                try {
                    await channel.delete(reason);
                } catch(error) {
                    console.log('[Backup] Failed to delete channels:', error)
                };
            }
        };

        async function deleteStickers(guild) {
            for (const sticker of guild.stickers.cache.values()) {
                try {
                    await sticker.delete();
                } catch (error) {
                    console.log('[Backup] Failed to delete stickers:', error)
                }
            }
        };

        async function deleteEmojis(guild) {
            for (const emoji of guild.emojis.cache.values()) {
                try {
                    await emoji.delete();
                } catch (error) {
                    console.log('[Backup] Failed to delete emojis:', error)
                }
            }
        };

        async function loadChannels(guild) {
            const categories = index.channels.filter(c => c.type === 4).sort((a, b) => a.position - b.position);
            for (const c of categories) {
                try {
                    const existingChannel = guild.channels.cache.get(c.id);
                    if (!existingChannel && c.type === 4) {
                        const recreatedCategory = await guild.channels.create({ ...c, permissionOverwrites: c.permissions, reason: reason });
                        newCategorys.set(c.id, recreatedCategory.id);
                    }
                } catch(error) {
                    console.log('[Backup] Failed to create channels:', error)
                };
            }

            const channels = index.channels.filter(c => c.type !== 4).sort((a, b) => a.position - b.position);
            for (const c of channels) {
                try {
                    const existingChannel = guild.channels.cache.get(c.id);
                    if (!existingChannel && c.type !== 4) {
                        const parentID = newCategorys.get(c.parentId) || c.parentId;
                        const recreatedChannel = await guild.channels.create({ ...c, permissionOverwrites: c.permissions, parent: parentID, reason: reason });
                        newChannels.set(c.id, recreatedChannel.id);
                    }
                } catch(error) {
                    console.log('[Backup] Failed to create categories:', error)
                };
            }
        };

        async function loadRoles(guild) {
            const rolesToLoad = index.roles;
            rolesToLoad.sort((a, b) => b.position - a.position);
            for (const role of rolesToLoad) {
                try {
                    const existingRole = guild.roles.cache.get(role.id);
                    if (!existingRole && !role.managed) {
                        const recreatedRole = await guild.roles.create({ ...role, reason: reason });
                        if (recreatedRole) {
                            newRoles.set(role.id, recreatedRole.id);
                        }
                    }
                } catch(error) {
                    console.log('[Backup] Failed to create roles:', error)
                };
            }

            for (const c of index.channels.sort((a, b) => a.position - b.position)) {
                try {
                    const dataChannel = newChannels.get(c.id) || newCategorys.get(c.id);
                    const existingChannel = guild.channels.cache.get(dataChannel);
                    if (!existingChannel) continue;

                    for (const permissionOverwrite of c.permissions) {
                        const oldRoleId = permissionOverwrite.id;
                        const newRoleId = newRoles.get(oldRoleId) || oldRoleId;
                        const allow = BigInt(permissionOverwrite.allow);
                        const deny = BigInt(permissionOverwrite.deny);

                        const role = guild.roles.cache.get(newRoleId);
                        if (!role) continue;

                        await existingChannel.permissionOverwrites.edit(role, {
                            allow: allow,
                            deny: deny
                        }).catch(console.error);
                    }
                } catch(error) {
                    console.log('[Backup] Failed to configure roles:', error)
                };
            }
        };

        async function loadStickers(guild) {
            for (const sticker of index.stickers) {
                try {
                    await guild.stickers.create({
                        name: sticker.name,
                        description: sticker.description || reason,
                        tags: sticker.emoji || "🔥",
                        file: sticker.url
                    });
                } catch (error) {
                    console.log('[Backup] Failed to create sticker:', error)
                }
            }
        };

        async function loadEmojis(guild) {
            for (const emoji of index.emojis) {
                try {
                    await guild.emojis.create({
                        name: emoji.name,
                        attachment: emoji.url
                    });

                } catch (error) {
                    console.log('[Backup] Failed to create emoji:', error)
                }
            }
        };

        async function loadSettings(guild) {
            const settings = index.guild;

            try {

                if (settings.name && guild.name !== settings.name) {
                    await guild.setName(settings.name);
                }
                if (settings.icon) {
                    await guild.setIcon(settings.icon);
                }
                if (settings.region) {
                    await guild.setPreferredLocale(settings.region);
                }
                if (settings.verificationLevel) {
                    await guild.setVerificationLevel(settings.verificationLevel);
                }
                if (settings.mfaLevel) {
                    await guild.setMFALevel(settings.mfaLevel);
                }
                if (settings.explicitContentFilter) {
                    await guild.setExplicitContentFilter(settings.explicitContentFilter);
                }
                if (settings.defaultMessageNotifications) {
                    await guild.setDefaultMessageNotifications(settings.defaultMessageNotifications);
                }
            } catch(error) {
                console.log('[Backup] Failed to configure guild settings:', error)
            };
        };

        async function loadBans(guild) {
            const bansToLoad = index.bans;
            for (const ban of bansToLoad) {
                try {
                    const existingBan = await guild.bans.fetch(ban.id).catch(() => null);
                    if (!existingBan) {
                        await guild.members.ban(ban.id, { reason: reason });
                    }
                } catch(error) {
                    console.log('[Backup] Failed to ban member:', error)
                };
            }
        };

        async function loadMembersInfo(guild, newRoles) {
            const membersToLoad = index.members;

            for (const savedMember of membersToLoad) {
                try {
                    const member = await guild.members.cache.get(savedMember.id).catch(() => null);
                    if (member) {

                        if (savedMember.nickname) {
                            try {
                                await member.setNickname(savedMember.nickname).catch(() => null);
                            } catch (error) {
                                console.log(`[Backup] Failed to set nickname ${savedMember.nickname} for ${member.user.tag}:`, error);
                            }
                        }

                        const rolesToApply = savedMember.roles
                            .map(oldRoleId => newRoles.get(oldRoleId))
                            .filter(newRoleId => newRoleId && guild.roles.cache.has(newRoleId))

                        for (const roleId of rolesToApply) {
                            const role = guild.roles.cache.get(roleId);
                            if (role) {
                                await member.roles.add(role).catch(error =>
                                    console.log(`[Backup] Failed to add role ${role.name} (${role.id}) to ${member.user.tag}:`, error)
                                );
                            }
                        }
                    }
                } catch (error) {
                    console.log('[Backup] Failed to restore member:', error);
                }
            }
        };
    },
    embed: async (client, lang, value, message, color) => {

        if (value === null) {
            return {
                color: color,
                title: "・"+client.schema.path().command.owner.backup.embeds?.title[lang.current],
                image: { url: 'attachment://embed-banner.png' },
                description: `\`\`\`ansi\n[2;34m${client.schema.path().command.owner.backup.embeds.description[lang.current]}[0m\`\`\``,
            };
        };

        const json = client.schema.path().command.owner.backup.embeds?.fields?.value;
        const data = await client.build.backup.data.get(client);
        const backup = data.find(entry => entry.id === value);

        const localeMap = { "en-US": "EN", "en-GB": "EN", "en-IN": "EN", "ru": "RU", "es-ES": "ES", "es-419": "ES", "es-MX": "ES", "fr": "FR", "de": "DE", "ja": "JA", "zh-CN": "ZH", "zh-TW": "ZH", "ar": "AR", "pt-BR": "PT", "pt-PT": "PT", "it": "IT" };

        const formatDate = (timestamp) => {
            const date = new Date(timestamp);
            return date.toLocaleDateString(localeMap[lang.current], {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            }).replace('.', '') + ' - ' + date.toLocaleTimeString(localeMap[lang.current], {
                hour: '2-digit',
                minute: '2-digit'
            });
        };

        const createdAt = formatDate(backup.createdAt);

        const backupDetails = {

            auto: `${json.auto[lang.current]}: ${backup.auto ? '✅' : '❌'}\n`,
            serverName: `${json.serverName[lang.current]}: ${backup.guild.name || client.schema.path().unknown[lang.current]}\n`,

            rolesCount: `   ・ ${backup.roles.length} ${json.roles[lang.current]}\n`,
            channelsCount: `   ・ ${backup.channels.length} ${json.channels[lang.current]}\n`,
            emojisCount: `   ・ ${backup.emojis.length} ${json.emojis[lang.current]}\n`,
            stickersCount: `   ・ ${backup.stickers.length} ${json.stickers[lang.current]}\n`,
            bansCount: `   ・ ${backup.bans.length} ${json.bans[lang.current]}\n`,
            membersCount: `   ・ ${backup.members.length} ${json.members[lang.current]}\n`,
            createdAt: `${json.createdAt[lang.current]}: ${createdAt}\n`,
        };

        return {
            color: color,
            image: { url: 'attachment://embed-banner.png' },
            fields: [
                { name: "・"+client.schema.path().command.owner.backup.embeds?.title[lang.current], value: `\`\`\`css\n${Object.values(backupDetails).join('')}\n\`\`\`` },
            ]
        };
    },
    component: async (client, lang, value, message, selectLoad, boolean) => {

        const json = client.schema.path().command.owner.backup.components;
        const data = await client.build.backup.data.get(client);
        const entry = data.filter(entry => entry.author === message.user.id);

        let toSend = { type: 1, components: [] };
        let inCase = { type: 1, components: [] };
        let menus = [];
        let component = [];

        if (value === null) {
            let idMenu = {
                type: 1, components: [{
                    type: 3, customID: "iDmenu", minValues: 0, maxValues: 1,
                    placeholder: json.iDmenu.placeholder[lang.current],
                    options: (await Promise.all(entry?.map(async (backup) => ({
                        label: backup.id,
                        value: backup.id,
                        emoji: backup.auto ? emojiService.toComponent('backup_auto_on') : emojiService.toComponent('backup_manual')
                    })))).filter(Boolean)
                }]
            };
            if (20 >= entry.length) {
                idMenu.components[0].options.push({
                    label: json.iDmenu.create[lang.current],
                    value: "create",
                    emoji: emojiService.toComponent('add_create')
                });
            }
            idMenu.components[0].options.push({
                label: json.iDmenu.search[lang.current],
                value: "search",
                emoji: emojiService.toComponent('search_info')
            });
            component.push(idMenu);
            return component;
        };

        const index = data.find(index => index.id === value);

        let idMenu = {
            type: 3, customID: "iDmenu", minValues: 1, maxValues: 1,
            placeholder: json.iDmenu.placeholder[lang.current],
            options: (await Promise.all(entry?.map(async (backup) => ({
                label: backup.id,
                value: backup.id,
                default: backup.id === value,
                emoji: backup.auto ? emojiService.toComponent('backup_auto_on') : emojiService.toComponent('backup_manual')
            })))).filter(Boolean)
        };
        if (20 >= entry.length) {
            idMenu.options.push({
                label: json.iDmenu.create[lang.current],
                value: "create",
                emoji: emojiService.toComponent('add_create')
            });
        }
        idMenu.options.push({
            label: json.iDmenu.search[lang.current],
            value: "search",
            emoji: emojiService.toComponent('search_info')
        });
        menus.push(idMenu);

        let selectMenu = {
            type: 3, customID: "loadMenu", minValues: 1, maxValues: 12,
            placeholder: json.loadMenu.placeholder[lang.current],
            options: [
                {
                    label: json.loadMenu.deleteRoles.label[lang.current],
                    description: json.loadMenu.deleteRoles.description[lang.current],
                    value: 'deleteRoles', default: selectLoad.includes('deleteRoles')
                },
                {
                    label: json.loadMenu.deleteChannels.label[lang.current],
                    description: json.loadMenu.deleteChannels.description[lang.current],
                    value: 'deleteChannels', default: selectLoad.includes('deleteChannels')
                },
                {
                    label: json.loadMenu.deleteStickers.label[lang.current],
                    description: json.loadMenu.deleteStickers.description[lang.current],
                    value: 'deleteStickers', default: selectLoad.includes('deleteStickers')
                },
                {
                    label: json.loadMenu.deleteEmojis.label[lang.current],
                    description: json.loadMenu.deleteEmojis.description[lang.current],
                    value: 'deleteEmojis', default: selectLoad.includes('deleteEmojis')
                },
                {
                    label: json.loadMenu.loadRoles.label[lang.current],
                    description: json.loadMenu.loadRoles.description[lang.current],
                    value: 'loadRoles', default: selectLoad.includes('loadRoles')
                },
                {
                    label: json.loadMenu.loadChannels.label[lang.current],
                    description: json.loadMenu.loadChannels.description[lang.current],
                    value: 'loadChannels', default: selectLoad.includes('loadChannels')
                },
                {
                    label: json.loadMenu.loadStickers.label[lang.current],
                    description: json.loadMenu.loadStickers.description[lang.current],
                    value: 'loadStickers', default: selectLoad.includes('loadStickers')
                },
                {
                    label: json.loadMenu.loadEmojis.label[lang.current],
                    description: json.loadMenu.loadEmojis.description[lang.current],
                    value: 'loadEmojis', default: selectLoad.includes('loadEmojis')
                },
                {
                    label: json.loadMenu.loadSettings.label[lang.current],
                    description: json.loadMenu.loadSettings.description[lang.current],
                    value: 'loadSettings', default: selectLoad.includes('loadSettings')
                },
                {
                    label: json.loadMenu.loadBans.label[lang.current],
                    description: json.loadMenu.loadBans.description[lang.current],
                    value: 'loadBans', default: selectLoad.includes('loadBans')
                },
                {
                    label: json.loadMenu.loadMembersInfo.label[lang.current],
                    description: json.loadMenu.loadMembersInfo.description[lang.current],
                    value: 'loadMembersInfo', default: selectLoad.includes('loadMembersInfo')
                },
                {
                    label: json.loadMenu.loadThreads.label[lang.current],
                    description: json.loadMenu.loadThreads.description[lang.current],
                    value: 'loadThreads', default: selectLoad.includes('loadThreads')
                }
            ],
        };
        menus.push(selectMenu);

        let loadButton = {
            type: 2, style: 2, customID: "load",
            label: json.load[lang.current],
            emoji: emojiService.toComponent('load_setup')
        };
        [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, loadButton);

        if (index.author === message.user.id) {
            let autoButton = {
                type: 2, style: index.auto ? 3 : 2, customID: "auto",
                label: json.auto[lang.current],
                emoji: emojiService.toComponent('backup_auto')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, autoButton);

            let deleteButton = {
                type: 2, style: 4, customID: "delete",
                emoji: emojiService.toComponent('delete_trash')
            };
            [toSend, inCase] = await client.build.checkIfFull(toSend, inCase, deleteButton);
        };

        menus = await Promise.all(menus.map(async r => {
            return { type: 1, components: [r] };
        }));

        boolean ? menus = menus.concat(inCase) : menus = menus.concat(toSend);
        return menus;
    }
},
};
