module.exports = {
    name: 'voiceStateUpdate',
    async run(client, oldState, newState) {
        let data = await client.schema.guild.get(client, newState.guild);

        if (newState.channelId && !oldState.channelId) {
            let target = data.tracker.voice.findIndex(voice => voice.target === newState.id);

            if (target === -1) {
                data.tracker.voice.push({
                    target: newState.id,
                    sessions: [{
                        joinAt: Date.now(),
                        leaveAt: null,
                    }],
                });
            } else {
                data.tracker.voice[target].sessions.push({
                    joinAt: Date.now(),
                    leaveAt: null,
                });
            }
        }

        else if (!newState.channelId && oldState.channelId) {
            let target = data.tracker.voice.findIndex(voice => voice.target === newState.id);

            if (target !== -1) {
                let lastSession = data.tracker.voice[target].sessions[data.tracker.voice[target].sessions.length - 1];

                if (lastSession && lastSession.leaveAt === null) {
                    lastSession.leaveAt = Date.now();
                }
            }
        }

        await client.schema.guild.update(client, newState.guild, data);
    }
};
