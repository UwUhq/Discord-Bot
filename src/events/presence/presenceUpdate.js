module.exports = {
    name: 'presenceUpdate',
    async run (client, oldPresence, newPresence) {
        try {

        } catch(error) {
            await client.error.event(client, { name: this.name }, error);
        };
    }
};
