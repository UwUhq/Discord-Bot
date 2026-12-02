module.exports = {
    name: 'timeoutinfo',
    description: "View active timeout details for a member",
    usage: 'timeoutinfo [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ModerateMembers', 'UseExternalEmojis', 'ViewAuditLog'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].member[lang.current]}**`);

        if (!member.isCommunicationDisabled()) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].timeout[lang.current]}**`);
        }

        async function findTimeoutAuthor(guild, userId) {
            let foundExecutor = null;
            let lastLogTimestamp = null;

            while (!foundExecutor) {
                const fetchedLogs = await guild.fetchAuditLogs({
                    type: 24,
                    limit: 100,
                    before: lastLogTimestamp,
                });

                const entries = fetchedLogs.entries.filter(entry => entry.target.id === userId);
                if (entries.size > 0) {
                    const log = entries.first();
                    foundExecutor = log;
                    break;
                }

                if (fetchedLogs.entries.size === 0) break;
                lastLogTimestamp = fetchedLogs.entries.last().id;
            }

            return foundExecutor;
        }
        const log = await findTimeoutAuthor(message.guild, user.id);

        const timeoutDetail = {
            createdAt: `\`🕖\`${client.schema.path().command[this.category][this.name].embed.createdAt[lang.current]} <t:${Math.floor(new Date(log?.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(log?.createdAt).getTime() / 1000)}:T>`,
            expireAt: `\`⌛\`${client.schema.path().command[this.category][this.name].embed.expireAt[lang.current]} <t:${Math.floor(new Date(log?.changes[0].new).getTime() / 1000)}:d> <t:${Math.floor(new Date(log?.changes[0].new).getTime() / 1000)}:T>`,
            author: `> - ${client.schema.path().command[this.category][this.name].embed.author[lang.current]}: ${log?.executor ? `[\`${log.executor.tag}\`](<https://discordapp.com/users/${log.executor.id}>)` : client.schema.path().unknown[lang.current]}`,
            target: `> - ${client.schema.path().command[this.category][this.name].embed.target[lang.current]}: [\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`,
            reason: `> - ${client.schema.path().command[this.category][this.name].embed.reason[lang.current]}: \`${log?.reason !== null ? log?.reason : client.schema.path().unknown[lang.current]}\``,
        };

        const embed = {
            author: {
                name: client.schema.path().command[this.category][this.name].embed.title[lang.current],
                icon_url: user.displayAvatarURL({ dynamic: true, size: 512 })
            },
            description: `**${Object.values(timeoutDetail).join('\n')}**`,
            color: color,
        };
        const action = { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now() };
        await client.command.update.action(client, message.guild, action);
        message.reply({ embeds: [embed] });
    },
};
