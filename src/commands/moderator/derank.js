module.exports = {
    name: 'derank',
    description: "Remove all roles from a server member",
    usage: 'derank [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageRoles'],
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
        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].user[lang.current]}**`);

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].member[lang.current]}**`);

        const owner = await message.guild.fetchOwner();
        if (owner.id === member.id) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].derank.owner[lang.current]}**`);

        const position = await client.command.get.position(member, "MEMBER")
        if (!position) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].derank.position[lang.current]}**`);

        try {
            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 0);
            const roles = member.roles.cache.filter(role => role.id !== message.guild.id);
            await member.roles.remove(roles, reason);
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason, size: roles.size });
            return await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category].derank.success[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].derank.error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);        }
    },
};
