module.exports = {
    name: 'invite',
    description: "Display detailed information about a server invite",
    usage: 'invite [invitation]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'utility',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'invit', description: 'invit', required: true, type: 3 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        const invit = await client.command.get.string(client, message, args[0], 'invit');

        if (!invit) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].invite[lang.current]}**`);
        }

        const invite = await client.fetchInvite(invit);
        if (!invite) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].invalid[lang.current]}**`);
        }

        const guild = invite.guild;
        const channel = invite.channel;

        const inviteDetail = {
            expireAt: `\`⌛\`${client.schema.path().command[this.category][this.name].embed.expireAt[lang.current]} <t:${Math.floor(new Date(invite.expiresAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(invite.expiresAt).getTime() / 1000)}:T>`,
            code: `> - ${client.schema.path().command[this.category][this.name].embed.code[lang.current]}: [\`${invite.code}\`](<https://discord.gg/${invite.code}>)`,
            name: `> - ${client.schema.path().command[this.category][this.name].embed.guild[lang.current]}: ${guild.name} (${client.schema.path().id[lang.current]}: ${guild.id})`,
            channel: `> - ${client.schema.path().command[this.category][this.name].embed.channel[lang.current]}: #${channel.name} (${client.schema.path().id[lang.current]}: ${channel.id})`,
        };

        const embed = {
            author: {
                name: client.schema.path().command[this.category][this.name].embed.title[lang.current],
                icon_url: guild.iconURL({ dynamic: false })
            },
            description: `**${Object.values(inviteDetail).join('\n')}**`,
            color: color,
            image: { url: 'attachment://pipip.png' }
        };

        message.reply({ embeds: [embed] });
    },
};
