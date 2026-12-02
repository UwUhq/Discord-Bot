const fs = require('fs');
const path = require('path');
const axios = require('axios');
const appRoot = require('app-root-path');

const IGNORED_DISCORD_CODES = [40060, 10062, 10008, 10003];

class ErrorService {
    constructor() {
        this.logDir = path.join(appRoot.path, 'logs');
        this.logFile = path.join(this.logDir, 'error.log');
    }

    parseError(error) {
        const stackLines = (error?.stack || '').split('\n');
        const firstStackLine = stackLines[1] || '';
        const match = firstStackLine.match(/\((.*):(\d+):(\d+)\)/) || firstStackLine.match(/at (.*):(\d+):(\d+)/);

        if (match) {
            const fullPath = match[1];
            const relativePath = path.relative(appRoot.path, fullPath);
            return {
                name: error.name || 'Error',
                message: error.message || 'Unknown error',
                directory: path.dirname(relativePath),
                file: path.basename(fullPath),
                line: match[2],
            };
        }

        return {
            name: error?.name || 'Error',
            message: error?.message || String(error),
            directory: 'Unknown directory',
            file: 'Unknown file',
            line: 'Unknown line',
        };
    }

    ensureLogFileExists() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
        if (!fs.existsSync(this.logFile)) {
            fs.writeFileSync(this.logFile, '', 'utf8');
        }
    }

    async logs(error) {
        const details = this.parseError(error);
        this.ensureLogFileExists();

        const timestamp = new Date().toISOString();
        const entry = `[${timestamp}] | Name: ${details.name} | Message: ${details.message} | Directory: ${details.directory} | File: ${details.file} | Line: ${details.line}\n`;

        fs.appendFile(this.logFile, entry, (err) => {
            if (err) console.error('[Error] Failed to write to error.log:', err.message);
        });
    }

    async sendWebhook(payload) {
        if (!process.env.ERROR_WEBHOOK_URL) return;
        try {
            await axios.post(process.env.ERROR_WEBHOOK_URL, payload);
        } catch (err) {
            console.error(`[Error] Failed to send error webhook: ${err.response?.status || err.message}`);
        }
    }

    buildErrorEmbed(error, title, descriptionText, extraFields = []) {
        const details = this.parseError(error);
        return {
            embeds: [{
                color: 15158332,
                title,
                fields: [
                    ...extraFields,
                    { name: 'Name:', value: `\`\`\`${details.name}\`\`\`` },
                    { name: 'Message:', value: `\`\`\`${details.message}\`\`\`` },
                    { name: 'Directory:', value: `\`\`\`${details.directory}\`\`\`` },
                    { name: 'File:', value: `\`\`\`${details.file}\`\`\`` },
                    { name: 'Line:', value: `\`\`\`${details.line}\`\`\`` },
                    { name: 'Error:', value: `\`\`\`${error.toString()}\`\`\`` },
                ],
                timestamp: new Date(),
                description: `\`\`\`${descriptionText}\`\`\``,
            }],
        };
    }

    async display(error) {
        if (IGNORED_DISCORD_CODES.includes(error?.code) || error?.code === 'InteractionAlreadyReplied') return;

        await this.logs(error);
        const details = this.parseError(error);

        console.log('');
        console.log(error);
        console.log(`[CMD]`.brightMagenta + ` =>`.grey + ` An error occurred`.red);
        console.log(`[CMD]`.brightMagenta + ` =>`.grey + ` Name:`.green + ` ${details.name}`.yellow);
        console.log(`[CMD]`.brightMagenta + ` =>`.grey + ` Message:`.green + ` ${details.message}`.yellow);
        console.log(`[CMD]`.brightMagenta + ` =>`.grey + ` Directory:`.green + ` ${details.directory}`.yellow);
        console.log(`[CMD]`.brightMagenta + ` =>`.grey + ` File:`.green + ` ${details.file}`.yellow);
        console.log(`[CMD]`.brightMagenta + ` =>`.grey + ` Line:`.green + ` ${details.line}`.yellow);

        await this.sendWebhook(this.buildErrorEmbed(error, 'Error Detected', error.toString()));
    }

    async command(client, context, lang, cmd, color, error) {
        if ([40060, 10062, 10008].includes(error?.code) || error?.code === 'InteractionAlreadyReplied') return;

        try {
            await this.logs(error);
            await this.display(error);

            const msg = await context.reply({
                embeds: [{
                    title: client.schema.path().error.embeds.title[lang.current],
                    description: client.schema.path().error.embeds.description[lang.current],
                    color,
                }],
                components: [{
                    type: 1,
                    components: [{
                        type: 2,
                        label: client.schema.path().error.components.label[lang.current],
                        style: 4,
                        custom_id: 'report_error',
                    }],
                }],
            }).catch(() => {});

            if (!msg) return;

            const extraFields = [
                { name: 'Bot:', value: `\`\`\`Name: ${client?.user?.tag || 'unknown'}\nID: ${client?.user?.id || 'unknown'}\`\`\`` },
                { name: 'Server:', value: `\`\`\`Name: ${context?.guild?.name || 'unknown'}\nID: ${context?.guild?.id || 'unknown'}\`\`\`` },
            ];

            const reportError = async (detailsText) => {
                await this.sendWebhook(
                    this.buildErrorEmbed(error, `Error detected in command: ${cmd.name}`, detailsText, extraFields)
                );
            };

            const collector = msg.createMessageComponentCollector({ time: 120000 });

            collector.on('collect', async (i) => {
                if (i.user.id !== context.user.id) {
                    await i.reply({ embeds: [{ description: `\`❌\` **${client.schema.path().notauthor[lang.current]}**`, color }], ephemeral: true });
                    return i.deferUpdate();
                }

                await i.message.edit({ components: [await client.component.load()] });

                if (i.customId === 'report_error') {
                    const userReport = await client.build.showModal(
                        i,
                        client.schema.path().error.modal.title[lang.current],
                        client.schema.path().error.modal.label[lang.current],
                        'error_send'
                    );
                    await reportError(userReport);
                    await i.reply({ content: client.schema.path().error.collector.author.embeds.description[lang.current], ephemeral: true });
                    msg.edit({ components: [] }).catch(() => {});
                }

                try {
                    await i.deferUpdate();
                } catch {}
            });

            collector.on('end', async (collected) => {
                if (collected.size === 0) {
                    await reportError(error.toString());
                }
            });

            setTimeout(() => {
                msg.edit({ components: [] }).catch(() => {});
            }, 60000);
        } catch (err) {
            console.error(`[Error] Failed while handling command error: ${err.message}`);
        }
    }

    async event(client, context, error) {
        try {
            await this.logs(error);
            await this.display(error);

            const extraFields = [
                { name: 'Bot:', value: `\`\`\`Name: ${client?.user?.tag || 'unknown'}\nID: ${client?.user?.id || 'unknown'}\`\`\`` },
                { name: 'Event:', value: `\`\`\`Name: ${context?.name || 'unknown'}\nDescription: ${context?.description || 'unknown'}\`\`\`` },
            ];

            await this.sendWebhook(this.buildErrorEmbed(error, 'Error Detected', error.toString(), extraFields));
        } catch (err) {
            console.error(`[Error] Failed while handling event error: ${err.message}`);
        }
    }
}

module.exports = ErrorService;
