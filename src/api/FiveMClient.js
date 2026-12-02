const axios = require('axios');

class FiveMClient {
    constructor(serverIP, port = 30120) {
        this.db = new Map();
        this.serverIP = serverIP ? `${serverIP}:${port}` : null;
        this.defaultPort = port;
    }

    async initializeServer(input) {
        if (!input) return;

        if (input.includes("cfx.re/join/")) {
            await this.resolveCfxreUrl(input);
        } else {
            this.serverIP = input.includes(":") ? input : `${input}:${this.defaultPort}`;
        }
    }

    async resolveCfxreUrl(url) {
        let request;

        if (url.startsWith("cfx.re/join/")) {
            request = "https://" + url;
        } else if (url.startsWith("https://cfx.re/join/")) {
            request = url;
        } else {
            request = "https://cfx.re/join/" + url;
        }

        try {
            const response = await axios.get(request, { maxRedirects: 0 }).catch(error => {
                if (error.response && error.response.headers.location) {
                    const redirectedUrl = error.response.headers.location;
                    this.serverIP = redirectedUrl.split("/")[2];
                    if (!this.serverIP.includes(":")) {
                        this.serverIP += `:${this.defaultPort}`;
                    }
                    return;
                }
                throw error;
            });

            const xCitizenfxUrl = response.headers['x-citizenfx-url'];
            const parsedUrl = new URL(xCitizenfxUrl);
            this.serverIP = parsedUrl.hostname;

            if (!this.serverIP) return;

            return parsedUrl
        } catch (error) {
            this.serverIP = null;
        }
    }

    async getDynamicInfo() {
        if (!this.serverIP) return null;

        try {
            const response = await axios.get(`http://${this.serverIP}:${this.defaultPort}/dynamic.json`);
            return response.data;
        } catch (error) {
            return null;
        }
    }
}

module.exports = FiveMClient;
