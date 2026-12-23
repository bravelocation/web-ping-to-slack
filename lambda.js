// For use in AWS Lambda function
const settings = require("./settings");
const WebPingToSlackService = require("./web-ping-to-slack");

exports.handler = async function() {
    await Promise.all(settings.urls.map(async (url) => {
        const result = await WebPingToSlackService.checkWebsite(url);
        if (!result.success) {
            await WebPingToSlackService.sendErrorMessage(result.url, result.errorCode, result.error);
        }
    }));
};
