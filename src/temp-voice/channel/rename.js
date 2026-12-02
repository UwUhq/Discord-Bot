module.exports = {
    name: 'rename',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels'],

    async execute(client, context, lang, color, prefix, args) {

        const sendMessage = async (text) => {
            await context.channel.send({ embeds: [{ description: text, color: color }], ephemeral: true })
                .then(msg => setTimeout(() => msg.delete(), 5000));
        };

        if (!context.author) {
            const name = await client.build.showModal(context, `${client.schema.path().command.administrator.tempvoc.temporary.modals.name.title[lang.current]}`, `${client.schema.path().command.administrator.tempvoc.temporary.modals.name.label[lang.current]}`, "name");

            let responseReceived = false;

            const timeout = setTimeout(async () => {
                if (!responseReceived) {
                    try {
                        await context.deferUpdate();
                    } catch(error) {}
                    await context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
                }
            }, 60000);

            if (name) {
                responseReceived = true;
                clearTimeout(timeout);
                try {
                    await context.deferUpdate();
                } catch(error) { console.log(error) };
                await context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
                try {
                    await context.member.voice.channel.setName(name, client.schema.path().command.administrator.tempvoc.reason[lang.current]);
                    await sendMessage(`\`✅\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.name[lang.current]} [\`${name}\`](https://discord.com/channels/${context.guild.id}/${context.member.voice.channel.id}).**`);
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

        const string = await client.command.get.string(client, context, args[0], 'string');
        if (string === null) return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.string[lang.current]}**`);

        try {
            await context.member.voice.channel.setName(string, client.schema.path().command.administrator.tempvoc.reason[lang.current]);
        } catch(error) {
            console.log(error);
            return await editMessage(`\`❌\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.error[lang.current]}**`);
        }

        await editMessage(`\`✅\` **${client.schema.path().command.administrator.tempvoc.temporary.components.reply.name[lang.current]} [\`${string}\`](https://discord.com/channels/${context.guild.id}/${context.member.voice.channel.id}).**`);
    }
};
