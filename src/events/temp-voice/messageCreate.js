module.exports = {
    name: 'messageCreate',
    async run (client, message) {
        try {
            if (!message.guild) return;
            if (message.author.bot) return;
            if (message.channel.type === 'DM') return;

            const check = await client.build.tempvoc.temporary.check(client, message);
            const style = check?.style.includes('command');

            if (!style) return;

            const data = await client.schema.guild.get(client, message.guild);

            const color = data.color;
            const prefix = data.prefix;
            const lang = data.lang;

            if (!message.content.startsWith(prefix)) return;
            const args = message.content.slice(prefix.length).trim().split(/ +/);
            const commandName = args.shift().toLowerCase();
            const cmd = client.tempvocCommand.get(commandName);
            if (!cmd) return;

            message.user = message.author;
            message.member = message?.guild?.members?.cache?.get(message.author.id);
            await message.channel.sendTyping();
            await client.build.tempvoc.temporary.execute(client, message, lang, color, prefix, args, cmd);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    }
};
