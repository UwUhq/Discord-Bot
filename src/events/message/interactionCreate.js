module.exports = {
    name: 'interactionCreate',
    async run (client, interaction) {
        try {
            if (interaction.channel.type === 'DM') return;

            let data = await client.schema.guild.get(client, interaction.guild);

            let entry = data.tracker.messages.findIndex(msg => msg.author === interaction.user.id);
            if (entry === -1) {
                data.tracker.messages.push({
                    author: interaction.user.id,
                    history: [Date.now()],
                });
            } else {
                data.tracker.messages[entry].history.push(Date.now());
            };

            await client.schema.guild.update(client, interaction.guild, data);
        } catch {}
    }
};
