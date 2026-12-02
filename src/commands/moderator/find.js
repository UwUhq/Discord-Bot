module.exports = {
    name: 'find',
    description: "Locate which voice channel a user is currently in",
    usage: 'find [user]',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: true,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'user', description: 'user', required: true, type: 6, },
    ],

    async execute(client, message, lang, color, prefix, args) {
        const user = await client.command.get.user(client, message, args[0], 'user');
        if (user === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].find.user[lang.current]}**`)

        const member = await client.command.get.member(message, user.id);
        if (member === null) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].find.member[lang.current]}**`);

        const voiceChannel = member.voice.channel;
        if (!voiceChannel) return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].find.member[lang.current]}**`);

        try {
            await client.command.update.action(client, message.guild, { author: message.user.id, target: user.id, command: this.name, createdAt: Date.now(), channel: voiceChannel.id });
            return await client.command.set.message(client, message, `\`✅\` **${client.schema.path().command[this.category].find.success[lang.current].replace("<voicechannel>", `<#${voiceChannel.id}> (${client.schema.path().id}: ${voiceChannel.id})`).replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        } catch {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category].find.error[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
        }
    },
};
