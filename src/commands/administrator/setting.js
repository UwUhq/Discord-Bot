module.exports = {
    name: 'setting',
    description: "Manage server bot settings",
    usage: 'setting',
    permission: ['Administrator'],
    category: 'administrator',
    perm: [],
    context: false,
    dev: false,
    aliases: ['settings'],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        const Image = client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');

        let data = await client.schema.guild.get(client, message.guild);
        let page = false

        const editMessage = async (i, f = false) => {
            data = await client.schema.guild.get(client, message.guild);
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.setting.embed(client, lang, data, message, color),
                client.build.setting.component(client, lang, data, message, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
        };

        const simpleEmbed = (text) => { return { description : `${text}`, color: color, }};

        const action = { author: message.user.id, command: this.name, createdAt: Date.now(), };
        const msg = await message.reply({ embeds: [await client.build.setting.embed(client, lang, data, message, color)], components: await client.build.setting.component(client, lang, data, message), files: [Image] });
        await client.command.update.action(client, message.guild, action);
        const collector = msg.createMessageComponentCollector({ filter: interaction => interaction.message.id === msg.id });
        let timeoutDuration = 60000;
        let timeout;
        function startTimeout() { timeout = setTimeout(async () => { const disabledComponents = await client.component.disable(msg); try { await msg.edit({ components: disabledComponents }); } catch {} }, timeoutDuration); }
        startTimeout();

        collector.on('collect', async (i) => {
            if (i.user.id !== message.user.id) {
                await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[data.lang.current]}**`, color }], ephemeral: true });
                return i.deferUpdate();
            }
            await i.message.edit({ components: [await client.component.load()] });

            const actions = {
                next: async () => { await editMessage(i, true); page = true; ;},
                back: async () => { await editMessage(i, false); page = false; ;},
                permission: async () => { data.messages.permission = !data.messages.permission; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                color: async () => {
                    const colorsInLanguage = getColorsInLanguage(client, data.lang);
                    const Msg = await message.channel.send({ embeds: [simpleEmbed(`\`⌛\` **${client.schema.path().command.administrator.setting.collector.action.color.message[data.lang.current]} ${colorsInLanguage}**`)] });
                    i.deferUpdate();
                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (response === null) {
                            Msg.delete();
                            await editMessage(i);
                            const timeoutMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.color.expire[data.lang.current]}**`)] });
                            setTimeout(() => timeoutMsg.delete(), 5000);
                            return;
                        }

                        if (response.toLowerCase() === "cancel") {
                            Msg.delete();
                            await editMessage(i);
                            const cancelMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.color.cancel[data.lang.current]}**`)] });
                            setTimeout(() => cancelMsg.delete(), 5000);
                            return;
                        }

                        if (!client.schema.path().color?.[response.toLowerCase()]?.[data.lang.current]) {
                            Msg.delete();
                            await editMessage(i);
                            const cancelMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.color.cancel[data.lang.current]}**`)] });
                            setTimeout(() => cancelMsg.delete(), 5000);
                            return;
                        }

                        Msg.delete();
                        const colorInt = parseInt(client.schema.path().color?.[response.toLowerCase()]?.hex, 16);
                        data = await client.schema.guild.get(client, message.guild);
                        data.color = colorInt;
                        color = colorInt
                        await client.schema.guild.update(client, message.guild, data);
                        const successMsg = await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${client.schema.path().command.administrator.setting.collector.action.color.success[data.lang.current]}**`)] });
                        setTimeout(() => successMsg.delete(), 5000);
                        await editMessage(i);

                    } catch (error) {
                        Msg.delete();
                        await editMessage(i);
                        const errorMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.color.error[data.lang.current]}**`)] }); setTimeout(() => errorMsg.delete(), 5000);
                        await client.error.event(client, { name: this.name }, error);
                    }
                },
                prefix: async () => {
                    const Msg = await message.channel.send({ embeds: [simpleEmbed(`\`⌛\` **${client.schema.path().command.administrator.setting.collector.action.prefix.message[data.lang.current]}**`)] });
                    i.deferUpdate();
                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (response === null) {
                            Msg.delete();
                            await editMessage(i);
                            const timeoutMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.prefix.expire[data.lang.current]}**`)] });
                            setTimeout(() => timeoutMsg.delete(), 5000);
                            return;
                        }

                        if (response.toLowerCase() === "cancel") {
                            Msg.delete();
                            await editMessage(i);
                            const cancelMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.prefix.cancel[data.lang.current]}**`)] });
                            setTimeout(() => cancelMsg.delete(), 5000);
                            return;
                        }

                        Msg.delete();
                        data = await client.schema.guild.get(client, message.guild);
                        data.prefix = response;
                        prefix = response
                        await client.schema.guild.update(client, message.guild, data);
                        const successMsg = await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${client.schema.path().command.administrator.setting.collector.action.prefix.success[data.lang.current]}**`)] });
                        setTimeout(() => successMsg.delete(), 5000);
                        await editMessage(i);

                    } catch (error) {
                        Msg.delete();
                        await editMessage(i);
                        const errorMsg = await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${client.schema.path().command.administrator.setting.collector.action.prefix.error[data.lang.current]}**`)] }); setTimeout(() => errorMsg.delete(), 5000);
                        await client.error.event(client, { name: this.name }, error);
                    }
                },
                response: async () => { data.messages.response.current = i.values[0]; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                style: async () => { data.messages.style.current = i.values[0]; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                lang: async () => { data.lang.current = i.values[0]; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
            };

            if (actions[i.customId]) {
                await actions[i.customId]();
                clearTimeout(timeout);
                timeoutDuration += 30000;
                startTimeout();
                try { await i.deferUpdate(); } catch {}
            }
        });
    }
};

function getColorsInLanguage(client, lang) {
    const colorNames = [];
    for (const color in client.schema.path().color) {
        if (client.schema.path().color[color][lang.current]) {
            colorNames.push(client.schema.path().color[color][lang.current]);
        }
    }
    return colorNames.join(", ");
}
