module.exports = {
    name: 'clear',
    description: "Bulk delete messages in the current channel or from a specific member",
    usage: 'clear [amount] <user>',
    permission: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'ReadMessageHistory', 'ManageMessages'],
    category: 'moderator',
    perm: ['ownerlist', ],
    context: false,
    dev: false,
    aliases: [],
    dm: false,
    type: 1,
    options: [
        { name: 'amount', description: 'amount', required: false, type: 4 },
        { name: 'user', description: 'user', required: false, type: 6 },
    ],

    async execute(client, message, lang, color, prefix, args) {

        let amount = await client.command.get.integer(client, message, args[0], 'amount');
        const user = await client.command.get.user(client, message, args[1], 'user');

        if (amount === null) {
            amount = 100
        }

        if (amount < 1 || amount > 100 || !amount) {
            return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].hundred[lang.current]}**`);
        }

        try { message.delete() } catch(error) {}
        try {
            if (user !== null) {
                const messages = await message.channel.messages.fetch({ limit: 100 });
                const filteredMessages = messages.filter(m => m.author.id === user.id).map(m => m.id).slice(0, amount);

                if (filteredMessages.length === 0) {
                    return await client.command.set.message(client, message, `\`❌\` **${client.schema.path().command[this.category][this.name].none[lang.current].replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`)}**`);
                }

                try {
                    message.reply(`\`❕\` <@${message.user.id}>**`).then(msg => msg.delete());
                } catch (error) {}

                await message.channel.bulkDelete(filteredMessages, true);
                await message.channel.send({ embeds: [{ description: `\`✅\` **${client.schema.path().command[this.category][this.name].successUser[lang.current].replace("<amount>", filteredMessages.length).replace("<user>", `[\`${user.tag}\`](<https://discordapp.com/users/${user.id}>)`).replace("<messages>", filteredMessages.length > 1 ? client.schema.path().messages[lang.current] : '').replace("<deleteds>", filteredMessages.length > 1 ? client.schema.path().deleteds[lang.current] : '')}**`, color: color }] })
                    .then(msg => setTimeout(() => msg.delete(), 5000));
            } else {

                try {
                    message.reply(`\`❕\` <@${message.user.id}>**`).then(msg => msg.delete());
                } catch (error) {}

                await message.channel.bulkDelete(amount, true);

                await message.channel.send({ embeds: [{ description: `\`✅\` **${client.schema.path().command[this.category][this.name].success[lang.current].replace("<amount>", amount).replace("<messages>", amount > 1 ? client.schema.path().messages[lang.current] : '').replace("<deleteds>", amount > 1 ? client.schema.path().deleteds[lang.current] : '')}**`, color: color }] })
                    .then(msg => setTimeout(() => msg.delete(), 5000));
            }
            await client.command.update.action(client, message.guild, { ...(user !== null ? { target: user.id } : {}), author: message.user.id, command: this.name, createdAt: Date.now(), size: amount, current: amount });
        } catch (error) {
            await message.channel.send({ embeds: [{ description: e.code === 50034 ? `\`❌\` **${client.schema.path().command[this.category][this.name].fourteen[lang.current]}**` : `\`❌\` **${client.schema.path().command[this.category][this.name].error[lang.current]}**`, color: color }] })
                .then(msg => setTimeout(() => msg.delete(), 5000));
        }
    },
};
