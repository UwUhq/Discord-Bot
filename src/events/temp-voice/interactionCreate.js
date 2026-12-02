module.exports = {
    name: 'interactionCreate',
    async run (client, interaction) {

        if (interaction.guildId === null || !interaction?.guild) {
            return interaction.reply({
                embeds: [{
                    description: "`❌` **This command is not available in direct messages.**",
                    color: 3092790,
                }],
                ephemeral: true
            });
        };

        const check = await client.build.tempvoc.temporary.check(client, interaction);
        const style = check?.style.includes('panel');

        if (!style) return;

        const data = await client.schema.guild.get(client, interaction.guild);

        if (interaction.customId === 'User_Return') {
            await interaction.deferUpdate();
            interaction.message.edit({ components: await client.build.tempvoc.temporary.component(client, data.lang) });
            return;
        }

        if (interaction?.customId?.startsWith('UserManager_')) {
            await interaction.message.edit({ components: [await client.component.load()] });
            const member = interaction?.guild?.members?.cache?.get(interaction?.values[0]);

            const reply = (description) => interaction.reply({ embeds: [{ description, color: data.color }], ephemeral: true });

            const index = data?.temp.find(index => index?.record?.find(record => record?.channel === interaction?.member?.voice?.channel?.id));
            const entry = index?.record?.find(entry => entry?.channel === interaction?.member?.voice?.channel?.id);
            const ownerChannel = entry.author === interaction?.member?.user?.id;

            const actions = {
                'UserManager_add': async () => {
                    await interaction.member.voice.channel.permissionOverwrites.edit(member, { Connect: true });
                    await reply(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.add[data.lang.current]}**`);
                },
                'UserManager_remove': async () => {
                    await interaction.member.voice.channel.permissionOverwrites.edit(member, { Connect: false });
                    await reply(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.remove[data.lang.current]}**`);
                },
                'UserManager_disconnect': async () =>  {
                    member.voice.disconnect();
                    await reply(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.disconnect[data.lang.current]}**`);
                },
                'UserManager_transfer': async () => {
                    let db = await client.schema.guild.get(client, interaction?.guild);
                    let index = db?.temp.find(index => index?.record?.find(record => record?.channel === interaction.member.voice.channel.id));
                    let entry = index.record.find(entry => entry?.channel === interaction.member.voice.channel.id);
                    entry.author = member.user.id
                    await client.schema.guild.update(client, interaction?.guild, db);

                    await interaction.message.edit({ embeds: [await client.build.tempvoc.temporary.embed(client, data.lang, interaction.member.voice.channel.id, interaction.guild, data.color)] });
                    await reply(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.transfer[data.lang.current]}**`);
                },
            };

            if (ownerChannel) {
                try {
                    await actions[interaction.customId]();
                } catch(error) {
                    await reply(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[data.lang.current]}**`);
                    await client.error.event(client, { name: this.name }, error);
                };
            } else {
                await reply(`\`❌\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.owner[lang.current]}**`);
            };
            try {
                await interaction.deferUpdate();
            } catch(error) {};
            await interaction.message.edit({ components: await client.build.tempvoc.temporary.componentUser(client, data.lang, interaction.customId.split('_')[1]) });
            return;
        };

        if (interaction.customId !== 'Menu_Channel'
        && interaction.customId !== 'Menu_User'
        || interaction.componentType !== 3) return;

        await interaction.message.edit({ components: [await client.component.load()] });

        const color = data.color;
        const prefix = data.prefix;
        const lang = data.lang;

        const cmd = client.tempvocCommand.get(interaction?.values[0]);
        if (interaction.customId !== 'Menu_Channel' && interaction.customId !== 'Menu_User' && !cmd) {
            return client.command.set.message(client, context, `\`❌\` **${client.schema.path().nocommand[lang.current]}**`);
        };

        await client.build.tempvoc.temporary.execute(client, interaction, lang, color, prefix, null, cmd);
    }
};
