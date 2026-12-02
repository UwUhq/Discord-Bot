module.exports = {
    name: 'claim',
    owner: false,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],

    async execute(client, context, lang, color, prefix, args) {

        const editMessage = async (text) => {
            await context.reply({ embeds: [{ description: text, color: color }], ephemeral: true });
            if (!context.author) {
                try {
                    await context.deferUpdate();
                } catch(error) { console.log(error) };
                await context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
            }
        };

        const member = context?.guild?.members?.cache?.get(context.user.id);
        const memberChannel = await client.build.tempvoc.temporary.channel(client, context, member);

        if (!memberChannel) {
            await editMessage(`\`❌\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.channel[lang.current]}**`);
            return;
        };

        let data = await client.schema.guild.get(client, context?.guild);
        let index = data?.temp.find(index => index?.record?.find(record => record?.channel === member.voice.channel?.id));
        let entry = index.record.find(entry => entry?.channel === member.voice.channel.id);

        const owner = context?.guild?.members?.cache?.get(entry.author);
        const ownerChannel = await client.build.tempvoc.temporary.channel(client, context, owner);

        if (ownerChannel) {
            await editMessage(`\`❌\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.owneralready[lang.current]}**`);
            return;
        };

        entry.author = member.user.id
        await client.schema.guild.update(client, context?.guild, data);
        await editMessage(`\`✅\` **[\`${member.user.tag}\`](<https://discordapp.com/users/${member.user.id}>) ${client.schema.path().command.administrator.tempvoc.temporary.components.reply.claim[lang.current]}**`);
    }
};
