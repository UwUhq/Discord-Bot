class IntervalService {
    constructor() {
        this.intervalIDs = [];
    }

    async manage(callback, delay) {
        const intervalID = setInterval(callback, delay);
        this.intervalIDs.push(intervalID);
        return intervalID;
    }

    async stop(intervalID) {
        const index = this.intervalIDs.indexOf(intervalID);
        if (index !== -1) {
            clearInterval(this.intervalIDs[index]);
            this.intervalIDs.splice(index, 1);
        }
    }

    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

module.exports = IntervalService;
