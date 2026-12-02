module.exports = {
    name: 'delrole',
    description: "Remove a role from a server member",
    usage: 'delrole [role] [user] <reason>',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ManageRoles'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'role', description: 'role', required: true, type: 8, },
        { name: 'user', description: 'user', required: true, type: 6, },
        { name: 'reason', description: 'reason', required: false, type: 3, },
    ],

    async execute(client, message, lang, color, prefix, args) {

        const role = await client.command.get.role(client, message, null, 'role') || await client.command.get.roleArgs(args, message.guild);
        if (role === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.role[lang.current]}**`);

        if (role.multiple) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.multiple[lang.current]}**`);

        if (role.tags?.botId) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.integration[lang.current]}**`);
        const position = await client.command.get.position(role, "ROLE")
        if (!position) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.position[lang.current]}**`);

        const user = await client.command.get.user(client, message, args[1], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.user[lang.current]}**`);

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.member[lang.current]}**`);

        if (!member.roles.cache.has(role.id)) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.already[lang.current]}**`);

        try {
            const reason = await client.command.get.string(client, message, null, 'reason') || await client.command.get.reasonArg(client, lang, args, 1);
            await member.roles.remove(role.id, reason);
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), reason: reason, role: role.id });
            return await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category].delrole.success[lang.current].replace("<role>", `[\`${role.name}\`](<https://discordapp.com/users/${user.id}>)`).replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch(error) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].delrole.error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
