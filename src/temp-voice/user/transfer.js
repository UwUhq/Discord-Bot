module.exports = {
    name: 'transfer',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],

    async execute(client, context, lang, color, prefix, args) {

        if (!context.author) {
            await context.deferUpdate();
            context.message.edit({ components: await client.build.tempvoc.temporary.componentUser(client, lang, this.name) });
            return;
        };

        const editMessage = async (text) => {
            await context.reply({ embeds: [{ description: text, color: color }], ephemeral: true });
        };

        const user = await client.command.get.user(client, context, args[0], 'user');
        if (user === null) return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.user[lang.current]}**`);

        const member = await client.command.get.member(context, user.id);
        if (member === null) return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.member[lang.current]}**`);

        const voiceChannel = await client.build.tempvoc.temporary.channel(client, context, member);
        if (!voiceChannel) return await editMessage(`\`❌\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.voice[lang.current]}**`);

        try {
            let db = await client.schema.guild.get(client, context?.guild);
            let index = db?.temp.find(index => index?.record?.find(record => record?.channel === context.member.voice.channel.id));
            let entry = index.record.find(entry => entry?.channel === context.member.voice.channel.id);
            entry.author = member.user.id
            await client.schema.guild.update(client, context?.guild, db);
        } catch(error) {
            console.log(error);
            return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
        }

        await editMessage(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.transfer[lang.current]}**`);
    }
};
