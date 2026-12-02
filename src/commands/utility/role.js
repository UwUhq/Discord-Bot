module.exports = {
    name: 'role',
    description: "Display detailed information about a role",
    usage: 'role [role]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'role', description: 'role', required: true, type: 8 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        const role = await client.command.get.role(client, message, null, 'role') || await client.command.get.roleArgs(args, message.guild);
        if (role === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].role[lang.current]}**`);

        const capitalizeFirstLetter = (str) => str.charAt(0).toUpperCase() + str.slice(1);
        const permissions = Object.fromEntries(
            Object.entries({
                [client.PermissionsBitField.Flags.Administrator]: client.schema.path().permission.list.Administrator[lang.current],
                [client.PermissionsBitField.Flags.ViewAuditLog]: client.schema.path().permission.list.ViewAuditLog[lang.current],
                [client.PermissionsBitField.Flags.ViewGuildInsights]: client.schema.path().permission.list.ViewGuildInsights[lang.current],
                [client.PermissionsBitField.Flags.ManageGuild]: client.schema.path().permission.list.ManageGuild[lang.current],
                [client.PermissionsBitField.Flags.ManageRoles]: client.schema.path().permission.list.ManageRoles[lang.current],
                [client.PermissionsBitField.Flags.ManageChannels]: client.schema.path().permission.list.ManageChannels[lang.current],
                [client.PermissionsBitField.Flags.KickMembers]: client.schema.path().permission.list.KickMembers[lang.current],
                [client.PermissionsBitField.Flags.BanMembers]: client.schema.path().permission.list.BanMembers[lang.current],
                [client.PermissionsBitField.Flags.CreateInstantInvite]: client.schema.path().permission.list.CreateInstantInvite[lang.current],
                [client.PermissionsBitField.Flags.ManageWebhooks]: client.schema.path().permission.list.ManageWebhooks[lang.current],
                [client.PermissionsBitField.Flags.ManageMessages]: client.schema.path().permission.list.ManageMessages[lang.current],
                [client.PermissionsBitField.Flags.ManageEmojisAndStickers]: client.schema.path().permission.list.ManageEmojisAndStickers[lang.current],
                [client.PermissionsBitField.Flags.SendMessages]: client.schema.path().permission.list.SendMessages[lang.current],
                [client.PermissionsBitField.Flags.SendMessagesInThreads]: client.schema.path().permission.list.SendMessagesInThreads[lang.current],
                [client.PermissionsBitField.Flags.StartEmbeddedActivities]: client.schema.path().permission.list.StartEmbeddedActivities[lang.current],
                [client.PermissionsBitField.Flags.ViewChannel]: client.schema.path().permission.list.ViewChannel[lang.current],
                [client.PermissionsBitField.Flags.ReadMessageHistory]: client.schema.path().permission.list.ReadMessageHistory[lang.current],
                [client.PermissionsBitField.Flags.MentionEveryone]: client.schema.path().permission.list.MentionEveryone[lang.current],
                [client.PermissionsBitField.Flags.UseExternalEmojis]: client.schema.path().permission.list.UseExternalEmojis[lang.current],
                [client.PermissionsBitField.Flags.UseApplicationCommands]: client.schema.path().permission.list.UseApplicationCommands[lang.current],
                [client.PermissionsBitField.Flags.EmbedLinks]: client.schema.path().permission.list.EmbedLinks[lang.current],
                [client.PermissionsBitField.Flags.AttachFiles]: client.schema.path().permission.list.AttachFiles[lang.current],
                [client.PermissionsBitField.Flags.AddReactions]: client.schema.path().permission.list.AddReactions[lang.current],
                [client.PermissionsBitField.Flags.PrioritySpeaker]: client.schema.path().permission.list.PrioritySpeaker[lang.current],
                [client.PermissionsBitField.Flags.Stream]: client.schema.path().permission.list.Stream[lang.current],
                [client.PermissionsBitField.Flags.UseVAD]: client.schema.path().permission.list.UseVAD[lang.current],
                [client.PermissionsBitField.Flags.Connect]: client.schema.path().permission.list.Connect[lang.current],
                [client.PermissionsBitField.Flags.Speak]: client.schema.path().permission.list.Speak[lang.current],
                [client.PermissionsBitField.Flags.MuteMembers]: client.schema.path().permission.list.MuteMembers[lang.current],
                [client.PermissionsBitField.Flags.DeafenMembers]: client.schema.path().permission.list.DeafenMembers[lang.current],
                [client.PermissionsBitField.Flags.MoveMembers]: client.schema.path().permission.list.MoveMembers[lang.current],
                [client.PermissionsBitField.Flags.UseExternalStickers]: client.schema.path().permission.list.UseExternalStickers[lang.current],
                [client.PermissionsBitField.Flags.ManageThreads]: client.schema.path().permission.list.ManageThreads[lang.current],
                [client.PermissionsBitField.Flags.CreatePublicThreads]: client.schema.path().permission.list.CreatePublicThreads[lang.current],
                [client.PermissionsBitField.Flags.CreatePrivateThreads]: client.schema.path().permission.list.CreatePrivateThreads[lang.current],
                [client.PermissionsBitField.Flags.ManageEvents]: client.schema.path().permission.list.ManageEvents[lang.current],
                [client.PermissionsBitField.Flags.ModerateMembers]: client.schema.path().permission.list.ModerateMembers[lang.current],
            }).map(([key, value]) => [key, capitalizeFirstLetter(value)])
        );

        const rolePermissions = new client.PermissionsBitField(role.permissions.bitfield);
        const finalPermissions = Object.entries(permissions)
            .filter(([flag]) => !isNaN(flag) && flag !== undefined)
            .map(([flag, label]) =>
                `${rolePermissions.has(BigInt(flag)) ? '✔️' : '❌'} ${label}`
            );

        let botInfo = "`❌`";
        if (role.tags?.botId) {
            const botUser = await message.guild.members.fetch(role.tags.botId).catch(() => null);
            botInfo = botUser ? `[\`${botUser.user.username}#${botUser.user.discriminator}\`](<https://discord.com/oauth2/authorize?client_id=${botUser.user.id}>) (${client.schema.path().id[lang.current]}: ${botUser.user.id})` : `<@${role.tags.botId}>`;
        }

        const detailsRole = {
            createdAt: `\`🕖\`${client.schema.path().command[this.category][this.name].embed.createdAt[lang.current]} <t:${Math.floor(new Date(role?.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(role?.createdAt).getTime() / 1000)}:T>`,
            name: `> - ${client.schema.path().command[this.category][this.name].embed.name[lang.current]}: ${role.name}`,
            id: `> - ${client.schema.path().id[lang.current]}: ${role.id}`,
            integration: `> - ${client.schema.path().command[this.category][this.name].embed.integration[lang.current]}: ${botInfo}`,
            color: `> - ${client.schema.path().command[this.category][this.name].embed.color[lang.current]}: [\`#${role.hexColor.slice(1)}\`](<https://www.color-hex.com/color/${role.hexColor.slice(1)}>)`,
            member: `> - ${client.schema.path().command[this.category][this.name].embed.member[lang.current]}: ${role.members.size}`,
            mentionable: `> - ${client.schema.path().command[this.category][this.name].embed.mentionable[lang.current]}: \`${role.mentionable ? '✔️' : '❌'}\``,
            position: `> - ${client.schema.path().command[this.category][this.name].embed.position[lang.current]}: ${role.position}`,
            boost: `> - ${client.schema.path().command[this.category][this.name].embed.boost[lang.current]}: \`${role.tags?.premiumSubscriberRole ? `✔️` : `❌`}\``,
            hoist: `> - ${client.schema.path().command[this.category][this.name].embed.hoist[lang.current]}: \`${role.hoist ? '✔️' : '❌'}\``,
        };

        const embed = {
            title: client.schema.path().command[this.category][this.name].embed.title[lang.current],
            description: `**${Object.values(detailsRole).join('\n')}**`,
            fields: [
                { name: client.schema.path().command[this.category][this.name].embed.permissions[lang.current], value: `\`\`\`diff\n${finalPermissions.join('\n')}\`\`\`` },
            ],
            color: color,
            image: { url: 'attachment://pipip.png' }
        }

        try {
            message.reply({ embeds: [embed] });
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`);
        }
    },
};
