module.exports = {
    name: 'unban',
    description: "Revoke a user ban from the server",
    usage: 'unban [user/all] <reason>',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'BanMembers'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'type', description: 'type', required: false, type: 3, choices: [{ name: 'all', value: 'all' }] },
        { name: 'user', description: 'user', required: false, type: 6 },
        { name: 'reason', description: 'reason', required: false, type: 3 },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const reason = await client.command.get.string(client, message, args?.slice(1)?.join(' '), 'reason') || client.schema.path().nonereason[lang.current];
        const type = await client.command.get.string(client, message, args[0], 'type');

        if (type === 'all') {
            const bans = await message.guild.bans.fetch();
            const successBans = [];
            const failedBans = [];

            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 1);

            for (const [userId, banInfo] of bans) {
                try {
                    await message.guild.members.unban(userId, reason);
                    successBans.push(banInfo.user);
                } catch {
                    failedBans.push(banInfo.user);
                }
            }

            await client.command.update.action(client, message.guild, { author: message.user.id, command: this.name, createdAt: Date.now(), size: successBans.length, current: bans.size, type: type, reason: reason });
            return await client.command.set.message(client, message,
                successBans.length
                    ? `\`✅\` **${client.schema.path().command[this.category][this.name].all.success[lang.current].replace("<revokeds>", successBans.length > 1 ? client.schema.path().revokeds[lang.current] : '').replace("<bans>", successBans.length > 1 ? client.schema.path().bans[lang.current] : '').replace("<amount>", successBans.length)}**`
                    : `\`❌\` **${client.schema.path().command[this.category][this.name].all.none[lang.current]}**`
            );
        }

        const user = await client.command.get.user(client, message, args[0], 'user').catch(() => null);
        let userId = null
        try {
            userId = user !== null ? user.id : args[0].replace(/[<@!>]/g, '').catch(() => null);
        } catch (error) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);
        }

        if (!userId || isNaN(userId)) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);
        }

        try {
            const ban = await message.guild.bans.fetch(userId).catch(() => null);
            if (!ban) {
                return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].ban[lang.current]}**`);
            }

            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 0);
            await message.guild.members.unban(userId, { reason: reason });
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason });
            const use = await client.command.get.user(client, message, userId).catch(() => null);
            return client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category][this.name].success[lang.current].replace("<user>", `[\`${user !== null ? user.tag : use.tag}\`](<https://discordapp.com/users/${userId}>)`)}**`);
        } catch (error) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
