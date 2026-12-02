module.exports = {
    name: 'remove',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels'],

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

        try {
            await context.member.voice.channel.permissionOverwrites.edit(member, { Connect: false });
        } catch(error) {
            console.log(error);
            return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
        }

        await editMessage(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.remove[lang.current]}**`);
    }
};
