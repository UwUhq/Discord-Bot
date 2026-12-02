module.exports = {
    name: 'action',
    description: "View the action history of a user or the server",
    usage: 'action <user>',
    permission: ['Administrator'],
    category: 'administrator',
    perm: ['ownerlist'],
    context: true,
    dev: false,
    aliases: ['actions'],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6, },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const data = await client.schema.guild.get(client, message.guild);

        const generateActionPages = async (actions) => {
            const count = 4;
            const actionlist = await Promise.all(actions.map(async (action, index) => {
                const expire = action?.expireAt ? `\n\`⌛\`${client.schema.path().command.administrator.action.expireAt[lang.current].replace("<expire>", `${new Date(action.expireAt) < new Date() ? "~~" : ""}<t:${Math.floor(new Date(action.expireAt).getTime() / 1000)}:d>${new Date(action.expireAt) < new Date() ? "~~" : ""} ${new Date(action.expireAt) < new Date() ? "~~" : ""}<t:${Math.floor(new Date(action.expireAt).getTime() / 1000)}:T>${new Date(action.expireAt) < new Date() ? "~~" : ""}`)}` : "";
                const duration = (action?.sanction === 'TIMEOUT') ? `(${client.schema.path().command.administrator.panel.embeds.fields.value.duration[lang.current]}: ${await client.build.formatTime(data.antiraid[action?.module].duration, client, lang)})` : '';

                const author = action?.author !== undefined ? await client.users.fetch(action?.author) : '';
                const target = action?.target !== undefined ? await client.users.fetch(action?.target) : '';
                const bot = action?.bot !== undefined ? await client.users.fetch(action?.bot) : '';

                const changes = action?.changes ? (action?.changes.map(change =>{
                    return `   ・ ${client.schema.path().command?.administrator?.action?.details?.server?.[change.key]?.[lang.current] ?? client.schema.path().unknown[lang.current]}`
                }).join('\n')) : '';

                const actionDetails = {
                    ...(action?.module !== undefined ? { module: `${client.schema.path().command.administrator.action.details.module[lang.current]}: ${action?.perm !== undefined && action?.perm === true ? client.schema.path().command.administrator.panel.module.antichannelupdatepermission[lang.current] : client.schema.path().command.administrator.panel.module[action?.module][lang.current].replace("<size>", action?.size)}`+"\n" } : {}),
                    ...(action?.command !== undefined ? { command: `${client.schema.path().command.administrator.action.details.command[lang.current]}: ${action?.current !== undefined && action?.size !== undefined ? `${action?.size}/${action?.current} `:""}/${action?.command} ${action?.type !== undefined ? action?.type : "" }`+"\n" } : {}),
                    ...(action?.author !== undefined ? { author: `${client.schema.path().command.administrator.action.details.author[lang.current]}: ${author.username || client.schema.path().unknown[lang.current]}#${author.discriminator || "0"} (${client.schema.path().id[lang.current]}: ${action?.author})`+"\n" } : {}),
                    ...(action?.changes !== undefined ? { changes: `${client.schema.path().command.administrator.action.details.edit[lang.current]}: \n${changes}`+"\n" } : {}),
                    ...(action?.bot !== undefined ? { bot: `${client.schema.path().command.administrator.action.details.bot[lang.current]}: ${bot?.username || client.schema.path().unknown[lang.current]}#${bot?.discriminator || "0"} (${client.schema.path().id[lang.current]}: ${action?.bot})`+"\n" } : {}),
                    ...(action?.target !== undefined ? { target: `${client.schema.path().command.administrator.action.details.target[lang.current]}: ${target.username || client.schema.path().unknown[lang.current]}#${target.discriminator || "0"} (${client.schema.path().id[lang.current]}: ${action?.target})`+"\n" } : {}),
                    ...(action?.role !== undefined ? { role: `${client.schema.path().command.administrator.action.details.role[lang.current]}: ${await message.guild.roles.cache.get(action?.role)?.name || action?.role?.name || client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${action?.role?.id ? action?.role?.id : action?.role})`+"\n" } : {}),
                    ...(action?.thread !== undefined ? { thread: `${client.schema.path().command.administrator.action.details.thread[lang.current]}: #${await message.guild.channels.cache.get(action?.thread)?.name || action?.thread?.name || client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${action?.thread?.id ? action?.thread?.id : action?.thread})`+"\n" } : {}),
                    ...(action?.channel !== undefined ? { channel: `${client.schema.path().command.administrator.action.details.channel[lang.current]}: #${await message.guild.channels.cache.get(action?.channel)?.name || action?.channel?.name || client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${action?.channel?.id ? action?.channel?.id : action?.channel})`+"\n" } : {}),
                    ...(action?.new !== undefined ? { new: `${client.schema.path().command.administrator.action.details.new[lang.current]}: ${action?.new?.name || client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${action?.new?.id ? action?.new?.id : action?.new})`+"\n" } : {}),
                    ...(action?.old !== undefined ? { old: `${client.schema.path().command.administrator.action.details.old[lang.current]}: ${action?.old?.name || client.schema.path().unknown[lang.current]} (${client.schema.path().id[lang.current]}: ${action?.old?.id ? action?.old?.id : action?.old})`+"\n" } : {}),
                    ...(action?.current !== undefined && action?.count !== undefined ? { limite: `${client.schema.path().command.administrator.action.details.limit[lang.current]}: ${action?.current}/${action?.count}`+"\n" } : {}),
                    ...(action?.sanction !== undefined ? { sanction: `${client.schema.path().command.administrator.action.details.sanction[lang.current]}: ${client.schema.path().command.administrator.panel.sanction[action?.sanction][lang.current]} ${duration}`+"\n" } : {}),
                    ...(action?.react !== undefined ? { react: `${client.schema.path().command.administrator.action.details.react[lang.current]}: ${action?.react === "NONE" ? client.schema.path().none[lang.current] : `${action?.current !== undefined && action?.size !== undefined ? `${action?.size}/${action?.current} `:""}${client.schema.path().command.administrator.panel.action[action?.react][lang.current]} ${action?.destined ? client.schema.path().command.administrator.panel.action[action?.destined][lang.current] : ""}`}`+"\n" } : {}),
                    ...(action?.reason !== undefined ? { reason: `${client.schema.path().command.administrator.action.details.reason[lang.current]}: ${action?.reason}`+"\n" } : {}),
                    ...(action?.permission !== undefined ? { permission: `${client.schema.path().command.administrator.action.details.permission[lang.current]}: ${action?.permission ? client.schema.path().command.administrator.action.details.enable[lang.current] : client.schema.path().command.administrator.action.details.disable[lang.current]}`+"\n" } : {}),
                };

                return `\`⚙️\`**${client.schema.path().command.administrator.action.actions[lang.current].replace("<number>", index + 1)}**\n\`🕖\`${client.schema.path().command.administrator.action.createdAt[lang.current].replace("<date>", `<t:${Math.floor(new Date(action.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(action.createdAt).getTime() / 1000)}:T>`)}${expire}\n\`\`\`fix\n${Object.values(actionDetails).join('')}\`\`\``;
            }));
            const pages = [];
            for (let i = 0; i < actionlist.length; i += count) {
                pages.push(actionlist.slice(i, i + count).join('\n'));
            }
            return pages;
        };

        const user = await client.command.get.user(client, message, args[0], 'user');
        const filtrer = user !== null ? data.action.filter(action => action.author === user.id) : data.action;

        if (!filtrer || filtrer.length === 0 || data.action === undefined || data.action === null) {
            return await client.command.set.message(client, message, `\`❌\` **${user !== null ? client.schema.path().command.administrator.action.user.noaction[lang.current] : client.schema.path().command.administrator.action.all.noaction[lang.current]}**`);
        }

        filtrer.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        const pages = await generateActionPages(filtrer);
        let page = 1;
        const totalPages = pages.length || 1;

        const editMessage = async (i, f = false) => {
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.action.embed(client, lang, color, page, pages, filtrer, user),
                client.build.action.component(client, lang, message, page, totalPages, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], components: updatedComponents });
        };

        const msg = await message.reply({ embeds: [await client.build.action.embed(client, lang, color, page, pages, filtrer, user)], components: await client.build.action.component(client, lang, message, page, totalPages), });
        await client.command.update.action(client, message.guild, { author: message.user.id, ...(user !== null ? { target: user.id } : {}), command: this.name, createdAt: Date.now(), });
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
                min: async () => { page = 1; await i.message.edit(await editMessage(i)); },
                next: async () => { page++; await i.message.edit(await editMessage(i)); },
                prev: async () => { page--; await i.message.edit(await editMessage(i)); },
                max: async () => { page = totalPages; await i.message.edit(await editMessage(i)); },
            };

            if (actions[i.customId]) {
                await actions[i.customId]();
                clearTimeout(timeout);
                timeoutDuration += 30000;
                startTimeout();
                try {
                    await i.deferUpdate();
                } catch(error) { }
            }
        });
    },
};
