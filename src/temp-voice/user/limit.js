module.exports = {
    name: 'limit',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels'],

    async execute(client, context, lang, color, prefix, args) {

        const sendMessage = async (text) => {
            await context.channel.send({ embeds: [{ description: text, color: color }], ephemeral: true })
                .then(msg => setTimeout(() => msg.delete(), 5000));
        };

        if (!context.author) {
            const limit = await client.build.showModal(context, `${client.schema.path().command.administrator.tempvoc.temporary.modals.limit.title[lang.current]}`, `${client.schema.path().command.administrator.tempvoc.temporary.modals.limit.label[lang.current]}`, "limit");

            let responseReceived = false;

            const timeout = setTimeout(async () => {
                if (!responseReceived) {
                    try {
                        await context.deferUpdate();
                    } catch(error) {}
                    await context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
                }
            }, 60000);

            if (limit) {
                responseReceived = true;
                clearTimeout(timeout);
                try {
                    await context.deferUpdate();
                } catch(error) { console.log(error) };
                await context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
                try {
                    await context.member.voice.channel.setUserLimit(limit, client.schema.path().command.administrator.tempvoc.reason[lang.current]);
                    await sendMessage(`\`✅\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.limit[lang.current]} [\`${limit}\`](https://discord.com/channels/${context.guild.id}/${context.member.voice.channel.id}).**`);
                } catch(error) {
                    console.log(error);
                    await sendMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
                }
            }
            return;
        };

        const editMessage = async (text) => {
            await context.reply({ embeds: [{ description: text, color: color }], ephemeral: true });
        };

        const integer = await client.command.get.integer(client, context, args[0], 'integer');
        if (integer === null) return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.integer[lang.current]}**`);

        try {
            await context.member.voice.channel.setUserLimit(integer, client.schema.path().command.administrator.tempvoc.reason[lang.current]);
        } catch(error) {
            console.log(error);
            return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
        }

        await editMessage(`\`✅\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.limit[lang.current]} [\`${integer}\`](https://discord.com/channels/${context.guild.id}/${context.member.voice.channel.id}).**`);
    }
};
