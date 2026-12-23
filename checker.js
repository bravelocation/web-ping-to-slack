const { handler } = require("./lambda");

handler().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
