module.exports = {
    name: 'channel',
    description: "Display detailed information about a channel",
    usage: 'channel [channel]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'channel', description: 'channel', required: false, type: 7 },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const channel = await client.command.get.channel(client, message, args[0], 'channel') || message.channel;

        if (channel === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].channel[lang.current]}**`);

        const categorie = channel.parent;
        const status = { false: "`❌`", true: "`✔️`" };

        const capitalizeFirstLetter = (str) => str.charAt(0).toUpperCase() + str.slice(1);

        const permissionsLabels = {
            text: {
                [client.PermissionsBitField.Flags.ViewChannel]: capitalizeFirstLetter(client.schema.path().permission.list.ViewChannel[lang.current]),
                [client.PermissionsBitField.Flags.SendMessages]: capitalizeFirstLetter(client.schema.path().permission.list.SendMessages[lang.current]),
                [client.PermissionsBitField.Flags.ManageMessages]: capitalizeFirstLetter(client.schema.path().permission.list.ManageMessages[lang.current]),
                [client.PermissionsBitField.Flags.ReadMessageHistory]: capitalizeFirstLetter(client.schema.path().permission.list.ReadMessageHistory[lang.current]),
                [client.PermissionsBitField.Flags.MentionEveryone]: capitalizeFirstLetter(client.schema.path().permission.list.MentionEveryone[lang.current]),
                [client.PermissionsBitField.Flags.EmbedLinks]: capitalizeFirstLetter(client.schema.path().permission.list.EmbedLinks[lang.current]),
                [client.PermissionsBitField.Flags.AttachFiles]: capitalizeFirstLetter(client.schema.path().permission.list.AttachFiles[lang.current]),
                [client.PermissionsBitField.Flags.UseExternalEmojis]: capitalizeFirstLetter(client.schema.path().permission.list.UseExternalEmojis[lang.current]),
                [client.PermissionsBitField.Flags.AddReactions]: capitalizeFirstLetter(client.schema.path().permission.list.AddReactions[lang.current]),
                [client.PermissionsBitField.Flags.ManageChannels]: capitalizeFirstLetter(client.schema.path().permission.list.ManageChannels[lang.current])
            },
            voice: {
                [client.PermissionsBitField.Flags.Connect]: capitalizeFirstLetter(client.schema.path().permission.list.Connect[lang.current]),
                [client.PermissionsBitField.Flags.Speak]: capitalizeFirstLetter(client.schema.path().permission.list.Speak[lang.current]),
                [client.PermissionsBitField.Flags.MuteMembers]: capitalizeFirstLetter(client.schema.path().permission.list.MuteMembers[lang.current]),
                [client.PermissionsBitField.Flags.DeafenMembers]: capitalizeFirstLetter(client.schema.path().permission.list.DeafenMembers[lang.current]),
                [client.PermissionsBitField.Flags.MoveMembers]: capitalizeFirstLetter(client.schema.path().permission.list.MoveMembers[lang.current]),
                [client.PermissionsBitField.Flags.UseVAD]: capitalizeFirstLetter(client.schema.path().permission.list.UseVAD[lang.current]),
                [client.PermissionsBitField.Flags.ManageChannels]: capitalizeFirstLetter(client.schema.path().permission.list.ManageChannels[lang.current])
            }
        };

        let finalPermissions = [];
        channel.permissionOverwrites.cache.forEach(overwrite => {
            const target = overwrite.type === 0
                ? message.guild.roles.cache.get(overwrite.id)
                : message.guild.members.cache.get(overwrite.id);

            Object.entries({ ...permissionsLabels.text, ...permissionsLabels.voice }).forEach(([flag, label]) => {
                const allowed = overwrite.allow.has(flag);
                const denied = overwrite.deny.has(flag);
                if (allowed || denied) {
                    finalPermissions.push(`${allowed ? '✔️' : '❌'} ${label} ↪ ${target.name || target.user.tag}`);
                }
            });
        });

        const permissionOverwrite = channel.permissionOverwrites.cache.get(message.guild.id);
        const channelPermissions = permissionOverwrite ? new client.PermissionsBitField(permissionOverwrite.allow.bitfield) : new client.PermissionsBitField();

        const isTextOrVoice = channel.type === 0 || channel.type === 5 || channel.type === 2 || channel.type === 4;
        if (isTextOrVoice) {
            const permissionsToCheck = channel.type === 2
                ? { ...permissionsLabels.text, ...permissionsLabels.voice }
                : permissionsLabels.text;

            Object.entries(permissionsToCheck).forEach(([flag, label]) => {
                finalPermissions.push(`${channelPermissions.has(BigInt(flag)) ? '✔️' : '❌'} ${label}`);
            });
        }

        let menus = [];

        if ([0, 5, 2].includes(channel.type)) {
            menus.push({
                type: 2, style: 5, url: `https://discord.com/channels/${message.guild.id}/${channel.id}`,
                label: client.schema.path().command[this.category][this.name].label[lang.current],
            });
        }

        const detail = {
            createdAt: `\`🕖\`${client.schema.path().command[this.category][this.name].embed.createdAt[lang.current]} <t:${Math.floor(new Date(channel?.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(channel?.createdAt).getTime() / 1000)}:T>`,
            name: `> - ${client.schema.path().command[this.category][this.name].embed.name[lang.current]}: #${channel.name}`,
            id: `> - ${client.schema.path().id[lang.current]}: ${channel.id}`,
            description: `> - ${client.schema.path().command[this.category][this.name].embed.description[lang.current]}: ${channel.topic || client.schema.path().command[this.category][this.name].embed.description.none[lang.current]}`,
        };

        const description = {
            0: {
                position: `> - ${client.schema.path().command[this.category][this.name].embed.position[lang.current]} ${categorie ? client.schema.path().command[this.category][this.name].embed.position.category[lang.current] : ''}: ${channel.position + 1}`,
                categorie: `> - ${client.schema.path().command[this.category][this.name].embed.category[lang.current]}: ${categorie ? `${categorie.name} (${client.schema.path().id[lang.current]}: ${categorie.id})` : "`❌`"}`,
                threads: `> - ${client.schema.path().command[this.category][this.name].embed.threads[lang.current]}: ${channel.threads?.cache.size || '0'}`,
                nsfw: `> - ${client.schema.path().command[this.category][this.name].embed.nsfw[lang.current]}: ${status[channel.nsfw]}`,
            },
            5: {
                position: `> - ${client.schema.path().command[this.category][this.name].embed.position[lang.current]} ${categorie ? client.schema.path().command[this.category][this.name].embed.position.category[lang.current] : ''}: ${channel.position + 1}`,
                categorie: `> - ${client.schema.path().command[this.category][this.name].embed.category[lang.current]}: ${categorie ? `${categorie.name} (${client.schema.path().id[lang.current]}: ${categorie.id})` : "`❌`"}`,
                threads: `> - ${client.schema.path().command[this.category][this.name].embed.threads[lang.current]}: ${channel.threads?.cache.size || '0'}`,
                nsfw: `> - ${client.schema.path().command[this.category][this.name].embed.nsfw[lang.current]}: ${status[channel.nsfw]}`,
            },
            2: {
                position: `> - ${client.schema.path().command[this.category][this.name].embed.position[lang.current]} ${categorie ? client.schema.path().command[this.category][this.name].embed.position.category[lang.current] : ''}: ${channel.position + 1}`,
                categorie: `> - ${client.schema.path().command[this.category][this.name].embed.category[lang.current]}: ${categorie ? `${categorie.name} (${client.schema.path().id[lang.current]}: ${categorie.id})` : "`❌`"}`,
                bitrate: `> - ${client.schema.path().command[this.category][this.name].embed.bitrate[lang.current]}: ${channel.bitrate / 1000} kbps`,
                voice: `> - ${client.schema.path().command[this.category][this.name].embed.voice[lang.current]}: ${channel.members.size}`,
                userLimit: `> - ${client.schema.path().command[this.category][this.name].embed.userLimit[lang.current]}: ${channel.userLimit === 0 ? client.schema.path().command[this.category][this.name].embed.userLimit.none[lang.current] : `${channel.userLimit}`}`,
            },
            4: {
                position: `> - ${client.schema.path().command[this.category][this.name].embed.position[lang.current]}: ${channel.position + 1}`,
                channel: `> - ${client.schema.path().command[this.category][this.name].embed.channel[lang.current]}${channel?.children?.size > 1 ? client.schema.path().command[this.category][this.name].embed.channel.channels[lang.current] : ''}: ${channel?.children?.size ?? 'N/A'}`,
            },
        };

        let embed = {
            Title: client.schema.path().command[this.category][this.name].embed.title[lang.current],
            description: '**' + Object.values(detail).filter(Boolean).join('\n') + "\n" + Object.values(description[channel.type]).filter(Boolean).join('\n') + '**',
            color: color,
            fields: []
        };

        embed.fields.push({
            name: client.schema.path().command[this.category][this.name].embed.permissions[lang.current],
            value: `\`\`\`diff\n${finalPermissions.length > 0 ? finalPermissions.join('\n') : client.schema.path().command[this.category][this.name].embed.permissions.none[lang.current]}\`\`\``
        });

        const row = {  type: 1, components: menus };

        try {
            await message.reply({ embeds: [embed], components: menus.length ? [row] : [] });
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    }
};
