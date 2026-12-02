module.exports = {
    name: 'nick',
    description: "Change a server member nickname",
    usage: 'nick [user] [name]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageNicknames'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: true, type: 6, },
        { name: 'name', description: 'name', required: true, type: 3, },
        { name: 'reason', description: 'reason', required: false, type: 3, },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].nick.user[lang.current]}**`)

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].nick.member[lang.current]}**`);

        const owner = await message.guild.fetchOwner();
        if (owner.id === member.id) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].nick.owner[lang.current]}**`);

        const position = await client.command.get.position(member, "MEMBER")
        if (!position) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].nick.position[lang.current]}**`);

        const name = await client.command.get.string(client, message, args[1], 'name')
        if (name === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].nick.name[lang.current]}**`);

        try {
            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 0);
            await member.setNickname(name, { reason: reason });
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason, nick: name });
            return await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category].nick.success[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].nick.error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
