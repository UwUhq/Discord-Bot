module.exports = {
    name: 'config',
    description: "Configure global bot modules",
    usage: 'config',
    permission: ['Administrator'],
    category: 'owner',
    perm: [],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        const Image = await client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');

        let data = await client.schema.guild.get(client, message.guild);
        let config = data.config;

        const editMessage = async (i, f = false) => {
            data = await client.schema.guild.get(client, message.guild);
            config = data.config;
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.config.embed(client, lang, config, message, color),
                client.build.config.component(client, lang, config, message, f),
            ]);
            await i.message.edit({ embeds: [updatedEmbed], files: [Image], components: updatedComponents });
        };

        const action = { author: message.user.id, command: this.name, createdAt: Date.now(), };
        const msg = await message.reply({ embeds: [await client.build.config.embed(client, lang, config, message, color)], components: await client.build.config.component(client, lang, config, message), files: [Image] });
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
                bypass: async () => { config.permissions.authorized = i.values; await client.schema.guild.update(client, message.guild, data); await editMessage(i); },
                state: async () => {
                    async function checkModules(data) {
                        for (let module in data.antiraid) {
                            if (data.antiraid.hasOwnProperty(module)) {
                                const moduleState = data.antiraid[module].state;
                                if (moduleState !== true) {
                                    return false;
                                }
                            }
                        }
                        return true;
                    }

                    const allModulesEnabled = await checkModules(data);

                    if (allModulesEnabled) {
                        for (let module in data.antiraid) {
                            if (data.antiraid.hasOwnProperty(module)) {
                                data.antiraid[module].state = false;
                            }
                        }
                    } else {
                        for (let module in data.antiraid) {
                            if (data.antiraid.hasOwnProperty(module)) {
                                data.antiraid[module].state = true;
                            }
                        }
                    }

                    await client.schema.guild.update(client, message.guild, data);
                    await editMessage(i);
                },
                log: async () => {
                    async function checkLogs(data) {
                        for (let module in data.antiraid) {
                            if (data.antiraid.hasOwnProperty(module)) {
                                const logState = data.antiraid[module].log ? data.antiraid[module].log.state : false;
                                if (logState !== true) {
                                    await client.build.logManager(client, lang, data.antiraid, module, message, color, i);
                                }
                            }
                        }
                        return true;
                    }

                    await i.message.edit({ components: [await client.component.load()] });
                    await checkLogs(data);
                    await editMessage(i);
                }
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
