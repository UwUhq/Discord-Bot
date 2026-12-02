module.exports = {
    name: 'guildCreate',
    async run(client, guild) {
        await client.schema.guild.config(client, guild);
        await client.module.raid.default(client, guild);
        await client.module.register.role(client, guild);
        await client.module.register.channel(client, guild);
        await client.module.register.invite(client, guild);
        await client.module.register.permission(client, guild);

        try {

            const owner = await guild.fetchOwner();
            const commands = await client.application.commands.fetch();
            const command = commands.find(r => r.name === 'help');
            const commandId = command ? command.id : 'unknown';

            const embed = {
                image: { url: 'attachment://embed-banner.png' },
                color: client.config.color || 3092790,
                description: `**UwUhq** is a complete Discord bot dedicated to server management and protection. It provides advanced moderation, anti-raid security, temporary voice channels, and automation tools to help organize your community effectively.\n\nThank you for adding me! Use </help:${commandId}> to view the full list of commands.`,
            };
            const image = client.path.resolve(__dirname, '../../../assets/images/embed-banner.png');

            try {
                await owner.send({ embeds: [embed], files: [image] });
            } catch (error) {
                await client.error.event(client, { name: this.name }, error);
            }
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
