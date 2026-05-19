const express = require('express');
const promClient = require('prom-client');
const app = express();
const port = 8002;

promClient.collectDefaultMetrics();

if (process.env.AUTO_CRASH === 'true') {
    console.log("Simulating auto-crash on startup...");
    let data = undefined;
    console.log(data.property);
}

app.get('/health', (req, res) => {
    res.json({ status: 'up' });
});

app.get('/boom', (req, res) => {
    try {
        let data = undefined;
        console.log(data.property); // TypeError
        res.json({ success: true });
    } catch (error) {
        console.error(error.stack);
        throw error; // Let the app crash for the log watcher
    }
});

app.get('/metrics', async (req, res) => {
    res.set('Content-Type', promClient.register.contentType);
    res.end(await promClient.register.metrics());
});

app.listen(port, () => {
    console.log(`Node victim listening on port ${port}`);
});
