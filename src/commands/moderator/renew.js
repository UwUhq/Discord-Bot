module.exports = {
    name: 'renew',
    description: "Clone and recreate a channel",
    usage: 'renew [channel]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels', 'ManageMessages'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'channel', description: 'channel', required: false, type: 7, channelTypes: [0] },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const channel = await client.command.get.channel(client, message, args[0], 'channel') || message.channel;
        if (channel === null) return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].channel[lang.current]}**`);
        if (channel.type !== 0) return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].channeltype[lang.current]}**`);
        if (channel.id === message.guild.verificationChannelId ||
            channel.id === message.guild.publicUpdatesChannelId ||
            channel.id === message.guild.systemChannelId ||
            channel.id === message.guild.rulesChannelId) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].community[lang.current]}**`);
        }

        const newChannel = await channel.clone({
            name: channel.name,
            permissions: channel.permissionOverwrites,
            type: channel.type,
            topic: channel.topic,
            nsfw: channel.nsfw,
            bitrate: channel.bitrate,
            userLimit: channel.userLimit,
            rateLimitPerUser: channel.rateLimitPerUser,
            position: channel.position,
            rawPosition: channel.rawPosition + 2,
            reason: client.schema.path().command[this.category][this.name].reason[lang.current]
        });

        if (channel?.id !== message.channel.id) {
            client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category][this.name].success[lang.current]}: <#${newChannel.id}> (ID : ${newChannel.id}).**`);
        }

        await client.command.update.action(client, message.guild, { author: message.user.id, command: this.name, createdAt: Date.now(), old: channel, new: newChannel });

        try {
            await channel.delete();
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };

        await client.module.register.channel(client, message.guild);

        try {
            await newChannel.send({ content: `\`✅\` **${client.schema.path().command[this.category][this.name].success[lang.current]} <@${message.user.id}>**`, })
                .then(msg => setTimeout(() => msg.delete(), 5000));
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        };
    },
};
