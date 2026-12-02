module.exports = {
    name: 'timeout',
    description: "Temporarily mute/timeout a server member",
    usage: 'timeout [user] [time] <reason>',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ModerateMembers'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: true, type: 6 },
        { name: 'time', description: 'time', required: false, type: 3 },
        { name: 'reason', description: 'reason', required: false, type: 3 },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.user[lang.current]}**`);

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.member[lang.current]}**`);

        const owner = await message.guild.fetchOwner();
        if (owner.id === member.id) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.owner[lang.current]}**`);

        const position = await client.command.get.position(member, "MEMBER");
        if (!position) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.position[lang.current]}**`);

        if (member.permissions.has("Administrator")) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.permission[lang.current]}**`);

        const time = await client.build.convertToMs(await client.command.get.string(client, message, args[1], 'time')  || '1h', client, lang);
        if (!time) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.time[lang.current]}**`);

        try {
            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 0);
            await member.timeout(time, reason);
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason, expireAt: new Date().setTime(new Date().getTime() + time) });
            return await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category].timeout.success[lang.current].replace("<time>", await client.build.formatTime(time, client, lang)).replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].timeout.error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
