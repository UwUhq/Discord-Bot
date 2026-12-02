module.exports = {
    name: 'inviteDelete',
    async run(client, invite) {
        try {
            await client.module.register.invite(client, invite.guild);
        } catch (error) {
            await client.error.event(client, { name: this.name }, error);
        }
    }
};
