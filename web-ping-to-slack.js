const WebPingToSlackService = {};

WebPingToSlackService.checkWebsite = async function (url) {
    let success = false;
    let errorCode = 999;
    let error = null;

    try {
        const response = await fetch(url, {
            method: "GET",
            redirect: "manual",
            signal: AbortSignal.timeout(30000),
            headers: {
                "User-Agent": "web-ping-to-slack",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-GB,en;q=0.9"
            }
        });
        errorCode = response.status;
        // We only need the HTTP status, but release the response body.
        if (response.body) {
            await response.body.cancel();
        }
        success = errorCode === 200;
    } catch (err) {
        error = err;
    }

    console.log(url + ": " + success + " (" + errorCode + ")");
    return { url, success, errorCode, error };
};

WebPingToSlackService.sendErrorMessage = async function (url, errorCode, error) {
    const message = "Site down: " + url + " (" + errorCode + "): " + error;

    try {
        const response = await fetch(process.env.SLACK_WEBHOOK_URL || "", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            redirect: "error",
            signal: AbortSignal.timeout(30000),
            body: JSON.stringify({ text: message })
        });
        if (!response.ok) {
            if (response.body) await response.body.cancel();
            console.log("Error sending Slack message: HTTP " + response.status);
        } else {
            if (response.body) await response.body.cancel();
            console.log("Message sent");
        }
    } catch (err) {
        // Avoid including the webhook URL in logs.
        console.log("Error sending Slack message: " + err.name);
    }
};

module.exports = WebPingToSlackService;
