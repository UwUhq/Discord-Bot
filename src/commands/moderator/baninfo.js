module.exports = {
    name: 'baninfo',
    description: "View ban details for a user",
    usage: 'baninfo [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'BanMembers', 'UseExternalEmojis', 'ViewAuditLog'],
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

        let user = await client.command.get.user(client, message, args[0], 'user').catch(() => null);
        let userId = null
        try {
            userId = user !== null ? user.id : args[0].replace(/[<@!>]/g, '').catch(() => null);
        } catch (error) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);
        }

        if (!userId || isNaN(userId)) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);
        }

        const ban = await message.guild.bans.fetch(userId).catch(() => null);
        if (!ban) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].ban[lang.current]}**`);
        }

        async function findBanAuthor(guild, userId) {
            let foundExecutor = null;
            let lastLogTimestamp = null;

            while (!foundExecutor) {
                const fetchedLogs = await guild.fetchAuditLogs({
                    type: 22,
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
        const log = await findBanAuthor(message.guild, userId);
        user = await client.users.fetch(userId)

        const banDetail = {
            createdAt: `\`🕖\`${client.schema.path().command[this.category][this.name].embed.createdAt[lang.current]} <t:${Math.floor(new Date(log?.createdAt).getTime() / 1000)}:d> <t:${Math.floor(new Date(log?.createdAt).getTime() / 1000)}:T>`,
            author: `> - ${client.schema.path().command[this.category][this.name].embed.author[lang.current]}: ${log?.executor ? `[\`${log.executor.tag}\`](<https://discordapp.com/users/${log.executor.id}>)` : client.schema.path().unknown[lang.current]}`,
            target: `> - ${client.schema.path().command[this.category][this.name].embed.target[lang.current]}: [\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`,
            reason: `> - ${client.schema.path().command[this.category][this.name].embed.reason[lang.current]}: \`${log?.reason !== null ? log?.reason : client.schema.path().unknown[lang.current]}\``,
        };

        const embed = {
            author: {
                name: client.schema.path().command[this.category][this.name].embed.title[lang.current],
                icon_url: user.displayAvatarURL({ dynamic: true, size: 512 })
            },
            description: `**${Object.values(banDetail).join('\n')}**`,
            color: color,
        };

        const action = { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now() };
        await client.command.update.action(client, message.guild, action);
        message.reply({ embeds: [embed] });
    },
};
