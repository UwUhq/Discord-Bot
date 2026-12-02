module.exports = {
    name: 'private',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels'],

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

        try {
            await context.member.voice.channel.permissionOverwrites.edit(context.guild.roles.everyone, { ViewChannel: false }, client.schema.path().command.administrator.tempvoc.reason[lang.current]);
        } catch(error) {
            console.log(error);
            return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
        }

        await editMessage(`\`✅\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.private[lang.current]}**`);
    }
};
