module.exports = {
    name: 'shardError',
    async run(client, error, id) {

        console.error(`[Shard] Error on shard ${id}:`, error);
        await client.error.event(client, { name: this.name }, error);
    }
};
