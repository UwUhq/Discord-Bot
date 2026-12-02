module.exports = {
    name: 'warnlist',
    description: "Manage warnings for a server member",
    usage: 'warnlist [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageRoles'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: ['warn', 'warns', 'warnlists'],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6, },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const db = await client.schema.guild.get(client, message.guild);

        if (db.warn === undefined) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().reset[lang.current]}**`);
        };

        const user = await client.command.get.user(client, message, args[0], 'user') || message.user;

        let page = 1;
        let itemsPerPage = 2;
        const fetchPaginationData = () => client.build.warnlist.paginationData(client, message, user, page, itemsPerPage);

        const editMessage = async (i) => {
            const { totalEntries, totalPages, warnsInList } = await fetchPaginationData();
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.warnlist.embed(client, message, lang, user, page, itemsPerPage),
                client.build.warnlist.component.componentMenu(client, lang, page, totalPages, warnsInList, user, totalEntries),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], components: updatedComponents });
        };

        const msg = await message.reply({
            embeds: [await client.build.warnlist.embed(client, message, lang, user, page, itemsPerPage)],
            components: await client.build.warnlist.component.componentMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList, user, (await fetchPaginationData()).totalEntries),
        });

        await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, createdAt: Date.now(), type: "manager" });
        const collector = msg.createMessageComponentCollector({ filter: interaction => interaction.message.id === msg.id });
        let timeoutDuration = 60000;
        let timeout;
        function startTimeout() { timeout = setTimeout(async () => { const disabledComponents = await client.component.disable(msg); try { await msg.edit({ components: disabledComponents }); } catch {} }, timeoutDuration); }
        startTimeout();

        collector.on('collect', async (i) => {
            if (i.user.id !== message.user.id) {
                await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color }], ephemeral: true });
                return i.deferUpdate();
            }
            await i.message.edit({ components: [await client.component.load()] });

            const actions = {
                addmenu: async () => await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, itemsPerPage)],
                    components: await client.build.warnlist.component.componentAddMenu(client, lang, page, (await fetchPaginationData()).totalPages, message) }),
                rmvmenu: async () => await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, itemsPerPage)],
                    components: await client.build.warnlist.component.componentRemoveMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList) }),
                infomenu: async () => await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, itemsPerPage)],
                    components: await client.build.warnlist.component.componentInfoMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList) }),
                add: async () => {
                    const reason = i.values[0];

                    if (reason === 'custom') {
                        const custom = await client.build.showModal(i, `${client.schema.path().command.moderator.warnlist.modal.reason.title[lang.current]}`, `${client.schema.path().command.moderator.warnlist.modal.reason.text[lang.current]}`, "custom");

                        await client.build.warnlist.create(client, message, user, custom);
                    } else {
                        await client.build.warnlist.create(client, message, user, client.schema.path().command.moderator.warnlist.reasons[reason][lang.current]);
                    }

                    await editMessage(i);
                },
                rmv: async () => {
                    const selectedUserIds = i.values;
                    await Promise.all(selectedUserIds.map(async (warnId) => {
                        await client.build.warnlist.delete(client, message, user, warnId);
                    }));
                    if ((await fetchPaginationData()).warnsInList.length === 0) page--;
                    await editMessage(i);
                },
                info: async () => {  },
                clear: async () => { await client.build.warnlist.clear(client, message, user); page = 1; await editMessage(i); },
                return: async () => await editMessage(i),
                next: async () => { page++; await editMessage(i); },
                prev: async () => { page--; await editMessage(i); },
                nextrmv: async () => { page++; await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, (await fetchPaginationData()).itemsPerPage)], components: await client.build.warnlist.component.componentRemoveMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList) }); },
                prevrmv: async () => { page--; await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, (await fetchPaginationData()).itemsPerPage)], components: await client.build.warnlist.component.componentRemoveMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList) }); },
                nextinfo: async () => { page++; await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, (await fetchPaginationData()).itemsPerPage)], components: await client.build.warnlist.component.componentInfoMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList) }); },
                previnfo: async () => { page--; await i.message.edit({ embeds: [await client.build.warnlist.embed(client, message, lang, user, page, (await fetchPaginationData()).itemsPerPage)], components: await client.build.warnlist.component.componentInfoMenu(client, lang, page, (await fetchPaginationData()).totalPages, (await fetchPaginationData()).warnsInList) }); }
            };

            if (actions[i.customId]) {
                await actions[i.customId]();
                clearTimeout(timeout);
                timeoutDuration += 30000;
                startTimeout();
                try {
                    await i.deferUpdate();
                } catch {}
            }
        });
    },
};
