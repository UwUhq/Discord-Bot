module.exports = {
    name: 'backup',
    description: "Manage server backups",
    usage: 'backup',
    permission: ['Administrator'],
    category: 'owner',
    perm: [],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {

        const Image = client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');
        let values = [ 'deleteChannels', 'deleteRoles', 'loadRoles', 'loadChannels', ];
        let data = await client.build.backup.data.get(client);
        let backupId = null;
        let page = false;

        const editMessage = async (i, f = false) => {
            data = await client.build.backup.data.get(client);
            const [updatedEmbed, updatedComponents] = await Promise.all([
                client.build.backup.embed(client, lang, backupId, message, color),
                client.build.backup.component(client, lang, backupId, message, values, f),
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
            embeds: [await client.build.backup.embed(client, lang, backupId, message, color)],
            components: await client.build.backup.component(client, lang, backupId, message, values),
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
                iDmenu: async () => {
                    if (i.values[0] === "create") {
                        backupId = await client.build.generateId("BACKUP");
                        await client.build.backup.create(client, message, backupId);
                        return await editMessage(i, page);
                    };
                    if (i.values[0] === "search") {

                        const BackupId = await client.build.showModal(i, `${client.schema.path().command.owner.backup.modals.title[lang.current]}`, `${client.schema.path().command.owner.backup.modals.text[lang.current]}`, "backup");
                        data = await client.build.backup.data.get(client);
                        const index = data.find(index => index.id === BackupId.toUpperCase());

                        if (BackupId === null || !index) {
                            message.channel.send(`\`❌\` <@${message.author.id}>, **${client.schema.path().command.owner.backup.modals.backup[lang.current]}**`)
                                .then(msg => setTimeout(() => msg.delete(), 2000));
                            return await editMessage(i, page);
                        }
                        backupId = BackupId;
                        return await editMessage(i, page);
                    };
                    backupId = i.values[0];
                    await editMessage(i, page);
                },
                auto: async () => {
                    data = await client.build.backup.data.get(client);
                    let index = data.find(index => index.id === backupId);
                    index.auto = !index.auto
                    await client.build.backup.data.update(client, data);
                    await editMessage(i, page);
                },
                loadMenu: async () => {
                    values = i.values;
                    await editMessage(i, page);
                },
                delete: async () => {
                    await client.build.backup.delete(client, message, backupId);
                    backupId = null;
                    await editMessage(i, page);
                },
                load: async () => {
                    await client.build.backup.load(client, message, lang, backupId, values);
                    await editMessage(i, page);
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
