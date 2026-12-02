module.exports = {
    name: 'vocinfo',
    description: "Display server voice activity statistics",
    usage: 'vocinfo',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: ['vc'],
    dm: false,
    type: 1,

    async execute(client, message, lang, color, prefix, args) {
        let streamingCount = 0;
        let mutedCount = 0;
        let deafCount = 0;
        let videoCount = 0;

        await message.guild.channels.fetch()
        const channels = await message.guild.channels.cache.filter(c => c.type === 2);

        let mostActiveChannel = null;
        let maxMembers = 0;

        if (channels.size === 0) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].size[lang.current]}**`);
        }

        channels.forEach(channel => {
            const memberCount = channel.members.size;

            if (memberCount > maxMembers) {
                maxMembers = memberCount;
                mostActiveChannel = channel;
            }

            channel.members.forEach(member => {
                if (member.voice.streaming) streamingCount++;
                if (member.voice.selfDeaf || member.voice.serverDeaf) deafCount++;
                if (member.voice.selfMute || member.voice.serverMute) mutedCount++;
                if (member.voice.selfVideo) videoCount++;
            });
        });

        const totalMembersInVoice = channels.reduce((count, channel) => count + channel.members.size, 0);

        const vocInfo = {
            totalMembersInVoice: `> - ${client.schema.path().command[this.category][this.name].embed.totalMembersInVoice[lang.current]}: ${totalMembersInVoice} ${totalMembersInVoice > 1 ? client.schema.path().command[this.category][this.name].embed.users[lang.current] : client.schema.path().command[this.category][this.name].embed.user[lang.current]}`,
            mutedCount: `> - ${client.schema.path().command[this.category][this.name].embed.mutedCount[lang.current]}: ${mutedCount} ${mutedCount > 1 ? client.schema.path().command[this.category][this.name].embed.users[lang.current] : client.schema.path().command[this.category][this.name].embed.user[lang.current]}`,
            deafCount: `> - ${client.schema.path().command[this.category][this.name].embed.deafCount[lang.current]}: ${deafCount} ${deafCount > 1 ? client.schema.path().command[this.category][this.name].embed.users[lang.current] : client.schema.path().command[this.category][this.name].embed.user[lang.current]}`,
            videoCount: `> - ${client.schema.path().command[this.category][this.name].embed.videoCount[lang.current]}: ${videoCount} ${videoCount > 1 ? client.schema.path().command[this.category][this.name].embed.users[lang.current] : client.schema.path().command[this.category][this.name].embed.user[lang.current]}`,
            streamingCount: `> - ${client.schema.path().command[this.category][this.name].embed.streamingCount[lang.current]}: ${streamingCount} ${streamingCount > 1 ? client.schema.path().command[this.category][this.name].embed.users[lang.current] : client.schema.path().command[this.category][this.name].embed.user[lang.current]}`,
            mostActiveChannel: `> - ${client.schema.path().command[this.category][this.name].embed.mostActiveChannel[lang.current]}: ${mostActiveChannel ? `<#${mostActiveChannel.id}> ${mostActiveChannel ? mostActiveChannel.members.size : ''} ${mostActiveChannel.members.size > 1 ? client.schema.path().command[this.category][this.name].embed.users[lang.current] : client.schema.path().command[this.category][this.name].embed.user[lang.current]}` : client.schema.path().none[lang.current]}`,
        }

        let menus = [];

        if (mostActiveChannel !== null) {
            menus.push({
                type: 2, style: 5, url: `https://discord.com/channels/${message.guild.id}/${mostActiveChannel.id}`,
                label: client.schema.path().command[this.category][this.name].label[lang.current],
            });
        }

        const embed = {
            author: {
                name: `・${message.guild.name} (${totalMembersInVoice})`,
                icon_url: message.guild.iconURL({ dynamic: false })
            },
            description: `**${Object.values(vocInfo).join('\n')}**`,
            color: color,
            footer: { text: '💖 UwUhq' },
        };

        const row = {  type: 1, components: menus };

        try {
            await message.reply({ embeds: [embed], components: menus.length ? [row] : [] });
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    }
};
