const axios = require('axios');

class RobloxClient {
    constructor(serverID, port = 30120) {
        this.db = new Map();
        this.serverID = serverID ? `${serverID}:${port}` : null;
        this.defaultPort = port;
    }

    async initializeServer(input) {
        if (!input) return;

        try {
            await axios.get(`https://games.roblox.com/v1/games/${input}/servers/Public?limit=10`);
            this.serverID = input;
        } catch(err) {
            return null;
        };
    }

    async getDynamicInfo() {
        if (!this.serverID) return null;

        try {
            const response = await axios.get(`https://games.roblox.com/v1/games/${this.serverID}/servers/Public?limit=10`);

            let totalPlayers = 0;

            response.data.data.forEach(server => {
                totalPlayers += server.playing;
            });

            return { sv_maxclients: response.data.data[0]?.maxPlayers, clients: totalPlayers };
        } catch (error) {
            return null;
        }
    }
}

module.exports = RobloxClient;
