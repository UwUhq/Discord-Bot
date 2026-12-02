const coreHelpers = require('./CoreBuildHelpers');
const panelBuilders = require('./PanelBuilders');
const tempVoiceBuilder = require('./TempVoiceBuilder');
const backupBuilder = require('./BackupBuilder');
const mediaBuilders = require('./MediaBuilders');

class BuildService {
    constructor() {
        Object.assign(
            this,
            coreHelpers,
            panelBuilders,
            tempVoiceBuilder,
            backupBuilder,
            mediaBuilders
        );
    }
}

module.exports = BuildService;
