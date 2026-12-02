module.exports = {
    name: 'disconnect',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'MoveMembers'],

    async execute(client, context, lang, color, prefix, args) {

        if (!context.author) {
            await context.deferUpdate();
            context.message.edit({ components: await client.build.tempvoc.temporary.componentUser(client, lang, this.name) });
            return;
        };

        const editMessage = async (text) => {
            await context.reply({ embeds: [{ description: text, color: color }], ephemeral: true });
        };

        const channel = async (author, target) => {
            const data = await client.schema.guild.get(client, author.guild);
            const index = data?.temp?.find(index => index?.record?.find(record => record?.author === author.member?.user?.id));
            const entry = index?.record?.find(entry => entry?.author === author.member?.user?.id);
            const Channel = entry?.author === target?.user?.id

            if (index && entry && Channel) {
                return true;
            };

            return false;
        };

        const user = await client.command.get.user(client, context, args[0], 'user');
        if (user === null) return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.user[lang.current]}**`);

        const member = await client.command.get.member(context, user.id);
        if (member === null) return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.member[lang.current]}**`);

        const voiceChannel = await channel(context, member);
        if (!voiceChannel) return await editMessage(`\`❌\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.voice[lang.current]}**`);

        try {
            member.voice.disconnect();
        } catch(error) {
            console.log(error);
            return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
        }

        await editMessage(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.disconnect[lang.current]}**`);
    }
};
