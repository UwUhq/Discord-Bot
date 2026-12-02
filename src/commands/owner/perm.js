module.exports = {
    name: 'perm',
    description: "Manage command permissions on the server",
    usage: 'perm',
    permission: ['Administrator'],
    category: 'administrator',
    perm: [],
    context: false,
    dev: false,
    aliases: ['perms'],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        const Image = await client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');

        let data = await client.schema.guild.get(client, message.guild);
        let page = false;
        let cmd = null;
        let perms = data.permission;

        const editMessage = async (i, f = false) => {
            data = await client.schema.guild.get(client, message.guild);
            perms = data.permission
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.perm.embed(client, lang, perms, cmd, message, color),
                client.build.perm.component(client, lang, perms, cmd, message, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
        };

        const action = { author: message.user.id, command: this.name, createdAt: Date.now(), };
        const msg = await message.reply({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.component(client, lang, perms, cmd, message), files: [Image] });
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
                research: async () => {
                    const commandName = await client.build.showModal(i, client.schema.path().command.owner.applications.modal.create.title[lang.current], client.schema.path().command.owner.applications.modal.create.text[lang.current], "command");
                    try { await i.deferUpdate(); } catch(error) { }
                    const command = client.globalCommand.find(cmd => cmd.name === commandName.toLowerCase());

                    if (command) {
                        cmd = command.name;
                    }
                    await editMessage(i);
                },
                context: async () => {
                    const select = ['USER', 'MESSAGE'];

                    for (const value of select) {
                        const state = i.values.includes(value);

                        if (state) {
                            await client.build.contextCommand.create(client.user.id, message.guild.id, cmd, value, client.config.token);
                        } else {
                            await client.build.contextCommand.delete(client.user.id, message.guild.id, cmd, value, client.config.token);
                        }
                    }

                    await editMessage(i);
                },
                back: async () => { cmd = null; await editMessage(i, false); },
                values: async () => { cmd = i.values[0]; await editMessage(i, page); },
                bypass: async () => { perms[cmd].bypass.authorized = i.values; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                state: async () => { perms[cmd].state = !perms[cmd].state; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                independent: async () => { await i.message.edit({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.componentIndependent(client, lang, perms, cmd, message), files: [Image] }); },
                IndependentUser: async () => { const valuesToAdd = i.values.filter(value => !perms[cmd]?.bypass?.independent.includes(value)); if (valuesToAdd.length > 0) { perms[cmd]?.bypass?.independent.push(...valuesToAdd); await client.schema.guild.update(client, message.guild, data); } await i.message.edit({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.componentIndependent(client, lang, perms, cmd, message), files: [Image] }); },
                RemoveIndependentUser: async () => { for (const value of i.values) { const userIndex = perms[cmd]?.bypass?.independent.indexOf(value); if (userIndex > -1) { perms[cmd]?.bypass?.independent.splice(userIndex, 1); } } await client.schema.guild.update(client, message.guild, data); await i.message.edit({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.componentIndependent(client, lang, perms, cmd, message), files: [Image] }); },

                role: async () => { await i.message.edit({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.componentRole(client, lang, perms, cmd, message), files: [Image] }); },
                IndependentRole: async () => { const valuesToAdd = i.values.filter(value => !perms[cmd]?.bypass?.role.includes(value)); if (valuesToAdd.length > 0) { perms[cmd]?.bypass?.role.push(...valuesToAdd); await client.schema.guild.update(client, message.guild, data); } await i.message.edit({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.componentRole(client, lang, perms, cmd, message), files: [Image] }); },
                RemoveIndependentRole: async () => { for (const value of i.values) { const userIndex = perms[cmd]?.bypass?.role.indexOf(value); if (userIndex > -1) { perms[cmd]?.bypass?.role.splice(userIndex, 1); } } await client.schema.guild.update(client, message.guild, data); await i.message.edit({ embeds: [await client.build.perm.embed(client, lang, perms, cmd, message, color)], components: await client.build.perm.componentRole(client, lang, perms, cmd, message), files: [Image] }); },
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
    }
};
