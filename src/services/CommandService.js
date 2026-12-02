const emojiService = require('./EmojiService');
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    UserSelectMenuBuilder,
} = require('discord.js');

class CommandService {
    constructor() {
        this.get = {
            roleArgs: async (args, guild) => {
                const roleArg = args[0];
                if (/^<@&\d+>$/.test(roleArg)) {
                    const roleId = roleArg.match(/\d+/)[0];
                    return guild.roles.cache.get(roleId);
                }
                if (/^\d{17,19}$/.test(roleArg)) {
                    return guild.roles.cache.get(roleArg);
                }

                const roles = guild.roles.cache.filter((role) => role.name.toLowerCase() === roleArg.toLowerCase());
                if (roles.size === 0) return null;
                if (roles.size > 1) return { multiple: true, roles };
                return roles.first();
            },

            reasonArg: async (client, lang, args, userIndex) => {
                const reason = args?.slice(userIndex + 1)?.join(' ');
                return reason?.trim() || client.schema.path().nonereason[lang.current];
            },

            channel: async (client, context, args, content) => {
                if (context?.options?.getChannel) return context.options.getChannel(content);
                if (context.mentions.channels.size) return context.mentions.channels.first();
                if (args) return context.guild.channels.cache.get(args) || (await client.channels.fetch(args).catch(() => null));
                return null;
            },

            integer: async (client, context, args, content) => {
                if (context?.options?.getInteger) return context.options.getInteger(content);
                if (args) {
                    const parsed = parseInt(args, 10);
                    return Number.isNaN(parsed) ? null : parsed;
                }
                return null;
            },

            role: async (client, context, args, content) => {
                if (context?.options?.getRole) return context.options.getRole(content);
                if (context.mentions.roles.size) return context.mentions.roles.first();
                if (args) return context.guild.roles.cache.get(args) || null;
                return null;
            },

            string: async (client, context, args, content) => {
                if (context?.options?.getString) return context.options.getString(content);
                return args || null;
            },

            user: async (client, context, args, content) => {
                if (context.commandType === 2 || context.commandType === 3) {
                    return client.users.fetch(context.targetId).catch(() => null);
                }
                if (context?.options?.getUser) return context.options.getUser(content);
                if (context.mentions.users.size) return context.mentions.users.first();
                if (args) return client.users.fetch(args).catch(() => null);
                if (context.reference) {
                    const refMsg = await context.channel.messages.fetch(context.reference.messageId).catch(() => null);
                    return refMsg ? refMsg.author : null;
                }
                return null;
            },

            member: async (context, userID) => {
                try {
                    return context.guild.members.cache.get(userID) || (await context.guild.members.fetch(userID)) || null;
                } catch {
                    return null;
                }
            },

            position: async (context, type) => {
                if (type === 'ROLE') {
                    return context.position < context.guild.members.me.roles.highest.position;
                }
                if (type === 'MEMBER') {
                    return context.roles.highest.position < context.guild.members.me.roles.highest.position;
                }
                return false;
            },
        };

        this.set = {
            message: async (client, context, text, ephemeralFlag) => {
                const data = await client.schema.guild.get(client, context.guild);
                const ephemeral = context?.author && context?.type !== 2 && context?.type !== 3
                    ? false
                    : ephemeralFlag !== undefined && ephemeralFlag
                        ? 64
                        : 0;
                const payload = data.messages.style.current === 'MESSAGE'
                    ? { ephemeral, content: text }
                    : { ephemeral, embeds: [{ description: text, color: data.color }] };

                return data.messages.response.current === 'SEND'
                    ? (context?.author && context?.type !== 2 ? context.channel.send(payload) : context.reply(payload))
                    : context.reply(payload);
            },
        };

        this.update = {
            action: async (client, guild, action) => {
                const data = await client.schema.guild.get(client, guild);
                if (!data.action) data.action = [];
                data.action.push(action);
                await client.schema.guild.update(client, guild, data);
            },
        };

        this.list = this._buildListHelpers();
    }

    async execute(client, context, lang, color, prefix, args, cmd) {
        const { guild, channel } = context;
        const data = await client.schema.guild.get(client, guild);
        const hasPermission = await this.permission(client, data.permission[cmd.name], guild, context);

        if (cmd.state || cmd.dev) {
            return this.set.message(client, context, `\`❌\` **${client.schema.path().dev[lang.current]}**`, true);
        }

        if (!hasPermission) {
            return this.set.message(client, context, `\`❌\` **${client.schema.path().permission.user[lang.current]}**`, data.messages.permission);
        }

        const missingPerms = cmd.permission.filter((perm) => !channel.permissionsFor(guild.members.me).has(perm));
        if (missingPerms.length > 0) {
            const labels = missingPerms.map((perm) => client.schema.path().permission.list[perm][lang.current]);
            return this.set.message(
                client,
                context,
                `\`❌\` **${client.schema.path().permission.bot[lang.current].replace('<permissions>', labels.join(', '))}**`,
                data.messages.permission
            );
        }

        try {
            await cmd.execute(client, context, lang, color, prefix, args);
        } catch (error) {
            await client.error.command(client, context, lang === undefined ? { current: 'EN' } : lang, cmd, color, error);
        }
    }

    async permission(client, moduleConfig, guild, context) {
        if (context.guild.ownerId === context.user.id) return true;

        const data = await client.schema.guild.get(client, guild);
        const isInList = (listName) => data[listName]?.some((entry) => entry.target === context.user.id);

        if (moduleConfig?.bypass?.authorized?.includes('ownerlist') && isInList('ownerlist')) return true;
        if (moduleConfig?.bypass?.authorized?.includes('whitelist') && isInList('whitelist')) return true;
        if (moduleConfig?.bypass?.independent?.includes(context.user.id)) return true;

        const memberRoles = context.member.roles.cache.map((role) => role.id);
        return memberRoles.some((roleId) => moduleConfig?.bypass?.role?.includes(roleId));
    }

    _buildListHelpers() {
        const listApi = {
            embed: async (client, message, lang, listKey, page, itemsPerPage) => {
                const data = await client.schema.guild.get(client, message.guild);
                const { totalEntries, usersInList } = await listApi.paginationData(client, message, listKey, page, itemsPerPage);

                let content = '';
                await Promise.all(
                    usersInList.map(async (userData) => {
                        try {
                            const user = await client.users.fetch(userData.target);
                            content += `- ${user.tag} (${client.schema.path().id[lang.current]}: ${user.id})\n`;
                        } catch {
                            content += `- ${client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${userData.target})\n`;
                        }
                    })
                );

                if (!content) {
                    content = client.schema.path().command.list.embeds.fields.value.none[lang.current];
                }

                return {
                    color: data.color,
                    fields: [{
                        name: client.schema.path().command.list.embeds.fields.name[lang.current]
                            .replace('<wish>', client.schema.path().command.list.name[listKey][lang.current])
                            .replace('<length>', totalEntries.length),
                        value: `\`\`\`md\n${content}\n\`\`\``,
                    }],
                };
            },

            manager: async (client, message, lang, listKey) => {
                let page = 1;
                const itemsPerPage = 5;
                const fetchPaginationData = () => listApi.paginationData(client, message, listKey, page, itemsPerPage);

                const editMessage = async (i) => {
                    const { totalEntries, totalPages, usersInList } = await fetchPaginationData();
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        listApi.embed(client, message, lang, listKey, page, itemsPerPage),
                        listApi.component.componentMenu(client, lang, page, totalPages, usersInList, listKey, totalEntries),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], components: updatedComponents });
                };

                const initialPage = await fetchPaginationData();
                const msg = await message.reply({
                    embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                    components: await listApi.component.componentMenu(
                        client, lang, page, initialPage.totalPages, initialPage.usersInList, listKey, initialPage.totalEntries
                    ),
                });
                await this.update.action(client, message.guild, { author: message.user.id, wish: listKey, createdAt: Date.now(), type: 'manager' });

                const collector = msg.createMessageComponentCollector({ filter: (interaction) => interaction.message.id === msg.id });
                let timeoutDuration = 60000;
                let timeout;
                const startTimeout = () => {
                    timeout = setTimeout(async () => {
                        const disabledComponents = await client.component.disable(msg);
                        try { await msg.edit({ components: disabledComponents }); } catch {}
                    }, timeoutDuration);
                };
                startTimeout();

                collector.on('collect', async (i) => {
                    if (i.user.id !== message.user.id) {
                        await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color: (await client.schema.guild.get(client, message.guild)).color }], ephemeral: true });
                        return i.deferUpdate();
                    }
                    await i.message.edit({ components: [await client.component.load()] });

                    const currentPageData = await fetchPaginationData();
                    const actions = {
                        addmenu: async () => i.message.edit({
                            embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                            components: await listApi.component.componentAddMenu(client, lang, page, currentPageData.totalPages, message),
                        }),
                        rmvmenu: async () => i.message.edit({
                            embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                            components: await listApi.component.componentRemoveMenu(client, lang, page, currentPageData.totalPages, currentPageData.usersInList),
                        }),
                        infomenu: async () => i.message.edit({
                            embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                            components: await listApi.component.componentInfoMenu(client, lang, page, currentPageData.totalPages, currentPageData.usersInList),
                        }),
                        add: async () => {
                            await Promise.all(
                                i.values.map(async (userId) => {
                                    try {
                                        const user = await client.users.fetch(userId);
                                        const exists = await listApi.entry(client, message, user, listKey);
                                        if (!exists) {
                                            await listApi.create(client, message, user, listKey, client.schema.path().nonereason[lang.current]);
                                        }
                                    } catch (error) {
                                        await client.error.event(client, { name: listKey }, error);
                                    }
                                })
                            );
                            await editMessage(i);
                        },
                        rmv: async () => {
                            await Promise.all(
                                i.values.map(async (userId) => {
                                    const user = await client.users.fetch(userId);
                                    await listApi.delete(client, message, user, listKey);
                                })
                            );
                            if ((await fetchPaginationData()).usersInList.length === 0 && page > 1) page--;
                            await editMessage(i);
                        },
                        info: async () => {},
                        clear: async () => { await listApi.clear(client, message, listKey); page = 1; await editMessage(i); },
                        return: async () => editMessage(i),
                        next: async () => { page++; await editMessage(i); },
                        prev: async () => { page--; await editMessage(i); },
                        nextrmv: async () => {
                            page++;
                            const nextData = await fetchPaginationData();
                            await i.message.edit({
                                embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                                components: await listApi.component.componentRemoveMenu(client, lang, page, nextData.totalPages, nextData.usersInList),
                            });
                        },
                        prevrmv: async () => {
                            page--;
                            const prevData = await fetchPaginationData();
                            await i.message.edit({
                                embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                                components: await listApi.component.componentRemoveMenu(client, lang, page, prevData.totalPages, prevData.usersInList),
                            });
                        },
                        nextinfo: async () => {
                            page++;
                            const nextData = await fetchPaginationData();
                            await i.message.edit({
                                embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                                components: await listApi.component.componentInfoMenu(client, lang, page, nextData.totalPages, nextData.usersInList),
                            });
                        },
                        previnfo: async () => {
                            page--;
                            const prevData = await fetchPaginationData();
                            await i.message.edit({
                                embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                                components: await listApi.component.componentInfoMenu(client, lang, page, prevData.totalPages, prevData.usersInList),
                            });
                        },
                    };

                    if (actions[i.customId]) {
                        await actions[i.customId]();
                        clearTimeout(timeout);
                        timeoutDuration += 30000;
                        startTimeout();
                        try { await i.deferUpdate(); } catch {}
                    }
                });
            },

            list: async (client, message, lang, listKey) => {
                let page = 1;
                const itemsPerPage = 15;
                const fetchPaginationData = () => listApi.paginationData(client, message, listKey, page, itemsPerPage);

                const editMessage = async (i) => {
                    const { totalPages, usersInList } = await fetchPaginationData();
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        listApi.embed(client, message, lang, listKey, page, itemsPerPage),
                        listApi.component.list(page, totalPages, usersInList),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], components: updatedComponents });
                };

                const initialPage = await fetchPaginationData();
                const msg = await message.reply({
                    embeds: [await listApi.embed(client, message, lang, listKey, page, itemsPerPage)],
                    components: await listApi.component.list(page, initialPage.totalPages, initialPage.usersInList),
                });
                await this.update.action(client, message.guild, { author: message.user.id, wish: listKey, createdAt: Date.now(), type: 'list' });

                const collector = msg.createMessageComponentCollector({ filter: (interaction) => interaction.message.id === msg.id });
                let timeoutDuration = 60000;
                let timeout;
                const startTimeout = () => {
                    timeout = setTimeout(async () => {
                        const disabledComponents = await client.component.disable(msg);
                        try { await msg.edit({ components: disabledComponents }); } catch {}
                    }, timeoutDuration);
                };
                startTimeout();

                collector.on('collect', async (i) => {
                    if (i.user.id !== message.user.id) {
                        await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color: (await client.schema.guild.get(client, message.guild)).color }], ephemeral: true });
                        return i.deferUpdate();
                    }
                    await i.message.edit({ components: [await client.component.load()] });

                    const { totalPages } = await fetchPaginationData();
                    const actions = {
                        clear: async () => { await listApi.clear(client, message, listKey); page = 1; await editMessage(i); },
                        return: async () => editMessage(i),
                        next: async () => { page++; await editMessage(i); },
                        prev: async () => { page--; await editMessage(i); },
                        min: async () => { page = 1; await editMessage(i); },
                        max: async () => { page = totalPages; await editMessage(i); },
                    };

                    if (actions[i.customId]) {
                        await actions[i.customId]();
                        clearTimeout(timeout);
                        timeoutDuration += 30000;
                        startTimeout();
                        try { await i.deferUpdate(); } catch {}
                    }
                });
            },

            paginationData: async (client, message, listKey, page, itemsPerPage) => {
                const data = await client.schema.guild.get(client, message.guild);
                const totalEntries = data[listKey].filter((entry) => entry.target);
                const totalPages = Math.ceil(totalEntries.length / itemsPerPage);
                const start = (page - 1) * itemsPerPage;
                return {
                    totalEntries,
                    totalPages,
                    usersInList: totalEntries.slice(start, start + itemsPerPage),
                };
            },

            remove: async (client, message, lang, args, listKey) => {
                const isBlacklist = listKey === 'blacklist';
                const user = await this.get.user(client, message, args[0], 'user');
                await listApi.delete(client, message, user, listKey);

                if (isBlacklist) {
                    try {
                        await message.guild.bans.remove(user.id, client.schema.path().command.list.reason[lang.current]);
                    } catch (error) {
                        await client.error.event(client, { name: listKey }, error);
                    }
                }

                await this.update.action(client, message.guild, { author: message.user.id, target: user.id, wish: listKey, createdAt: Date.now(), type: 'remove' });
                await this.set.message(client, message, `\`✅\` **[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>) ${client.schema.path().command.list.remove[lang.current]} ${client.schema.path().command.list.name[listKey][lang.current]}**`);
            },

            add: async (client, message, lang, args, listKey) => {
                const isBlacklist = listKey === 'blacklist';
                const reason = args?.slice(1)?.join(' ') || client.schema.path().nonereason[lang.current];
                const user = await this.get.user(client, message, args[0], 'user');

                if (user === null) {
                    return this.set.message(client, message, `\`❌\` **${client.schema.path().command.moderator.ban.user[lang.current]}**`);
                }

                const member = await this.get.member(message, user.id);
                if (isBlacklist && member !== null) {
                    const owner = await message.guild.fetchOwner();
                    if (owner.id === member.id) {
                        return this.set.message(client, message, `\`❌\` **${client.schema.path().command.moderator.ban.owner[lang.current]}**`);
                    }
                    if (!(await this.get.position(member, 'MEMBER'))) {
                        return this.set.message(client, message, `\`❌\` **${client.schema.path().command.moderator.delrole.position[lang.current]}**`);
                    }
                }

                await listApi.create(client, message, user, listKey, reason);

                if (isBlacklist && member) {
                    try {
                        await member.ban({ reason: client.schema.path().command.list.reason[lang.current] });
                    } catch (error) {
                        await client.error.event(client, { name: listKey }, error);
                    }
                }

                await this.update.action(client, message.guild, { author: message.user.id, target: user.id, wish: listKey, createdAt: Date.now(), reason, type: 'add' });
                await this.set.message(client, message, `\`✅\` **[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>) ${client.schema.path().command.list.add[lang.current]} ${client.schema.path().command.list.name[listKey][lang.current]}**`);
            },

            entry: async (client, message, user, listKey) => {
                const data = await client.schema.guild.get(client, message.guild);
                return data[listKey].some((entry) => entry.target === user.id);
            },

            create: async (client, message, user, listKey, reason) => {
                const data = await client.schema.guild.get(client, message.guild);

                if (listKey === 'blacklist') {
                    try {
                        const member = message.guild.members.cache.get(user.id) || (await message.guild.members.fetch(user.id)) || false;
                        if (member) await member.ban({ reason: client.schema.path().command.list.reason[data.lang.current] });
                    } catch (error) {
                        await client.error.event(client, { name: listKey }, error);
                    }
                }

                if (listKey === 'blacklistrank') {
                    try {
                        const member = message.guild.members.cache.get(user.id) || (await message.guild.members.fetch(user.id)) || false;
                        if (member) await member.roles.remove(member.roles.cache.filter((r) => r.id !== message.guild.id), client.schema.path().command.list.reason[data.lang.current]);
                    } catch (error) {
                        await client.error.event(client, { name: listKey }, error);
                    }
                }

                data[listKey].push({
                    target: user.id,
                    author: message.user.id,
                    createdAt: Date.now(),
                    reason,
                });
                await client.schema.guild.update(client, message.guild, data);
            },

            delete: async (client, message, user, listKey) => {
                const data = await client.schema.guild.get(client, message.guild);
                const idx = data[listKey].findIndex((entry) => entry.target === user.id);
                if (idx !== -1) data[listKey].splice(idx, 1);

                if (listKey === 'blacklist') {
                    try {
                        await message.guild.members.unban(user.id, client.schema.path().command.list.reason[data.lang.current]);
                    } catch (error) {
                        await client.error.event(client, { name: listKey }, error);
                    }
                }

                await client.schema.guild.update(client, message.guild, data);
            },

            clear: async (client, message, listKey) => {
                let count = 0;
                const data = await client.schema.guild.get(client, message.guild);
                data[listKey] = data[listKey].filter((entry) => {
                    if (entry.target) {
                        count++;
                        return false;
                    }
                    return true;
                });
                await client.schema.guild.update(client, message.guild, data);
                return count;
            },

            component: {
                list: async (page, totalPages) => {
                    const prevPage = new ButtonBuilder().setCustomId('prev').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
                    const nextPage = new ButtonBuilder().setCustomId('next').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);
                    const pageList = new ButtonBuilder().setCustomId('page').setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
                    const minPage = new ButtonBuilder().setCustomId('min').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('page_first')).setDisabled(page === 1);
                    const maxPage = new ButtonBuilder().setCustomId('max').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('page_last')).setDisabled(page === totalPages || totalPages === 0);
                    return [new ActionRowBuilder().addComponents(minPage, prevPage, pageList, nextPage, maxPage)];
                },

                componentMenu: async (client, lang, page, totalPages, usersInList) => {
                    const prevPage = new ButtonBuilder().setCustomId('prev').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
                    const addMenu = new ButtonBuilder().setCustomId('addmenu').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('add_create'));
                    const removeMenu = new ButtonBuilder().setCustomId('rmvmenu').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('remove_minus')).setDisabled(usersInList.length === 0);
                    const nextPage = new ButtonBuilder().setCustomId('next').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);
                    const pageList = new ButtonBuilder().setCustomId('page').setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
                    const reg = new ButtonBuilder().setCustomId('reg').setStyle(ButtonStyle.Secondary).setDisabled(true).setEmoji(emojiService.resolve('settings_gear'));
                    const info = new ButtonBuilder().setCustomId('infomenu').setStyle(ButtonStyle.Primary).setEmoji(emojiService.resolve('search_info')).setDisabled(usersInList.length === 0);
                    const spacer = new ButtonBuilder().setCustomId('set').setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel('‎');

                    return [
                        new ActionRowBuilder().addComponents(prevPage, addMenu, removeMenu, nextPage),
                        new ActionRowBuilder().addComponents(pageList, reg, info, spacer),
                    ];
                },

                componentInfoMenu: async (client, lang, page, totalPages, usersInList) => {
                    const selectMenu = new StringSelectMenuBuilder()
                        .setCustomId('info')
                        .setPlaceholder('Select a user')
                        .setMinValues(0)
                        .setMaxValues(1)
                        .addOptions(
                            await Promise.all(
                                usersInList.map(async (entry) => {
                                    try {
                                        const userData = await client.users.fetch(entry.target);
                                        const label = userData.tag.length > 50 ? `${userData.tag.substring(0, 47)}...` : userData.tag;
                                        return { label: `${label} (ID: ${userData.id})`, value: `${userData.id}` };
                                    } catch {
                                        return { label: `${entry.target} (ID: ${entry.target})`, value: `${entry.target}` };
                                    }
                                })
                            )
                        );

                    const pageList = new ButtonBuilder().setCustomId('page').setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
                    const returnMenu = new ButtonBuilder().setCustomId('return').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.toComponent('return_back'));
                    const prevPage = new ButtonBuilder().setCustomId('previnfo').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
                    const nextPage = new ButtonBuilder().setCustomId('nextinfo').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);

                    return [
                        new ActionRowBuilder().addComponents(selectMenu),
                        new ActionRowBuilder().addComponents(pageList, returnMenu, prevPage, nextPage),
                    ];
                },

                componentRemoveMenu: async (client, lang, page, totalPages, usersInList) => {
                    const removeMenu = new StringSelectMenuBuilder()
                        .setCustomId('rmv')
                        .setPlaceholder('Select a user')
                        .setMinValues(0)
                        .setMaxValues(Math.max(1, usersInList.length))
                        .addOptions(
                            await Promise.all(
                                usersInList.map(async (entry) => {
                                    try {
                                        const userData = await client.users.fetch(entry.target);
                                        const label = userData.tag.length > 50 ? `${userData.tag.substring(0, 47)}...` : userData.tag;
                                        return { label: `${label} (ID: ${userData.id})`, value: `${userData.id}` };
                                    } catch {
                                        return { label: `${entry.target} (ID: ${entry.target})`, value: `${entry.target}` };
                                    }
                                })
                            )
                        );

                    const pageList = new ButtonBuilder().setCustomId('page').setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
                    const returnMenu = new ButtonBuilder().setCustomId('return').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.toComponent('return_back'));
                    const clear = new ButtonBuilder().setCustomId('clear').setStyle(ButtonStyle.Primary).setEmoji(emojiService.toComponent('delete_trash'));
                    const prevPage = new ButtonBuilder().setCustomId('prevrmv').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_left')).setDisabled(page === 1);
                    const nextPage = new ButtonBuilder().setCustomId('nextrmv').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('arrow_right')).setDisabled(page === totalPages || totalPages === 0);

                    return [
                        new ActionRowBuilder().addComponents(removeMenu),
                        new ActionRowBuilder().addComponents(pageList, returnMenu, clear, prevPage, nextPage),
                    ];
                },

                componentAddMenu: async (client, lang, page, totalPages, message) => {
                    const members = message.guild.members.cache;
                    const maxUsers = members.size > 25 ? 25 : Math.max(1, members.size);

                    const addMenu = new UserSelectMenuBuilder()
                        .setCustomId('add')
                        .setPlaceholder('Select users')
                        .setMinValues(1)
                        .setMaxValues(maxUsers);

                    const pageList = new ButtonBuilder().setCustomId('page').setStyle(ButtonStyle.Secondary).setDisabled(true).setLabel(`${page}/${totalPages === 0 ? '1' : totalPages}`);
                    const returnMenu = new ButtonBuilder().setCustomId('return').setStyle(ButtonStyle.Secondary).setEmoji(emojiService.resolve('return_back'));

                    return [
                        new ActionRowBuilder().addComponents(addMenu),
                        new ActionRowBuilder().addComponents(pageList, returnMenu),
                    ];
                },
            },
        };

        return listApi;
    }
}

module.exports = CommandService;
