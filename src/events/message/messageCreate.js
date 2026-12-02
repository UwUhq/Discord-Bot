module.exports = {
    name: 'messageCreate',
    async run (client, message) {
        try {
            if (!message.guild) return;
            if (message.channel.type === 'DM') return

            let data = await client.schema.guild.get(client, message.guild);

            let entry = data.tracker.messages.findIndex(msg => msg.author === message.author?.id);
            if (entry === -1) {
                data.tracker.messages.push({
                    author: message.author.id,
                    history: [Date.now()],
                });
            } else {
                data.tracker.messages[entry].history.push(Date.now());
            }

            await client.schema.guild.update(client, message.guild, data);
        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    }
};
