module.exports = {
    name: 'embed',
    description: "Create and manage custom embeds",
    usage: 'embed',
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

        if (db.embed === undefined) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().reset[lang.current]}**`);
        };

        const Image = client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');
        let messageId = null;
        let embedId = null;

        const editMessage = async (i, f = false) => {
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.embed.embed(client, lang, embedId, message, color),
                client.build.embed.component(client, lang, embedId, message, messageId, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
        };

        const sendMessage = async (context) => {
            const [sendEmbed] = await Promise.all([
                client.build.embed.send(client, message, embedId),
            ]);

            try {
                if (messageId !== null) {
                    const interaction = await message?.channel?.messages?.fetch(messageId).catch(() => null);

                    if (interaction && interaction.edit) {
                        await interaction.edit({ embeds: [sendEmbed] });
                        return;
                    }
                }

                const newMessage = await context.reply({ embeds: [sendEmbed] });
                messageId = newMessage.id;
            } catch (error) {
                await client.error.event(client, { name: this.name }, error);

                context.reply(`\`❌\` <@${message.user.id}>, **${client.schema.path().command.administrator.embed.components.example.error[lang.current]}**`)
                    .then(msg => setTimeout(() => msg.delete(), 5000));
            }
        };

        const simpleEmbed = (text) => {
            return {
              description : `${text}`,
              color: color,
            }
        };

        function validateColor(color) {
            const colorInt = parseInt(color, 16);
            return Math.max(0, Math.min(colorInt, 16777215));
        }

        const updateData = async (db, response) => {
            let data = await client.schema.guild.get(client, message.guild);
            let index = data.embed.find(entry => entry.id === embedId);

            function getProxyIconUrl(originalUrl) {
                const proxyUrl = `https://images-ext-1.discordapp.net/external/${Buffer.from(originalUrl).toString('base64')}/https/${originalUrl}`;
                return proxyUrl;
            }

            if (db === "image" || db === "thumbnail") {
                index.content[db] = {};
                index.content[db].url = getProxyIconUrl(response);
            } else if (db === "author_icon") {
                if (index.content.author === undefined) index.content.author = {};
                index.content.author.icon_url = getProxyIconUrl(response);
            } else if (db === "author_name") {
                if (index.content.author === undefined) index.content.author = {};
                index.content.author.name = response;
            } else if (db === "footer_text") {
                if (index.content.footer === undefined) index.content.footer = {};
                index.content.footer.text = response;
            } else if (db === "footer_icon") {
                if (index.content.footer === undefined) index.content.footer = {};
                index.content.footer.icon_url = getProxyIconUrl(response);
            } else if (db === "copy") {
                index.content = response;
            } else if (db === "color") {
                index.content.color = response;
            } else {
                index.content[db] = response;
            };

            await client.schema.guild.update(client, message.guild, data);
        };

        const msg = await message.reply({
            embeds: [await client.build.embed.embed(client, lang, embedId, message, color)],
            components: await client.build.embed.component(client, lang, embedId, message, messageId),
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

            const json = client.schema.path().command.administrator.embed.MessageCollector;

            const selecteds = {
                title: async () => {
                    const titleMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.title.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            titleMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.title.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            titleMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.title.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.length > 256) {
                            titleMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.title.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("title", response);
                        titleMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.title.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        titleMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.title.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                description: async () => {
                    const descriptionMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.description.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            descriptionMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.description.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            descriptionMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.description.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.length > 4096) {
                            descriptionMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.description.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("description", response);
                        descriptionMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.description.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        descriptionMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.description.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                image: async () => {
                    const imageMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.image.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            imageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.image.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            imageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.image.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        const isValidURL = response.startsWith("http") && response.length <= 2048;
                        if (!isValidURL) {
                            imageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.image.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("image", response);
                        imageMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.image.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        imageMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.image.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                thumbnail: async () => {
                    const thumbnailMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.thumbnail.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            thumbnailMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thumbnail.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            thumbnailMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thumbnail.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        const isValidURL = response.startsWith("http") && response.length <= 2048;
                        if (!isValidURL) {
                            thumbnailMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thumbnail.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("thumbnail", response);
                        thumbnailMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.thumbnail.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        thumbnailMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.thumbnail.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                author_icon: async () => {
                    const author_iconMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.author_icon.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            author_iconMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_icon.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            author_iconMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_icon.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        const isValidURL = response.startsWith("http") && response.length <= 2048;
                        if (!isValidURL) {
                            author_iconMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_icon.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("author_icon", response);
                        author_iconMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.author_icon.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        author_iconMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_icon.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                author_name: async () => {
                    const author_nameMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.author_name.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            author_nameMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_name.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            author_nameMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_name.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.length > 256) {
                            author_nameMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_name.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("author_name", response);
                        author_nameMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.author_name.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        author_nameMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.author_name.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                footer_text: async () => {
                    const footer_textMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.footer_text.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            footer_textMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_text.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            footer_textMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_text.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.length > 2048) {
                            footer_textMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_text.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("footer_text", response);
                        footer_textMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.footer_text.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        footer_textMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_text.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                footer_icon: async () => {
                    const footer_iconMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.footer_icon.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            footer_iconMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_icon.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            footer_iconMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_icon.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        const isValidURL = response.startsWith("http") && response.length <= 2048;

                        if (!isValidURL) {
                            footer_iconMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_icon.length[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("footer_icon", response);
                        footer_iconMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.footer_icon.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        footer_iconMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.footer_icon.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
                color: async () => {
                    const colorMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.color.message[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            colorMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.color.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            colorMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.color.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("color", validateColor(response));
                        colorMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.color.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        colorMsg.delete();
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.color.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                    };
                },
            };

            const actions = {
                iDmenu: async () => { if (i.values[0] === "create") { embedId = await client.build.generateId("EMBED"); await client.build.embed.create(client, lang, message, embedId); await editMessage(i); return; }; embedId = i.values[0]; await editMessage(i); },
                exemple: async () => { try { const interaction = await message?.channel?.messages?.fetch(messageId); if (messageId !== null) { await interaction.delete(); messageId = null; } else { await sendMessage(i.message); } } catch (error) { await client.error.event(client, { name: this.name }, error); } await editMessage(i); },
                delete: async () => { await client.build.embed.delete(client, message, embedId); embedId = null; messageId = null; await editMessage(i); },
                editMenu: async () => { if (selecteds[i.values[0]]) { await selecteds[i.values[0]](); }; },
                copy: async () => {
                    const copyChannelMsg = await message.channel.send({
                        embeds: [simpleEmbed(`\`⌛\` **${json.copy.channel[lang.current]}**`)]
                    });

                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (!response) {
                            copyChannelMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response.toLowerCase() === "cancel") {
                            copyChannelMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        const channelID = response.trim();
                        const targetChannel = await message.guild.channels.fetch(channelID).catch(() => null);

                        if (!targetChannel) {
                            copyChannelMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.targetChannel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        copyChannelMsg.delete();
                        const copyMessageMsg = await message.channel.send({
                            embeds: [simpleEmbed(`\`⌛\` **${json.copy.message[lang.current]}**`)]
                        });

                        const response2 = await client.build.MessageCollector(client, message);

                        if (!response2) {
                            copyMessageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.timeout[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (response2.toLowerCase() === "cancel") {
                            copyMessageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.cancel[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        const messageID = response2.trim();
                        const targetMessage = await targetChannel.messages.fetch(messageID).catch(() => null);

                        if (!targetMessage) {
                            copyMessageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.targetMessage[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        if (!targetMessage?.embeds.length) {
                            copyMessageMsg.delete();
                            await editMessage(i);
                            await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.embed[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                            return;
                        };

                        await updateData("copy", targetMessage.embeds[0]);
                        copyMessageMsg.delete();
                        await message.channel.send({ embeds: [simpleEmbed(`\`✅\` **${json.copy.success[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await editMessage(i);
                    } catch (error) {
                        try {
                            copyMessageMsg.delete();
                            copyChannelMsg.delete();
                        } catch {}
                        await editMessage(i);
                        await message.channel.send({ embeds: [simpleEmbed(`\`❌\` **${json.copy.error[lang.current]}**`)] }).then(msg => setTimeout(() => msg.delete(), 5000));
                        await client.error.event(client, { name: this.name }, error);
                        return;
                    };
                },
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
