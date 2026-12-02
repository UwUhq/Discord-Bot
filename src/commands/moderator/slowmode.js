module.exports = {
    name: 'slowmode',
    description: "Configure channel slowmode cooldown duration",
    usage: 'slowmode [channel/all] [time]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageChannels', 'ManageMessages'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'type', description: 'type', required: false, type: 3, choices: [{ name: 'all', value: 'all' }] },
        { name: 'channel', description: 'channel', required: false, type: 7, channelTypes: [0, 2] },
        { name: 'time', description: 'time', required: false, type: 3 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        const type = await client.command.get.string(client, message, args[0], 'type');

        if (type === 'all') {

            let timeInput = await client.command.get.string(client, message, args[1], 'time') || '1h';
            const time = await client.build.convertToSeconds(timeInput, client, lang);
            if (!time) return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].time[lang.current]}**`);

            if (time > 21600 * 1000) {
                return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].sixoclock[lang.current]}**`);
            }

            const humanReadableTime = await client.build.formatTime(time * 1000, client, lang);

            const channels = await message.guild.channels.cache.filter(c => c.type === 0 || c.type === 2);
            const successChannels = [];
            const failedChannels = [];

            for (const channel of channels.values()) {
                try {
                    await channel.setRateLimitPerUser(time, client.schema.path().command[this.category][this.name].reason[lang.current]);
                    successChannels.push(channel);
                } catch(error) {
                    failedChannels.push(channel);
                }
            }

            await client.command.update.action(client, message.guild, { author: message.user.id, command: this.name, createdAt: Date.now(), size: successChannels.length, current: channels.size, type: type });
            await client.module.register.channel(client, message.guild);
            return client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category][this.name].all.success[lang.current].replace("<amount>", successChannels.length).replace("<time>", humanReadableTime).replace("<configs>", successChannels.length !== 1 ? client.schema.path().configs[lang.current] : '').replace("<channels>", successChannels.length !== 1 ? client.schema.path().channels[lang.current] : '')}**`);
        }

        const channel = await client.command.get.channel(client, message, args[0], 'channel') || message.channel;
        if (channel === null) return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].channel[lang.current]}**`);
        if (channel.type !== 0 && channel.type !== 2) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].channeltype[lang.current]}**`);
        }

        let timeInput = await client.command.get.string(client, message, args[1], 'time') || '1h';
        const time = await client.build.convertToSeconds(timeInput, client, lang);
        if (!time) return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].time[lang.current]}**`);

        if (time > 21600 * 1000) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].sixoclock[lang.current]}**`);
        }

        const humanReadableTime = await client.build.formatTime(time * 1000, client, lang);

        try {
            await channel.setRateLimitPerUser(time, client.schema.path().command[this.category][this.name].reason[lang.current]);
            await client.command.update.action(client, message.guild, { author: message.user.id, command: this.name, createdAt: Date.now(), channel: channel });
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };

        await client.module.register.channel(client, message.guild);

        try {
            if (channel.id !== message.channel.id) {
                await channel.send({ content: `\`✅\` **${client.schema.path().command[this.category][this.name].successChannel[lang.current].replace("<time>", humanReadableTime).replace("<user>", `<@${message.user.id}>`)}**`, })
                    .then(msg => setTimeout(() => msg.delete(), 5000));
            }

            return client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category][this.name].success[lang.current].replace("<time>", humanReadableTime)}: <#${channel.id}> (ID : ${channel.id}).**`);
        } catch {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    },
};
