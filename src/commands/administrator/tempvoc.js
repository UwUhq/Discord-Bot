module.exports = {
    name: 'tempvoc',
    description: "Configure temporary voice channels on the server",
    usage: 'tempvoc',
    permission: ['Administrator'],
    category: 'administrator',
    perm: ['ownerlist'],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const Image = client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');
        let data = await client.schema.guild.get(client, message.guild);
        let tempId = null;
        let page = false;

        const editMessage = async (i, f = false) => {
            data = await client.schema.guild.get(client, message.guild);
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.tempvoc.embed(client, lang, tempId, message, color),
                client.build.tempvoc.component(client, lang, tempId, message, f),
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
            embeds: [await client.build.tempvoc.embed(client, lang, tempId, message, color)],
            components: await client.build.tempvoc.component(client, lang, tempId, message),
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
                return: async () => { await editMessage(i, page); },
                back: async () => { await editMessage(i, false); page = false; },
                styleMenu: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);
                    index.style = i.values;
                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i, page);
                },
                state: async () => { data = await client.schema.guild.get(client, message.guild); let index = data.temp.find(entry => entry.id === tempId); index.state = !index.state; await client.schema.guild.update(client, message.guild, data); await editMessage(i, page); },
                name: async () => {
                    const mentionMsg = await message.channel.send({
                        embeds: [simpleEmbed("`⌛` " + `**${client.schema.path().command.administrator.tempvoc.MessageCollector.message[lang.current].replace("<userid>", message.user.id).replace("<username>", message.user.tag)}**`)]
                    });
                    i.deferUpdate();

                    try {
                        const response = await client.build.MessageCollector(client, message);

                        if (response === null) {
                            mentionMsg.delete();
                            await editMessage(i, page);
                            const timeMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.tempvoc.MessageCollector.expire[lang.current]}**`)]
                            });
                            setTimeout(() => timeMsg.delete(), 5000);
                            return;
                        }

                        if (response.toLowerCase() === "cancel") {
                            mentionMsg.delete();
                            await editMessage(i, page);
                            const cancelMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.tempvoc.MessageCollector.cancel[lang.current]}**`)]
                            });
                            setTimeout(() => cancelMsg.delete(), 5000);
                            return;
                        };

                        if (response.length > 100 || response.length < 1) {
                            mentionMsg.delete();
                            await editMessage(i, page);
                            const invalidResponseMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.tempvoc.MessageCollector.invalid[lang.current]}**`)]
                            });
                            setTimeout(() => invalidResponseMsg.delete(), 5000);
                            return;
                        };

                        data = await client.schema.guild.get(client, message.guild);
                        let index = data.temp.find(entry => entry.id === tempId);
                        index.name = response;
                        await client.schema.guild.update(client, message.guild, data);

                        mentionMsg.delete();
                        await editMessage(i, page);
                        const responseMsg = await message.channel.send({
                            embeds: [simpleEmbed("`✅` " + `**${client.schema.path().command.administrator.tempvoc.MessageCollector.success[lang.current]}**`)]
                        });
                        setTimeout(() => responseMsg.delete(), 5000);

                    } catch (error) {
                        mentionMsg.delete();
                        await editMessage(i, page);
                        const errorMsg = await message.channel.send({
                            embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.tempvoc.MessageCollector.error[lang.current]}**`)]
                        });
                        setTimeout(() => errorMsg.delete(), 5000);
                        await client.error.event(client, { name: this.name }, error);
                    }
                },
                limit: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);

                    if (index.limit !== false) {
                        index.limit = false;
                        await client.schema.guild.update(client, message.guild, data);
                        return await editMessage(i, page);
                    }

                    const json = client.schema.path().command.administrator.tempvoc.modal

                    const limit = await client.build.showModal(i, json.title[lang.current], json.text[lang.current], "limit");
                    const filtrerChiffres = limit.replace(/[^\d]/g, '');

                    if (filtrerChiffres.length > 0) {
                      index.limit = filtrerChiffres;
                      await client.schema.guild.update(client, message.guild, data);
                    };
                    await editMessage(i, page);
                },
                channelMenu: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);
                    let entry = data.temp.find(entry => entry.channel === i.values[0] && entry.id !== tempId);
                    const channel = message.guild.channels.cache.get(i.values[0]);

                    if (entry) {
                        try {
                            const timeMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.tempvoc.already[lang.current]}**`)]
                            });
                            setTimeout(() => timeMsg.delete(), 5000);
                        } catch {}
                        return await editMessage(i, page);
                    }

                    if (channel.parent) {
                      index.channel = channel.id;
                      index.parent = channel.parentId
                      await client.schema.guild.update(client, message.guild, data);
                    } else {
                        try {
                            const timeMsg = await message.channel.send({
                                embeds: [simpleEmbed("`❌` " + `**${client.schema.path().command.administrator.tempvoc.channel[lang.current]}**`)]
                            });
                            setTimeout(() => timeMsg.delete(), 5000);
                        } catch {}
                    };
                    await editMessage(i, page);
                },
                actionMenu: async () => { let index = data.temp.find(entry => entry.id === tempId); if (i.values[0] === "delete") { await client.build.tempvoc.delete(client, message, tempId); tempId = null; return await editMessage(i, page); }; if (i.values[0] === "invisible") { index.invisible = !index.invisible; await client.schema.guild.update(client, message.guild, data); }; if (i.values[0] === "move") { index.move = !index.move; await client.schema.guild.update(client, message.guild, data); }; if (i.values[0] === "permissions") { index.manage = !index.manage; await client.schema.guild.update(client, message.guild, data); }; await editMessage(i, page); },
                iDmenu: async () => {
                    if (i.values[0] === "add") {
                        data = await client.schema.guild.get(client, message.guild);
                        tempId = await client.build.generateId("TEMP");
                        await client.build.tempvoc.create(client, message, tempId);
                        return await editMessage(i, page);
                    };
                    if (i.values[0] === "setup") {
                        data = await client.schema.guild.get(client, message.guild);
                        tempId = await client.build.generateId("TEMP");
                        try {
                            await client.build.tempvoc.setup(client, message, lang, tempId);
                        } catch {
                            tempId = null;
                        }
                        return await editMessage(i, page);
                    };
                    tempId = i.values[0];
                    await editMessage(i, page);
                },
                required: async () => {
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        client.build.tempvoc.embed(client, lang, tempId, message, color),
                        client.build.tempvoc.componentRequired(client, lang, tempId, message),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
                },
                addrequired: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);
                    const valuesToAdd = i.values.filter(value => !index.required.includes(value));
                    if (valuesToAdd.length > 0) {
                        index.required.push(...valuesToAdd);
                        await client.schema.guild.update(client, message.guild, data);
                    }
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        client.build.tempvoc.embed(client, lang, tempId, message, color),
                        client.build.tempvoc.componentRequired(client, lang, tempId, message),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
                },
                removerequired: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);
                    for (const value of i.values) {
                        const roleIndex = index.required.indexOf(value);
                        if (roleIndex > -1) {
                            index.required.splice(roleIndex, 1);
                        };
                    };
                    await client.schema.guild.update(client, message.guild, data);
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        client.build.tempvoc.embed(client, lang, tempId, message, color),
                        client.build.tempvoc.componentRequired(client, lang, tempId, message),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
                },

                prohibited: async () => {
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        client.build.tempvoc.embed(client, lang, tempId, message, color),
                        client.build.tempvoc.componentProhibited(client, lang, tempId, message),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
                },
                addprohibited: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);
                    const valuesToAdd = i.values.filter(value => !index.prohibited.includes(value));
                    if (valuesToAdd.length > 0) {
                        index.prohibited.push(...valuesToAdd);
                        await client.schema.guild.update(client, message.guild, data);
                    }
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        client.build.tempvoc.embed(client, lang, tempId, message, color),
                        client.build.tempvoc.componentProhibited(client, lang, tempId, message),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
                },
                removeprohibited: async () => {
                    data = await client.schema.guild.get(client, message.guild);
                    let index = data.temp.find(entry => entry.id === tempId);
                    for (const value of i.values) {
                        const roleIndex = index.prohibited.indexOf(value);
                        if (roleIndex > -1) {
                            index.prohibited.splice(roleIndex, 1);
                        };
                    };
                    await client.schema.guild.update(client, message.guild, data);
                    const [updatedEmbed, updatedComponents] = await Promise.all([
                        client.build.tempvoc.embed(client, lang, tempId, message, color),
                        client.build.tempvoc.componentProhibited(client, lang, tempId, message),
                    ]);
                    await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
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
