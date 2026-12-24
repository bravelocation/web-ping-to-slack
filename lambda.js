// For use in AWS Lambda function
var settings = require("./settings");
var WebPingToSlackService = require("./web-ping-to-slack");

function checkWebsite(url) {
    return new Promise(function(resolve) {
        WebPingToSlackService.checkWebsite(url, function(url, success, errorCode, error) {
            resolve({ url: url, success: success, errorCode: errorCode, error: error });
        });
    });
}

function sendErrorMessage(url, errorCode, error) {
    return new Promise(function(resolve) {
        WebPingToSlackService.sendErrorMessage(url, errorCode, error, resolve);
    });
}

exports.handler = async function() {
    await Promise.all(settings.urls.map(async function(url) {
        var result = await checkWebsite(url);
        if (!result.success) {
            await sendErrorMessage(result.url, result.errorCode, result.error);
        }
    }));
};
