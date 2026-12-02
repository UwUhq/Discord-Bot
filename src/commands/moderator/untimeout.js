module.exports = {
    name: 'untimeout',
    description: "Remove an active timeout from a server member",
    usage: 'untimeout [user/all] <reason>',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ModerateMembers'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: false, type: 6 },
        { name: 'type', description: 'type', required: false, type: 3, choices: [{ name: 'all', value: 'all' }] },
        { name: 'reason', description: 'reason', required: false, type: 3 },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const type = await client.command.get.string(client, message, args[0], 'type');

        if (type === 'all') {
            const members = await message.guild.members.fetch();
            const successMembers = [];
            const failedMembers = [];

            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 1);

            for (const member of members.values()) {
                if (member.isCommunicationDisabled()) {
                    try {
                        await member.timeout(null, reason);
                        successMembers.push(member);
                    } catch {
                        failedMembers.push(member);
                    }
                }
            }

            await client.command.update.action(client, message.guild, { author: message.user.id, command: this.name, createdAt: Date.now(), size: successMembers.length, current: members.size, type: type, reason: reason });
            return await client.command.set.message(client, message,
                successMembers.length
                    ? `\`✅\` **${client.schema.path().command[this.category][this.name].all.success[lang.current].replace("<members>", successMembers.length > 1 ? client.schema.path().members[lang.current] : '').replace("<amount>", successMembers.length)}**`
                    : `\`❌\` **${client.schema.path().command[this.category][this.name].all.none[lang.current]}**`
            );
        };

        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].member[lang.current]}**`);

        if (!member.isCommunicationDisabled()) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].timeout[lang.current]}**`);
        }

        try {
            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 0);
            await member.timeout(null, reason);
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason });
            return client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category][this.name].success[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch (error) {
            return client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
