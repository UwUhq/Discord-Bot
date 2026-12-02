module.exports = {
    name: 'join',
    description: "Configure welcome settings when a member joins the server",
    usage: 'join',
    permission: ['Administrator'],
    category: 'administrator',
    perm: [],
    context: false,
    dev: false,
    aliases: ['joins'],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const db = await client.schema.guild.get(client, message.guild);

        if (db.join === undefined) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().reset[lang.current]}**`);
        };

        const Image = await client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');

        let data = await client.schema.guild.get(client, message.guild);
        let page = false;
        let messageId = null;

        const editMessage = async (i, f = false) => {
            data = await client.schema.guild.get(client, message.guild);
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.join.embed(client, lang, message, color),
                client.build.join.component(client, lang, message, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
        };

        const simpleEmbed = (text) => {
            return {
              description : `${text}`,
              color: color,
            }
        };

        const msg = await message.reply({
            embeds: [await client.build.join.embed(client, lang, message, color)],
            components: await client.build.join.component(client, lang, message),
            files: [Image]
        });
        await client.command.update.action(client, message.guild, { author: message.user.id, command: this.name, createdAt: Date.now(), });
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
                variable: async () => {
                    try {
                        const interaction = await message?.channel?.messages?.fetch(messageId);

                        if (messageId !== null) {
                            await interaction.delete();
                            messageId = null;
                        } else {
                            const replacements = await client.build.variable(client, null, message, message, true);
                            const variableList = Object.entries(replacements).map(([variableName, replacementFn]) => {
                                return replacementFn().then(replacementValue => {
                                    return variableName !== "lineHeight" ? `・**\`{${variableName}}\`** **=>** **\`${replacementValue}\`**\n-# **┖ ${client.schema.path().command?.administrator?.variable?.var?.[variableName]?.[lang.current]}**\n\n` : "";
                                });
                            });

                            const newMessage = await message.channel.send({
                                embeds: [{
                                    title: `・${client.schema.path().command?.administrator?.variable?.embeds?.title[lang.current]}`,
                                    description: `**${client.schema.path().command?.administrator?.variable?.embeds?.description[lang.current]}**\n\n${(await Promise.all(variableList)).join('')}`,
                                    color: color,
                                }]
                            });
                            messageId = newMessage.id;
                        }
                    } catch (error) {
                        await client.error.event(client, { name: this.name }, error);
                    }

                    await editMessage(i, page);
                },
                messages: async () => {

                    const json = client.schema.path().command.administrator.join.MessageCollector;

                    const messagesMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.messages.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            messagesMsg.delete();
                            await editMessage(i, page);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.messages.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            messagesMsg.delete();
                            await editMessage(i, page);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.messages.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.length > 2000) {
                            messagesMsg.delete();
                            await editMessage(i, page);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.messages.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        let data = await client.schema.guild.get(client, message.guild);
                        data.join.message.content = response;
                        await client.schema.guild.update(client, message.guild, data);
                        messagesMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.messages.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i, page);
                    } catch (error) {
                        messagesMsg.delete();
                        await editMessage(i, page);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.messages.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                thread: async () => {

                    const json = client.schema.path().command.administrator.join.MessageCollector;

                    const threadMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.thread.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            threadMsg.delete();
                            await editMessage(i, page);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thread.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            threadMsg.delete();
                            await editMessage(i, page);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thread.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.length > 100) {
                            threadMsg.delete();
                            await editMessage(i, page);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thread.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        let data = await client.schema.guild.get(client, message.guild);
                        data.join.send.threadName = response;
                        await client.schema.guild.update(client, message.guild, data);
                        threadMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.thread.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i, page);
                    } catch (error) {
                        threadMsg.delete();
                        await editMessage(i, page);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thread.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                state: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.state = !data.join.state;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                delete: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.delete.state = !data.join.delete.state;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                interval: async () => {
                    const interval = await client.build.showModal(i,
                        client.schema.path().command.administrator.panel.modal.interval.title[lang.current],
                        client.schema.path().command.administrator.panel.modal.interval.text[lang.current], "interval");
                        const ms = await client.build.convertToMs(interval, client, lang);
                        if (ms) {
                            let data = await client.schema.guild.get(client, message.guild);
                            data.join.delete.timeout = ms;
                            await client.schema.guild.update(client, message.guild, data);
                            await editMessage(i, page);
                        } else {
                            await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().command.administrator.panel.modal.interval.reply[lang.current]}**`, color }], ephemeral: true });
                        }
                },
                webhook: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.webhook = !data.join.webhook;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                messageTypeMenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.message.type = i.values[0];
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                channelTypeMenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.send.type = i.values[0];
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                channelMenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.send.channel = i.values.length < 1 ? null : i.values[0];
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                roleMenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    data.join.role = i.values.length < 1 ? null : i.values[0];
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                embed: async () => {
                    await i.message.edit({
                        embeds: [await client.build.join.embed(client, lang, message, color)], files: [Image],
                        components: await client.build.join.componentEmbed(client, lang, message)
                    });
                },
                embedMenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.embed.find(index => index.id === i.values[0]);
                    data.join.message.embed = index;
                    await client.schema.guild.update(client, message.guild, data);

                    await i.message.edit({
                        embeds: [await client.build.join.embed(client, lang, message, color)], files: [Image],
                        components: await client.build.join.componentEmbed(client, lang, message)
                    });
                },
                image: async () => {
                    await i.message.edit({
                        embeds: [await client.build.join.embed(client, lang, message, color)], files: [Image],
                        components: await client.build.join.componentImage(client, lang, message)
                    });
                },
                imageMenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === i.values[0]);
                    data.join.message.image = index;
                    await client.schema.guild.update(client, message.guild, data);

                    await i.message.edit({
                        embeds: [await client.build.join.embed(client, lang, message, color)], files: [Image],
                        components: await client.build.join.componentImage(client, lang, message)
                    });
                },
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
