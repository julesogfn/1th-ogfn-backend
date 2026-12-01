import express from "express";
const app = express.Router();
import path from "path";
import functions from "../utilities/structs/functions";
import fs from "fs";
import User from "../model/user";
const authk = "39839487398478398";
import { dirname } from 'dirname-filename-esm';
const __dirname = dirname(import.meta);
function generatePassword(length = 12) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-?';
  let password = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    password += chars[randomIndex];
  }

  return password;
}
app.post("/fortnite/api/game/v2/chat/*/*/*/pc", (req, res) => {
    let resp = { "GlobalChatRooms": [{ "roomName": "lawinserverglobal" }] };
    res.json(resp);
});
app.post("/fortnite/api/game/v2/tryPlayOnPlatform/account/*", (req, res) => {
    res.setHeader("Content-Type", "text/plain");
    res.send(true);
});
app.get("/api/register/user", async (req, res) => {
    const { username, discordId, auth } = req.query;
    if (!auth || auth !== authk) {
        return res.json({ success: false, message: "Invalid auth" });
    }

    try {
        const email = discordId + "@arc.dev";
        const existingUser = await User.findOne({ email: email });

        let password;

        if (existingUser) {
            password = existingUser.password;
        } else {
            password = generatePassword(15);
            await functions.registerUser(discordId, username, email, password, false);
        }

        return res.json({ success: true, message: email + " " + password });
    } catch (error) {
        return res.json({ success: false, message: error.message || error });
    }
});

app.post("/api/anticheat/check", async (req, res) => {
    const { auth, username } = req.body;
    if (!auth || auth !== authk) {
        return res.json({ success: false, message: "Invalid auth" });
    }

    try {
        const existingUser = await User.findOne({ username: username });

        if (existingUser) {
            return res.json({ success: true, message: "Valid" });
        } else {
            return res.json({ success: false, message: "Invalid" });
        }
    } catch (error) {
        return res.json({ success: false, message: error.message || error });
    }
});

app.get("/launcher/api/public/distributionpoints/", (req, res) => {
    res.json({
        "distributions": [
            "https://download.epicgames.com/",
            "https://download2.epicgames.com/",
            "https://download3.epicgames.com/",
            "https://download4.epicgames.com/",
            "https://epicgames-download1.akamaized.net/"
        ]
    });
});
app.get("/launcher/api/public/assets/*", async (req, res) => {
    res.json({
        "appName": "FortniteContentBuilds",
        "labelName": "LawinServer",
        "buildVersion": "++Fortnite+Release-20.00-CL-19458861-Windows",
        "catalogItemId": "5cb97847cee34581afdbc445400e2f77",
        "expires": "9999-12-31T23:59:59.999Z",
        "items": {
            "MANIFEST": {
                "signature": "LawinServer",
                "distribution": "https://lawinserver.ol.epicgames.com/",
                "path": "Builds/Fortnite/Content/CloudDir/LawinServer.manifest",
                "hash": "55bb954f5596cadbe03693e1c06ca73368d427f3",
                "additionalDistributions": []
            },
            "CHUNKS": {
                "signature": "LawinServer",
                "distribution": "https://lawinserver.ol.epicgames.com/",
                "path": "Builds/Fortnite/Content/CloudDir/LawinServer.manifest",
                "additionalDistributions": []
            }
        },
        "assetId": "FortniteContentBuilds"
    });
});
app.get("/Builds/Fortnite/Content/CloudDir/*.manifest", async (req, res) => {
    res.set("Content-Type", "application/octet-stream");
    const manifest = fs.readFileSync(path.join(__dirname, "../../", "responses", "CloudDir", "LawinServer.manifest"));
    res.status(200).send(manifest).end();
});
app.get("/Builds/Fortnite/Content/CloudDir/*.chunk", async (req, res) => {
    res.set("Content-Type", "application/octet-stream");
    const chunk = fs.readFileSync(path.join(__dirname, "../../", "responses", "CloudDir", "LawinServer.chunk"));
    res.status(200).send(chunk).end();
});
app.get("/Builds/Fortnite/Content/CloudDir/*.ini", async (req, res) => {
    const ini = fs.readFileSync(path.join(__dirname, "../../", "responses", "CloudDir", "Full.ini"));
    res.status(200).send(ini).end();
});
app.get("/waitingroom/api/waitingroom", (req, res) => {
    res.status(204);
    res.end();
});
app.get("/socialban/api/public/v1/*", (req, res) => {
    res.json({
        "bans": [],
        "warnings": []
    });
});
app.get("/fortnite/api/game/v2/events/tournamentandhistory/*/EU/WindowsClient", (req, res) => {
    res.json({});
});
app.get("/fortnite/api/statsv2/account/:accountId", (req, res) => {
    res.json({
        "startTime": 0,
        "endTime": 0,
        "stats": {},
        "accountId": req.params.accountId
    });
});
app.get("/statsproxy/api/statsv2/account/:accountId", (req, res) => {
    res.json({
        "startTime": 0,
        "endTime": 0,
        "stats": {},
        "accountId": req.params.accountId
    });
});
app.get("/fortnite/api/stats/accountId/:accountId/bulk/window/alltime", (req, res) => {
    res.json({
        "startTime": 0,
        "endTime": 0,
        "stats": {},
        "accountId": req.params.accountId
    });
});
app.post("/fortnite/api/feedback/*", (req, res) => {
    res.status(200);
    res.end();
});
app.post("/fortnite/api/statsv2/query", (req, res) => {
    res.json([]);
});
app.post("/statsproxy/api/statsv2/query", (req, res) => {
    res.json([]);
});
app.post("/fortnite/api/game/v2/events/v2/setSubgroup/*", (req, res) => {
    res.status(204);
    res.end();
});
app.get("/fortnite/api/game/v2/enabled_features", (req, res) => {
    res.json([]);
});
app.get("/api/v1/events/Fortnite/download/*", (req, res) => {
    res.json({});
});
app.post("/api/v1/assets/Fortnite/*/*", async (req, res) => {
    /*if (req.body.hasOwnProperty("FortCreativeDiscoverySurface") && req.body.FortCreativeDiscoverySurface == 0) {
        const discovery_api_assets = require("../../responses/Athena/Discovery/discovery_api_assets.json");
        res.json(discovery_api_assets)
    }
    else {*/
    res.json({
        "FortCreativeDiscoverySurface": {
            "meta": {
                "promotion": req.body.FortCreativeDiscoverySurface || 0
            },
            "assets": {}
        }
    });
}
/*}*/ );
app.get("/fortnite/api/game/v2/twitch/*", (req, res) => {
    res.status(200);
    res.end();
});
app.get("/fortnite/api/game/v2/world/info", (req, res) => {
    res.json({});
});
app.post("/fortnite/api/game/v2/chat/*/recommendGeneralChatRooms/pc", (req, res) => {
    res.json({});
});
app.get("/fortnite/api/receipts/v1/account/*/receipts", (req, res) => {
    res.json([]);
});
app.get("/fortnite/api/game/v2/leaderboards/cohort/*", (req, res) => {
    res.json([]);
});
app.post("/datarouter/api/v1/public/data", (req, res) => {
    res.status(204);
    res.end();
});
export default app;
//# sourceMappingURL=main.js.map