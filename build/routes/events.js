import express from "express";
const app = express.Router();
import fs from "fs";
import Arena from "../model/arena.js"
import path from "path";
import { dirname } from 'dirname-filename-esm';
const __dirname = dirname(import.meta);

const eventsDataPath = path.join(__dirname, "../../responses/eventlistactive.json");
let cachedEvents = null;

fs.readFile(eventsDataPath, 'utf-8', (err, data) => {
    if (err) {
        console.error("Error loading events data:", err);
        return;
    }
    cachedEvents = JSON.parse(data);
});

app.get("/api/v1/events/Fortnite/download/:account_id", async (req, res) => {
    const accountId = req.params.account_id;

    try {
        const playerData = await Arena.findOne({accountId: accountId });
        const hypePoints = playerData ? playerData.hype : 0;
        const division = playerData ? playerData.division : 0;

        if (!cachedEvents) {
            return res.status(500).json({ message: "Events data not loaded" });
        }

        cachedEvents.player = {
            accountId: accountId,
            gameId: "Fortnite",
            persistentScores: {
                Hype: hypePoints
            },
            tokens: [`ARENA_s12_Division${division + 1}`]
        };
        res.json(cachedEvents);

    } catch (error) {
        console.error("Error fetching Arena data:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
});
app.get("/api/v1/players/Fortnite/tokens", async (req, res) => {
    res.json({});
});
app.get("/api/v1/leaderboards/Fortnite/:eventId/:eventWindowId/:accountId", async (req, res) => {
    res.json({});
});
app.get("/api/v1/events/Fortnite/data/", async (req, res) => {
    res.json({});
});
app.get("/api/v1/events/Fortnite/:eventId/:eventWindowId/history/:accountId", async (req, res) => {
    res.json({});
});
app.get("/api/v1/players/Fortnite/:accountId", async (req, res) => {
    res.json({
        "result": true,
        "region": "ALL",
        "lang": "en",
        "season": "12",
        "events": []
    });
});
export default app;
//# sourceMappingURL=events.js.map