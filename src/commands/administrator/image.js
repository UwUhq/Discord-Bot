module.exports = {
    name: 'image',
    description: "Create and manage custom images",
    usage: 'image',
    permission: ['Administrator'],
    category: 'administrator',
    perm: [],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const db = await client.schema.guild.get(client, message.guild);

        if (db.image === undefined) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().reset[lang.current]}**`);
        };

        const Image = client.path.resolve(__dirname, '../../../assets/images/background.png');
        let data = false;
        let imageId = null;
        let page = false;
        let select = null;
        let messageId = null;

        const editMessage = async (i, f = false) => {
            const [updatedImage, updatedEmbed, updatedComponents] = await Promise.all([
                client.build.image.image(client, lang, imageId, message, color),
                client.build.image.embed(client, lang, imageId, message, color),
                client.build.image.componentEdit(client, lang, imageId, message, select, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [updatedImage], components: updatedComponents });
        };

        const menuMessage = async (i, f = false) => {
            const [updatedImage, updatedEmbed, updatedComponents] = await Promise.all([
                client.build.image.image(client, lang, imageId, message, color),
                client.build.image.embed(client, lang, imageId, message, color),
                client.build.image.component(client, lang, imageId, message),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [updatedImage], components: updatedComponents });
        };

        const colorMessage = async (i, f = false) => {

        };

        const simpleEmbed = (text) => {
            return {
              description : `${text}`,
              color: color,
            }
        };

        const msg = await message.reply({
            embeds: [await client.build.image.embed(client, lang, imageId, message, color)],
            components: await client.build.image.component(client, lang, imageId, message),
            files: [Image]
        });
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
                next: async () => { await editMessage(i, true); page = true; },
                return: async () => {
                    select = null;
                    await menuMessage(i);
                },
                back: async () => { await editMessage(i, false); page = false; },
                edit: async () => { await editMessage(i, page); },
                iDmenu: async () => {
                    if (i.values[0] === "create") {
                        imageId = await client.build.generateId("IMAGE");
                        await client.build.image.create(client, lang, message, imageId);
                        await menuMessage(i);
                        return
                    };
                    imageId = i.values[0];
                    await menuMessage(i);
                },
                delete: async () => {
                    await client.build.image.delete(client, message, imageId);
                    imageId = null;
                    select = null;
                    await menuMessage(i);
                },
                wide: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);

                    if (select === 'text') {
                        index[select].px += 0.5;
                        await client.schema.guild.update(client, message.guild, data)
                        await editMessage(i, page);
                        return;
                    };

                    index[select].width += 25;
                    index[select].height += 25;
                    await client.schema.guild.update(client, message.guild, data)
                    await editMessage(i, page);
                },
                small: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);

                    if (select === 'text') {
                        index[select].px -= 0.5;
                        await client.schema.guild.update(client, message.guild, data)
                        await editMessage(i, page);
                        return;
                    };

                    index[select].width -= 25;
                    index[select].height -= 25;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                left: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    index[select].x -= 25;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                right: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    index[select].x += 25;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                high: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    index[select].y -= 25;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                down: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    index[select].y += 25;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                rounded: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    index[select].rounded = !index[select].rounded;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                border: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    index[select].borderState = !index[select].borderState;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                Statemenu: async () => {
                    let data = await client.schema.guild.get(client, message.guild);
                    let index = data.image.find(index => index.id === imageId);
                    if (i.values.includes("avatar")) {
                        index.avatar.state = true;
                    } else {
                        index.avatar.state = false;
                    };
                    if (i.values.includes("icon")) {
                        index.icon.state = true;
                    } else {
                        index.icon.state = false;
                    };
                    if (i.values.includes("text")) {
                        index.text.state = true;
                    } else {
                        index.text.state = false;
                    };
                    await client.schema.guild.update(client, message.guild, data);
                    await menuMessage(i);
                },
                Editmenu: async () => {
                    select = i.values[0];
                    await editMessage(i, page);
                },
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
                color: async () => {
                    await colorMessage(i, page);
                },
                text: async () => {
                    const mentionMsg = await message.channel.send({
                        embeds: [simpleEmbed("`⌛` " + `**${client.schema.path().command.administrator.image.messages.text.message[lang.current]}**`)]
                    });
                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (response === null) {
                            mentionMsg.delete();
                            await editMessage(i);
                            const timeMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.text.expire[lang.current]}**`)]
                            });
                            setTimeout(() => timeMsg.delete(), 5000);
                            return;
                        }

                        if (response.toLowerCase() === "cancel") {
                            mentionMsg.delete();
                            await editMessage(i);
                            const cancelMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.text.cancel[lang.current]}**`)]
                            });
                            setTimeout(() => cancelMsg.delete(), 5000);
                            return;
                        }

                        if (response.length >= 400) {
                            mentionMsg.delete();
                            await editMessage(i);
                            const invalidResponseMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.text.invalid[lang.current]}**`)]
                            });
                            setTimeout(() => invalidResponseMsg.delete(), 5000);
                            return;
                        }

                        let data = await client.schema.guild.get(client, message.guild);
                        let index = data.image.find(index => index.id === imageId);
                        index.text.content = response;
                        await client.schema.guild.update(client, message.guild, data);

                        mentionMsg.delete();
                        await editMessage(i);
                        const responseMsg = await message.channel.send({
                            embeds: [simpleEmbed("`✅` " + `**${client.schema.path().command.administrator.image.messages.text.success[lang.current]}**`)]
                        });
                        setTimeout(() => responseMsg.delete(), 5000);

                    } catch (error) {
                        mentionMsg.delete();
                        await editMessage(i);
                        const errorMsg = await message.channel.send({
                            embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.text.error[lang.current]}**`)]
                        });
                        setTimeout(() => errorMsg.delete(), 5000);
                        await client.error.event(client, { name: this.name }, error);
                    }
                },
                font: async () => {
                    const mentionMsg = await message.channel.send({
                        embeds: [simpleEmbed("`⌛` " + `**${client.schema.path().command.administrator.image.messages.font.message[lang.current]}**`)]
                    });
                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (response === null) {
                            mentionMsg.delete();
                            await menuMessage(i);
                            const timeMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.font.expire[lang.current]}**`)]
                            });
                            setTimeout(() => timeMsg.delete(), 5000);
                            return;
                        }

                        if (response.toLowerCase() === "cancel") {
                            mentionMsg.delete();
                            await menuMessage(i);
                            const cancelMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.font.cancel[lang.current]}**`)]
                            });
                            setTimeout(() => cancelMsg.delete(), 5000);
                            return;
                        }

                        if (!response || !response.startsWith("http")) {
                            mentionMsg.delete();
                            await menuMessage(i);
                            const invalidResponseMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.font.invalid[lang.current]}**`)]
                            });
                            setTimeout(() => invalidResponseMsg.delete(), 5000);
                            return;
                        }

                        const img = await fetch(response).then(r => r.arrayBuffer());
                        const base64 = `data:image/png;base64,${Buffer.from(img).toString('base64')}`;
                        let data = await client.schema.guild.get(client, message.guild);
                        let index = data.image.find(index => index.id === imageId);
                        index.font = base64;
                        await client.schema.guild.update(client, message.guild, data);

                        mentionMsg.delete();
                        await menuMessage(i);
                        const responseMsg = await message.channel.send({
                            embeds: [simpleEmbed("`✅` " + `**${client.schema.path().command.administrator.image.messages.font.success[lang.current]}**`)]
                        });
                        setTimeout(() => responseMsg.delete(), 5000);

                    } catch (error) {
                        mentionMsg.delete();
                        await menuMessage(i);
                        const errorMsg = await message.channel.send({
                            embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.image.messages.font.error[lang.current]}**`)]
                        });
                        setTimeout(() => errorMsg.delete(), 5000);
                        await client.error.event(client, { name: this.name }, error);
                    }
                }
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
    }
};
