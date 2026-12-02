module.exports = {
    name: 'panel',
    description: "Manage server protection and anti-raid modules",
    usage: 'panel',
    permission: ['Administrator'],
    category: 'administrator',
    perm: [],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        let data = await client.schema.guild.get(client, message.guild);
        let page = false;
        let module = "antibot";
        let antiraid = data.antiraid;
        let Image = await client.build.panel.image(antiraid[module]);

        const editMessage = async (i, f = false) => {
            data = await client.schema.guild.get(client, message.guild);
            antiraid = data.antiraid
            Image = await client.build.panel.image(antiraid[module]);
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.panel.embed(client, lang, antiraid, module, message, color),
                client.build.panel.component(client, lang, antiraid, module, message, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
        };

        const action = { author: message.user.id, command: this.name, createdAt: Date.now(), };
        const msg = await message.reply({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.component(client, lang, antiraid, module, message), files: [Image] });
        await client.command.update.action(client, message.guild, action);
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
                return: async () => { await editMessage(i, page); },
                next: async () => { await editMessage(i, true); page = true; },
                back: async () => { await editMessage(i, false); page = false; },
                values: async () => { module = i.values[0]; page = false; await editMessage(i, page); },
                sanctions: async () => { antiraid[module].type = i.values[0]; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                actions: async () => { antiraid[module].react = i.values[0]; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                bypass: async () => { antiraid[module].bypass.authorized = i.values; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                link: async () => { antiraid[module].link.noauthorized = i.values; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                control: async () => { antiraid[module].control = i.values[0]; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                state: async () => { antiraid[module].state = !antiraid[module].state; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                permission: async () => { antiraid[module].permission.state = !antiraid[module].permission.state; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                interval: async () => { const moduleCount = client.schema.path().command.administrator.panel.count[module][lang.current]; const interval = await client.build.showModal(i, `${client.schema.path().command.administrator.panel.modal.interval.title[lang.current]} ${moduleCount.toLowerCase()}`, `${client.schema.path().command.administrator.panel.modal.interval.text[lang.current]} ${moduleCount.toLowerCase()}`, "interval"); const ms = await client.build.convertToMs(interval, client, lang); if (ms) { antiraid[module].time = ms; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); } else { await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().command.administrator.panel.modal.interval.reply[lang.current]}**`, color }], ephemeral: true }); } },
                maximum: async () => { const moduleCount = client.schema.path().command.administrator.panel.count[module][lang.current]; const count = await client.build.showModal(i, `${client.schema.path().command.administrator.panel.modal.maximum.title[lang.current]} ${moduleCount.toLowerCase()}`, `${client.schema.path().command.administrator.panel.modal.maximum.text[lang.current]} ${moduleCount.toLowerCase()}`, "count"); const filtrerChiffres = count.replace(/[^\d]/g, ''); if (filtrerChiffres.length > 0) { antiraid[module].count = filtrerChiffres; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); } },
                duration: async () => { const duration = await client.build.showModal(i, `${client.schema.path().command.administrator.panel.modal.duration.title[lang.current]}`, `${client.schema.path().command.administrator.panel.modal.duration.text[lang.current]}`, "count"); const ms = await client.build.convertToMs(duration, client, lang); if (ms) { antiraid[module].duration = ms; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); } else { await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().command.administrator.panel.modal.duration.reply[lang.current]}**`, color }], ephemeral: true }); } },
                logs: async () => { await client.build.logManager(client, lang, antiraid, module, message, color, i); await editMessage(i, page); },
                managelog: async () => { await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentChannelLog(client, lang), files: [Image] }); },
                logChannel: async () => { const channelId = await antiraid[module].log.channel; const channel = i.guild.channels.cache.get(channelId); if (channelId && channel && channel?.parentId === data?.category) { await channel.delete(); } if (i.values[0]) { antiraid[module].log.channel = i.values[0]; await client.schema.guild.update(client, message.guild, data); } await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentChannelLog(client, lang), files: [Image] }); },
                ignored: async () => { await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentChannelIgnored(client, lang, antiraid, module, message), files: [Image] }); },
                IgnoredChannel: async () => { const valuesToAdd = i.values.filter(value => !antiraid[module].ignored.includes(value)); if (valuesToAdd.length > 0) { antiraid[module].ignored.push(...valuesToAdd); await client.schema.guild.update(client, message.guild, data); } await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentChannelIgnored(client, lang, antiraid, module, message), files: [Image] }); },
                RemoveIgnoredChannel: async () => { for (const value of i.values) { const channelIndex = antiraid[module].ignored.indexOf(value); if (channelIndex > -1) { antiraid[module].ignored.splice(channelIndex, 1); } } await client.schema.guild.update(client, message.guild, data); await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentChannelIgnored(client, lang, antiraid, module, message), files: [Image] }); },
                independent: async () => { await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentIndependent(client, lang, antiraid, module, message), files: [Image] }); },
                IndependentUser: async () => { const valuesToAdd = i.values.filter(value => !antiraid[module]?.bypass?.independent.includes(value)); if (valuesToAdd.length > 0) { antiraid[module]?.bypass?.independent.push(...valuesToAdd); await client.schema.guild.update(client, message.guild, data); } await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentIndependent(client, lang, antiraid, module, message), files: [Image] }); },
                RemoveIndependentUser: async () => { for (const value of i.values) { const userIndex = antiraid[module]?.bypass?.independent.indexOf(value); if (userIndex > -1) { antiraid[module]?.bypass?.independent.splice(userIndex, 1); } } await client.schema.guild.update(client, message.guild, data); await i.message.edit({ embeds: [await client.build.panel.embed(client, lang, antiraid, module, message, color)], components: await client.build.panel.componentIndependent(client, lang, antiraid, module, message), files: [Image] }); },
                automod: async () => {

                    if (!antiraid[module].automod.state) {
                        const autmod = await client.build.automod.create(client, message, module);
                        if (autmod === null) return await editMessage(i, page);
                        antiraid[module].automod.automodId = autmod.id;
                    } else {
                        await client.build.automod.delete(client, message, module);
                    };

                    antiraid[module].automod.state = !antiraid[module].automod.state;
                    await client.schema.guild.update(client, message.guild, data);

                    await editMessage(i, page);
                },
            };

            if (actions[i.customId]) {
                try {
                    await actions[i.customId]();
                } catch(error) {
                    await editMessage(i, page);
                }
                clearTimeout(timeout);
                timeoutDuration += 30000;
                startTimeout();
                try {
                    await i.deferUpdate();
                } catch {}
            }
        });
    }
};
