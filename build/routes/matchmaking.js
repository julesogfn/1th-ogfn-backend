import fs from "fs";
import log from "../utilities/structs/log.js";
import express from "express";
const app = express.Router();
import functions from "../utilities/structs/functions.js";
import MMCode from "../model/mmcodes.js";
import { verifyToken } from "../tokenManager/tokenVerify.js";
import qs from "qs";
import error from "../utilities/structs/error.js";
let buildUniqueId = {};
app.get("/fortnite/api/matchmaking/session/findPlayer/*", (req, res) => {
    res.status(200).end();
});

function getConfig() {
    const raw = fs.readFileSync("./Config/config.json");
    return JSON.parse(raw);
}

function generateNonce() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

app.get("/fortnite/api/game/v2/matchmakingservice/ticket/player/*", verifyToken, async (request, reply) => {
    if (request.user.isServer === true) {
        return reply.status(403).end();
    }

    if (!request.user.matchmakingId) {
        return reply.status(400).end();
    }

    const query = qs.parse(request.url.split("?")[1], { ignorequestueryPrefix: true });
    
    const ticketOptions = {
        partyPlayerIds: query['partyPlayerIds'] || '',
        bucketId: query['bucketId'] || '',
        playerPlatform: query['player.platform'] || '',
        playerSubregions: query['player.subregions'] || '',
        playerOptionFillTeam: query['player.option.fillTeam'] || '',
        playerOptionCrossplayOptOut: query['player.option.crossplayOptOut'] || '',
        playerOptionCustomKey: query['player.option.customKey'] || '',
        partyWIN: query['party.WIN'] || '',
        inputKBM: query['input.KBM'] || '',
        playerInput: query['player.input'] || '',
        playerPlayerGroups: query['player.playerGroups'] || '',
        version: query['version'] || ''
    };

    if (typeof ticketOptions.bucketId !== "string" || ticketOptions.bucketId.split(":").length !== 4) {
        return reply.status(400).json({ error: "Invalid bucketId format" });
    }

    const [matchType, matchmaking, region, playlist] = ticketOptions.bucketId.split(":");

    const matchmakerPayload = {
        ticketId: request.user.matchmakingId,
        accountId: request.user.accountId,
        options: ticketOptions,
        nonce: generateNonce(),
        expireAt: new Date(Date.now() + 300000).toISOString() 
    };
    
    const MATCHMAKER_PORT = "8585";

    console.log(playlist);
    console.log(region)

    try {
        await global.kv.set(`playerPlaylist:${request.user.accountId}`, playlist);
        if (region == "NONE") {
            await global.kv.set(`region:${request.user.accountId}`, "EU");
        } else {
            await global.kv.set(`region:${request.user.accountId}`, region);
        }
        await global.kv.set(`matchmakerPayload:${request.user.accountId}`, JSON.stringify(matchmakerPayload));
    } catch (err) {
        return reply.status(500).json({ error: "Internal server error" });
    }

    if (typeof ticketOptions.playerOptionCustomKey === "string" && ticketOptions.playerOptionCustomKey.length > 0) {
        let codeDocument = await MMCode.findOne({ code_lower: ticketOptions.playerOptionCustomKey.toLowerCase() });
        if (!codeDocument) {
            return error.createError(
                "errors.com.epicgames.common.matchmaking.code.not_found", 
                `The matchmaking code "${ticketOptions.playerOptionCustomKey}" was not found`, 
                [], 1013, "invalid_code", 404, reply
            );
        }

        const customKeyData = {
            ip: codeDocument.ip,
            port: MATCHMAKER_PORT,
            playlist: playlist,
            customKey: ticketOptions.playerOptionCustomKey
        };

        try {
            await global.kv.set(`playerCustomKey:${request.user.accountId}`, JSON.stringify(customKeyData));
        } catch (err) {
            return reply.status(500).json({ error: "Internal server error" });
        }
    }

    buildUniqueId[request.user.accountId] = ticketOptions.bucketId.split(":")[0];
    const payloadB64 = Buffer.from(JSON.stringify(matchmakerPayload)).toString('base64');
    const signature = "wave-sig";
    const authString = `Bearer ${request.user.matchmakingId} ${payloadB64} ${signature} account`;
    const serviceUrl = `ws://127.0.0.1:${MATCHMAKER_PORT}?region=${region}&playlist=${playlist}`;

    const replyponsePayload = {
        "serviceUrl": serviceUrl,
        "ticketType": "mms-player", 
        "payload": authString,
        "signature": "account"
    };

    return reply.json(replyponsePayload);
});


app.get("/fortnite/api/game/v2/matchmaking/account/:accountId/session/:sessionId", (req, res) => {
    res.json({
        "accountId": req.params.accountId,
        "sessionId": req.params.sessionId,
        "key": "none"
    });
});
app.get("/fortnite/api/matchmaking/session/:sessionId", verifyToken, async (req, res) => {
    log.debug(`GET /fortnite/api/matchmaking/session/${req.params.sessionId} called`);
    const playlist = await global.kv.get(`playerPlaylist:${req.user.accountId}`);
    const region = await global.kv.get(`region:${req.user.accountId}`);
    let kvDocument = await global.kv.get(`playerCustomKey:${req.user.accountId}`);
    const config = getConfig();
    if (!kvDocument) {
        let selectedServer = config.gameServers.find(entry => {
            const [ip, port, serverPlaylist, serverRegion] = entry.split(":");
            return serverPlaylist === playlist && serverRegion === region;
        });

        if (!selectedServer) {
            log.debug("No server found for playlist and region", playlist, region);
            return error.createError("errors.com.epicgames.common.matchmaking.playlist.not_found", `No server found for playlist ${playlist} in region ${region}`, [], 1013, "invalid_playlist", 404, res);
        }

        const [selectedIP, selectedPort] = selectedServer.split(":");
        kvDocument = JSON.stringify({
            ip: selectedIP,
            port: selectedPort,
            playlist: playlist
        });
    }

    let codeKV = JSON.parse(kvDocument);

    res.json({
        "id": req.params.sessionId,
        "ownerId": functions.MakeID().replace(/-/ig, "").toUpperCase(),
        "ownerName": "[DS]fortnite-liveeugcec1c2e30ubrcore0a-z8hj-1968",
        "serverName": "[DS]fortnite-liveeugcec1c2e30ubrcore0a-z8hj-1968",
        "serverAddress": codeKV.ip,
        "serverPort": codeKV.port,
        "maxPublicPlayers": 220,
        "openPublicPlayers": 175,
        "maxPrivatePlayers": 0,
        "openPrivatePlayers": 0,
        "attributes": {
            "REGION_s": region,
            "GAMEMODE_s": "FORTATHENA",
            "ALLOWBROADCASTING_b": true,
            "SUBREGION_s": "GB",
            "DCID_s": "FORTNITE-LIVEEUGCEC1C2E30UBRCORE0A-14840880",
            "tenant_s": "Fortnite",
            "MATCHMAKINGPOOL_s": "Any",
            "STORMSHIELDDEFENSETYPE_i": 0,
            "HOTFIXVERSION_i": 0,
            "PLAYLISTNAME_s": codeKV.playlist,
            "SESSIONKEY_s": functions.MakeID().replace(/-/ig, "").toUpperCase(),
            "TENANT_s": "Fortnite",
            "BEACONPORT_i": 15009
        },
        "publicPlayers": [],
        "privatePlayers": [],
        "totalPlayers": 100,
        "allowJoinInProgress": false,
        "shouldAdvertise": false,
        "isDedicated": true,
        "usesStats": true,
        "allowInvites": false,
        "usesPresence": true,
        "allowJoinViaPresence": true,
        "allowJoinViaPresenceFriendsOnly": false,
        "buildUniqueId": buildUniqueId[req.user.accountId] || "0",
        "lastUpdated": new Date().toISOString(),
        "started": false
    });
});
app.post("/fortnite/api/matchmaking/session/*/join", (req, res) => {
    res.status(204).end();
});
app.post("/fortnite/api/matchmaking/session/matchMakingRequest", (req, res) => {
    res.json([]);
});
app.post('/api/verify/match', (req, res) => {
    res.status(200).send({
        "accountId": req.body.accountId,
        "data": req.body.data,
        "allow": true
    })
})
export default app;
//# sourceMappingURL=matchmaking.js.map