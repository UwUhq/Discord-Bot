module.exports = {
    name: 'kick',
    description: "Kick a member from the server",
    usage: 'kick [user] <reason>',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'KickMembers'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: true, type: 6, },
        { name: 'reason', description: 'reason', required: false, type: 3, },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const reason = await client.command.get.string(client, message, args?.slice(1)?.join(' '), 'reason') || client.schema.path().nonereason[lang.current];
        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].kick.user[lang.current]}**`)

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].kick.member[lang.current]}**`);

        const owner = await message.guild.fetchOwner();
        if (owner.id === member.id) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].kick.owner[lang.current]}**`);

        const position = await client.command.get.position(member, "MEMBER")
        if (!position) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].kick.position[lang.current]}**`);

        try {
            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 0);
            await member.kick(member.id, reason);
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason });
            return await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category].kick.success[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].kick.error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
