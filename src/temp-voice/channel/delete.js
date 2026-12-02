module.exports = {
    name: 'delete',
    owner: true,
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels'],

    async execute(client, context, lang, color, prefix, args) {

        try {
            let data = await client.schema.guild.get(client, context.guild);
            let index = data?.temp.find(index => index?.record?.find(record => record?.channel === context?.member?.voice?.channel?.id));
            let channel = context.guild.channels.cache.get(context?.member?.voice?.channel?.id);
            try {
                await channel.delete();
            } catch {};
            index.record.splice(index, 1);
            await client.schema.guild.update(client, context.guild, data);
        } catch(error) {
            console.log(error);
            if (!context.author) {
                try {
                    await context.deferUpdate();
                } catch(error) { console.log(error) };
                context.message.edit({ components: await client.build.tempvoc.temporary.component(client, lang) });
            };
        };
    }
};
