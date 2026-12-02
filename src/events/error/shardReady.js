module.exports = {
    name: 'shardReady',
    async run(client, id) {
        console.log(`[Shard] Shard ${id} ready.`);
    }
};
