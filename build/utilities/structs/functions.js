import log from "./log.js";
import XMLBuilder from "xmlbuilder";
import { v4 } from "uuid";
import bcrypt from "bcrypt";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
    createHash
} from "crypto";
import User from "../../model/user.js";
import Profile from "../../model/profiles.js";
import profileManager from "../../structs/profile.js";
import Friends from "../../model/friends.js";
import Arena from "../../model/arena.js";
import express from "express";
import { dirname } from 'dirname-filename-esm';
import {
    WebSocketServer
} from "ws";
const __dirname = dirname(import.meta);
class functions {
    sleep(ms) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }
    GetVersionInfo(req) {
        let memory = {
            season: 0,
            build: 0.0,
            CL: "0",
            lobby: ""
        };
        if (req.headers["user-agent"]) {
            let CL = "";
            try {
                let BuildID = req.headers["user-agent"].split("-")[3].split(",")[0];
                if (!Number.isNaN(Number(BuildID)))
                    CL = BuildID;
                else {
                    BuildID = req.headers["user-agent"].split("-")[3].split(" ")[0];
                    if (!Number.isNaN(Number(BuildID)))
                        CL = BuildID;
                }
            }
            catch {
                try {
                    let BuildID = req.headers["user-agent"].split("-")[1].split("+")[0];
                    if (!Number.isNaN(Number(BuildID)))
                        CL = BuildID;
                }
                catch { }
            }
            try {
                let Build = req.headers["user-agent"].split("Release-")[1].split("-")[0];
                if (Build.split(".").length == 3) {
                    let Value = Build.split(".");
                    Build = Value[0] + "." + Value[1] + Value[2];
                }
                memory.season = Number(Build.split(".")[0]);
                memory.build = Number(Build);
                memory.CL = CL;
                memory.lobby = `LobbySeason${memory.season}`;
                if (Number.isNaN(memory.season))
                    throw new Error();
            }
            catch (e) {
                if (Number.isNaN(memory.CL)) {
                    memory.season = 0;
                    memory.build = 0.0;
                    memory.CL = CL;
                    memory.lobby = "LobbySeason0";
                }
                else if (Number(memory.CL) < 3724489) {
                    memory.season = 0;
                    memory.build = 0.0;
                    memory.CL = CL;
                    memory.lobby = "LobbySeason0";
                }
                else if (Number(memory.CL) <= 3790078) {
                    memory.season = 1;
                    memory.build = 1.0;
                    memory.CL = CL;
                    memory.lobby = "LobbySeason1";
                }
                else {
                    memory.season = 2;
                    memory.build = 2.0;
                    memory.CL = CL;
                    memory.lobby = "LobbyWinterDecor";
                }
            }
        }
        return memory;
    }
    getContentPages(req) {
        const memory = this.GetVersionInfo(req);
        const contentpages = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../", "responses", "contentpages.json")).toString());
        let Language = "en";
        try {
            if (req.headers["accept-language"]) {
                if (req.headers["accept-language"].includes("-") && req.headers["accept-language"] != "es-419") {
                    Language = req.headers["accept-language"].split("-")[0];
                }
                else {
                    Language = req.headers["accept-language"];
                }
            }
        }
        catch { }
        const modes = ["saveTheWorldUnowned", "battleRoyale", "creative", "saveTheWorld"];
        const news = ["savetheworldnews", "battleroyalenews"];
        try {
            modes.forEach(mode => {
                contentpages.subgameselectdata[mode].message.title = contentpages.subgameselectdata[mode].message.title[Language];
                contentpages.subgameselectdata[mode].message.body = contentpages.subgameselectdata[mode].message.body[Language];
            });
        }
        catch { }
        try {
            if (memory.build < 5.30) {
                news.forEach(mode => {
                    contentpages[mode].news.messages[0].image = "https://cdn.discordapp.com/attachments/927739901540188200/930879507496308736/discord.png";
                    contentpages[mode].news.messages[1].image = "https://cdn.discordapp.com/attachments/927739901540188200/930879519882088508/lawin.png";
                });
            }
        }
        catch { }
        try {
            contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].stage = `season${memory.season}`;
            contentpages.dynamicbackgrounds.backgrounds.backgrounds[1].stage = `season${memory.season}`;
            if (memory.season == 10) {
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].stage = "seasonx";
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[1].stage = "seasonx";
            }
            if (memory.build == 11.31 || memory.build == 11.40) {
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].stage = "Winter19";
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[1].stage = "Winter19";
            }
            if (memory.build == 19.01) {
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].stage = "winter2021";
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].backgroundimage = "https://cdn.discordapp.com/attachments/927739901540188200/930880158167085116/t-bp19-lobby-xmas-2048x1024-f85d2684b4af.png";
                contentpages.subgameinfo.battleroyale.image = "https://cdn.discordapp.com/attachments/927739901540188200/930880421514846268/19br-wf-subgame-select-512x1024-16d8bb0f218f.jpg";
                contentpages.specialoffervideo.bSpecialOfferEnabled = "true";
            }
            if (memory.season == 20) {
                if (memory.build == 20.40) {
                    contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].backgroundimage = "https://cdn2.unrealengine.com/t-bp20-40-armadillo-glowup-lobby-2048x2048-2048x2048-3b83b887cc7f.jpg";
                }
                else {
                    contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].backgroundimage = "https://cdn2.unrealengine.com/t-bp20-lobby-2048x1024-d89eb522746c.png";
                }
            }
            if (memory.season == 21) {
                contentpages.dynamicbackgrounds.backgrounds.backgrounds[0].backgroundimage = "https://cdn2.unrealengine.com/s21-lobby-background-2048x1024-2e7112b25dc3.jpg";
            }
        }
        catch { }
        return contentpages;
    }
    getItemShop() {
        const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../", "responses", "catalog.json"), "utf8"));
        const CatalogConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../", "Config", "catalog_config.json"), "utf8"));
        try {
            for (let value in CatalogConfig) {
                if (!Array.isArray(CatalogConfig[value].itemGrants))
                    continue;
                if (CatalogConfig[value].itemGrants.length == 0)
                    continue;
                const CatalogEntry = { "devName": "", "offerId": "", "fulfillmentIds": [], "dailyLimit": -1, "weeklyLimit": -1, "monthlyLimit": -1, "categories": [], "prices": [{ "currencyType": "MtxCurrency", "currencySubType": "", "regularPrice": 0, "finalPrice": 0, "saleExpiration": "9999-12-02T01:12:00Z", "basePrice": 0 }], "meta": { "SectionId": "Featured", "TileSize": "Small" }, "matchFilter": "", "filterWeight": 0, "appStoreId": [], "requirements": [], "offerType": "StaticPrice", "giftInfo": { "bIsEnabled": true, "forcedGiftBoxTemplateId": "", "purchaseRequirements": [], "giftRecordIds": [] }, "refundable": false, "metaInfo": [{ "key": "SectionId", "value": "Featured" }, { "key": "TileSize", "value": "Small" }], "displayAssetPath": "", "itemGrants": [], "sortPriority": 0, "catalogGroupPriority": 0 };
                let i = catalog.storefronts.findIndex(p => p.name == (value.toLowerCase().startsWith("daily") ? "BRDailyStorefront" : "BRWeeklyStorefront"));
                if (i == -1)
                    continue;
                if (value.toLowerCase().startsWith("daily")) {
                    // Make featured items appear on the left side of the screen
                    CatalogEntry.sortPriority = -1;
                }
                else {
                    CatalogEntry.meta.TileSize = "Normal";
                    CatalogEntry.metaInfo[1].value = "Normal";
                }
                for (let itemGrant of CatalogConfig[value].itemGrants) {
                    if (typeof itemGrant != "string")
                        continue;
                    if (itemGrant.length == 0)
                        continue;
                    CatalogEntry.requirements.push({ "requirementType": "DenyOnItemOwnership", "requiredId": itemGrant, "minQuantity": 1 });
                    CatalogEntry.itemGrants.push({ "templateId": itemGrant, "quantity": 1 });
                }
                const todayAtMidnight = new Date();
                todayAtMidnight.setHours(24, 0, 0, 0);
                const todayOneMinuteBeforeMidnight = new Date(todayAtMidnight.getTime() - 60000);
                const isoDate = todayOneMinuteBeforeMidnight.toISOString();
                CatalogEntry.prices = [{
                        "currencyType": "MtxCurrency",
                        "currencySubType": "",
                        "regularPrice": CatalogConfig[value].price,
                        "finalPrice": CatalogConfig[value].price,
                        "saleExpiration": isoDate,
                        "basePrice": CatalogConfig[value].price
                    }];
                if (CatalogEntry.itemGrants.length > 0) {
                    let uniqueIdentifier = crypto.createHash("sha1").update(`${JSON.stringify(CatalogConfig[value].itemGrants)}_${CatalogConfig[value].price}`).digest("hex");
                    CatalogEntry.devName = uniqueIdentifier;
                    CatalogEntry.offerId = uniqueIdentifier;
                    catalog.storefronts[i].catalogEntries.push(CatalogEntry);
                }
            }
        }
        catch { }
        return catalog;
    }
    getOfferID(offerId) {
        const catalog = this.getItemShop();
        for (let storefront of catalog.storefronts) {
            let findOfferId = storefront.catalogEntries.find(i => i.offerId == offerId);
            if (findOfferId)
                return {
                    name: storefront.name,
                    offerId: findOfferId
                };
        }
    }
    MakeID() {
        return v4();
    }
    sendXmppMessageToAll(body) {
        if (!global.Clients)
            return;
        if (typeof body == "object")
            body = JSON.stringify(body);
        global.Clients.forEach(ClientData => {
            ClientData.client.send(XMLBuilder.create("message")
                .attribute("from", "xmpp-admin@prod.ol.epicgames.com")
                .attribute("xmlns", "jabber:client")
                .attribute("to", ClientData.jid)
                .element("body", `${body}`).up().toString());
        });
    }
    sendXmppMessageToId(body, toAccountId) {
        if (!global.Clients)
            return;
        if (typeof body == "object")
            body = JSON.stringify(body);
        let receiver = global.Clients.find(i => i.accountId == toAccountId);
        if (!receiver)
            return;
        receiver.client.send(XMLBuilder.create("message")
            .attribute("from", "xmpp-admin@prod.ol.epicgames.com")
            .attribute("to", receiver.jid)
            .attribute("xmlns", "jabber:client")
            .element("body", `${body}`).up().toString());
    }
    getPresenceFromUser(fromId, toId, offline) {
        if (!global.Clients)
            return;
        let SenderData = global.Clients.find(i => i.accountId == fromId);
        let ClientData = global.Clients.find(i => i.accountId == toId);
        if (!SenderData || !ClientData)
            return;
        let xml = XMLBuilder.create("presence")
            .attribute("to", ClientData.jid)
            .attribute("xmlns", "jabber:client")
            .attribute("from", SenderData.jid)
            .attribute("type", offline ? "unavailable" : "available");
        if (SenderData.lastPresenceUpdate.away)
            xml = xml.element("show", "away").up().element("status", SenderData.lastPresenceUpdate.status).up();
        else
            xml = xml.element("status", SenderData.lastPresenceUpdate.status).up();
        ClientData.client.send(xml.toString());
    }
    async registerUser(discordId, username, email, plainPassword, isServer) {
        email = email.toLowerCase();
        if (!discordId || !username || !email || !plainPassword)
            return { message: "Username/email/password is required.", status: 400 };
        if (await User.findOne({ discordId }))
            return { message: "You already created an account!", status: 400 };
        const accountId = this.MakeID().replace(/-/ig, "");
        // filters
        const emailFilter = /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;
        if (!emailFilter.test(email))
            return { message: "You did not provide a valid email address!", status: 400 };
        if (username.length >= 25)
            return { message: "Your username must be less than 25 characters long.", status: 400 };
        if (username.length < 3)
            return { message: "Your username must be atleast 3 characters long.", status: 400 };
        if (plainPassword.length >= 128)
            return { message: "Your password must be less than 128 characters long.", status: 400 };
        const allowedCharacters = (" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~").split("");
        for (let character of username) {
            if (!allowedCharacters.includes(character))
                return { message: "Your username has special characters, please remove them and try again.", status: 400 };
        }
        const hashedPassword = await bcrypt.hash(plainPassword, 10);
        const lowercaseEmail = email.toLowerCase();
        try {
            log.debug(`Creating account with the username ${username} and email ${lowercaseEmail}`);
            await User.create({
                created: new Date().toISOString(),
                banne: false,
                discordId: discordId,
                accountId: this.MakeID(),
                username: username,
                username_lower: username.toLowerCase(),
                email: email.toLowerCase(),
                password: hashedPassword,
                isServer: isServer,
                matchmakingId: this.MakeID(),
            }).then(async (i) => {
                log.debug(`Created user with the username ${username} and email ${lowercaseEmail}`);
                await Profile.create({
                    created: i.created,
                    accountId: i.accountId,
                    profiles: await profileManager.createProfiles(i.accountId ? i.accountId : "")
                });
                log.debug(`Created profile for the user with the username ${username} and email ${lowercaseEmail}`);
                await Friends.create({ created: i.created, accountId: i.accountId });
                log.debug(`Created friends for the user with the username ${username} and email ${lowercaseEmail}`);
            });
        }
        catch (err) {
            if (err.code == 11000)
                return { message: `Username or email is already in use.`, status: 400 };
            console.error(err);
            return { message: "An unknown error has occured, please try again later.", status: 400 };
        }
        ;
        return { message: `Successfully created an account with the username ${username}`, status: 200 };
    }
    DecodeBase64(str) {
        return Buffer.from(str, 'base64').toString();
    }
    async UpdateTokens() {
        /*fs.writeFileSync("../../../tokens.json", JSON.stringify({
            accessTokens: global.accessTokens,
            refreshTokens: global.refreshTokens,
            clientTokens: global.clientTokens
        }, null, 2));*/
        await global.kv.set("tokens", JSON.stringify({
            accessTokens: global.accessTokens,
            refreshTokens: global.refreshTokens,
            clientTokens: global.clientTokens
        }, null, 2));
    }
    async FetchApplication() {
        const req = await fetch("https://discord.com/api/v10/applications/@me", {
            method: "GET",
            headers: {
                Authorization: `Bot ${process.env.BOT_TOKEN}`
            }
        });
        const res = await req.json();
        return res;
    }
    async matchmaker(port) {
        if (global.matchmaker) {
            return global.matchmaker;
        }
        const app = express();
        const wss = new WebSocketServer({
            noServer: true
        });
        let globalState = {
            queues: {},
            connectedClients: 0
        };

        function initializeQueue(queueId) {
            if (!globalState.queues[queueId]) {
                globalState.queues[queueId] = {
                    players: [],
                    gameOpen: false,
                    postrequestReceived: false,
                    matchId: "",
                    sessionId: ""
                };
            }
            return globalState.queues[queueId];
        }

        app.get('/start', (req, res) => {
            let {
                region,
                playlist
            } = req.query;

            if (!region || !playlist) {
                return res.status(400).json({
                    error: "Region und Playlist erforderlich"
                });
            }

            playlist = playlist.toLowerCase();
            region = region.toUpperCase();

            const queueId = `${playlist}:${region}`;
            const queue = initializeQueue(queueId);
            queue.gameOpen = true;
            queue.postrequestReceived = false;

            res.json({
                success: true,
                queueId
            });
        });
        
        app.get('/close', (req, res) => {
            let {
                region,
                playlist
            } = req.query;

            if (!region || !playlist) {
                return res.status(400).json({
                    error: "Region und Playlist erforderlich"
                });
            }

            playlist = playlist.toLowerCase();
            region = region.toUpperCase();

            const queueId = `${playlist}:${region}`;
            const queue = globalState.queues[queueId];

            if (!queue) {
                return res.status(404).json({
                    error: "Queue not found",
                    success: false,
                    queueId
                });
            }

            const wasOpen = queue.gameOpen;
            queue.gameOpen = false;
            queue.postrequestReceived = false;

            // Send close message to all connected players in this queue
            queue.players.forEach(player => {
                if (player.ws.readyState === player.ws.OPEN) {
                    player.ws.send(JSON.stringify({
                        "payload": {
                            "state": "QueueClosed",
                            "queueId": queueId,
                            "reason": "Queue manually closed"
                        },
                        "name": "StatusUpdate"
                    }));
                }
            });

            res.json({
                success: true,
                queueId,
                message: "Queue successfully closed",
                wasOpen: wasOpen
            });
        });
        
        app.get('/status', (req, res) => {
            const status = {};
            Object.keys(globalState.queues).forEach(queueId => {
                const queue = globalState.queues[queueId];
                status[queueId] = {
                    playersInQueue: queue.players.length,
                    gameOpen: queue.gameOpen
                };
            });
            res.json({
                totalConnectedClients: globalState.connectedClients,
                queues: status
            });
        });

        wss.on('connection', async (ws, req) => {
            if (ws.protocol.toLowerCase().includes("xmpp")) {
                return ws.close();
            }
            let region, playlist;
            try {
                if (req.headers.authorization && req.headers.authorization.includes('Bearer')) {
                    const authParts = req.headers.authorization.split(' ');
                    if (authParts.length >= 5) {
                        const base64Token = authParts[4];
                        try {
                            const decodedToken = Buffer.from(base64Token, 'base64').toString('utf-8');
                            const tokenData = JSON.parse(decodedToken);
                            if (tokenData.options && tokenData.options.bucketId) {
                                const bucketParts = tokenData.options.bucketId.split(':');
                                if (bucketParts.length >= 4) {
                                    region = bucketParts[2];
                                    playlist = bucketParts[3];
                                }
                            }
                        } catch (tokenError) {
                            console.error('Token JSON parsing error:', tokenError);
                        }
                    } else {}
                }
            } catch (error) {
                console.error('Authorization header parsing error:', error);
            }
            if (!region || !playlist) {
                try {
                    if (req.url && req.url !== '//') {
                        if (req.url.includes('?')) {
                            const queryString = req.url.split('?')[1];
                            if (queryString) {
                                const params = new URLSearchParams(queryString);
                                region = region || params.get('region');
                                playlist = playlist || params.get('playlist');
                            }
                        }
                        if (!region || !playlist) {
                            try {
                                const host = req.headers.host || req.headers.Host || 'localhost:8585';
                                const fullUrl = `http://${host}${req.url}`;
                                const url = new URL(fullUrl);
                                region = region || url.searchParams.get('region');
                                playlist = playlist || url.searchParams.get('playlist');
                            } catch (urlError) {
                                console.error('URL constructor failed:', urlError);
                            }
                        }
                        if (!region || !playlist) {
                            const regionMatch = req.url.match(/[?&]region=([^&]+)/);
                            const playlistMatch = req.url.match(/[?&]playlist=([^&]+)/);
                            region = region || (regionMatch ? decodeURIComponent(regionMatch[1]) : null);
                            playlist = playlist || (playlistMatch ? decodeURIComponent(playlistMatch[1]) : null);
                        }
                    }
                } catch (error) {
                    console.error('URL parsing error:', error);
                }
            }
            if (!region || !playlist) {
                console.warn('Could not extract region/playlist, using defaults');
                region = region || 'EU';
                playlist = playlist || 'playlist_defaultsolo';
            }
            const queueId = `${playlist}:${region}`;
            const queue = initializeQueue(queueId);
            const clientNumber = ++globalState.connectedClients;
            const ticketId = createHash('md5').update(`1${Date.now()}${clientNumber}`).digest('hex');
            const matchId = createHash('md5').update(`2${Date.now()}${clientNumber}`).digest('hex');
            const sessionId = createHash('md5').update(`3${Date.now()}${clientNumber}`).digest('hex');
            const playerData = {
                ws,
                ticketId,
                matchId,
                sessionId,
                joinTime: Date.now()
            };
            queue.players.push(playerData);
            setTimeout(() => logAndExecute(Connecting), 20);
            setTimeout(() => logAndExecute(Waiting), 40);
            setTimeout(() => logAndExecute(Queued), 60);
            setTimeout(() => logAndExecute(SessionAssignment), 80);
            async function Connecting() {
                if (ws.readyState === ws.OPEN) {
                    ws.send(JSON.stringify({
                        "payload": {
                            "state": "Connecting",
                            "queueId": queueId
                        },
                        "name": "StatusUpdate"
                    }));
                }
            }
            async function Waiting() {
                if (ws.readyState === ws.OPEN) {
                    ws.send(JSON.stringify({
                        "payload": {
                            "totalPlayers": 1,
                            "connectedPlayers": queue.players.length,
                            "state": "Waiting",
                            "queueId": queueId
                        },
                        "name": "StatusUpdate"
                    }));
                }
            }
            async function Queued() {
                if (ws.readyState !== ws.OPEN) return;
                const queuedPlayers = queue.players.length;
                const estimatedWaitSec = queuedPlayers * 2;
                const status = queuedPlayers === 0 ? 2 : 3;
                ws.send(JSON.stringify({
                    "payload": {
                        "ticketId": ticketId,
                        "queuedPlayers": queuedPlayers,
                        "estimatedWaitSec": estimatedWaitSec,
                        "status": status,
                        "state": "Queued",
                        "queueId": queueId
                    },
                    "name": "StatusUpdate"
                }));
                if (queuedPlayers > 0) {
                    setTimeout(() => logAndExecute(Queued), 1800);
                }
            }
            async function SessionAssignment() {
                if (ws.readyState !== ws.OPEN) return;

                while (!queue.gameOpen && ws.readyState === ws.OPEN) {
                    await new Promise(resolve => setTimeout(resolve, 50));
                }

                if (ws.readyState === ws.OPEN && queue.gameOpen) {
                    ws.send(JSON.stringify({
                        "payload": {
                            "matchId": matchId,
                            "state": "SessionAssignment",
                            "queueId": queueId
                        },
                        "name": "StatusUpdate"
                    }));
                    setTimeout(() => logAndExecute(Join), 10);
                }
            }
            async function Join() {
                if (ws.readyState === ws.OPEN && queue.gameOpen) {
                    ws.send(JSON.stringify({
                        "payload": {
                            "matchId": matchId,
                            "sessionId": sessionId,
                            "joinDelaySec": 1,
                            "queueId": queueId
                        },
                        "name": "Play"
                    }));
                }
            }
            async function logAndExecute(callback) {
                try {
                    await callback();
                } catch (error) {
                    console.error('Error in matchmaking callback:', error);
                }
            }
            ws.on('close', () => {
                globalState.connectedClients--;
                const playerIndex = queue.players.findIndex(p => p.ws === ws);
                if (playerIndex !== -1) {
                    queue.players.splice(playerIndex, 1);
                }
                // REMOVED: Queue deletion when no players are left
                // This ensures the queue stays open until manually closed
            });
            ws.on('error', (error) => {
                console.error('WebSocket error:', error);
            });
        });
        const server = app.listen(port, () => {
            server.on('upgrade', (req, socket, head) => {
                wss.handleUpgrade(req, socket, head, (ws) => {
                    wss.emit('connection', ws, req);
                });
            });
        });
        global.matchmaker = {
            app,
            server,
            wss,
            port,
            state: globalState
        };
        return global.matchmaker;
    }

    async getDivisionPoints(accountId, statType) {
        const eventListPath = path.join(__dirname, "../../../responses/eventlistactive.json");
        const eventList = JSON.parse(fs.readFileSync(eventListPath, 'utf-8'));
        const playerData = await Arena.findOne({ accountId });
        const playerDivision = playerData ? playerData.division : 0;
        const eventWindows = eventList.events?.[0]?.eventWindows || [];
        const eventWindow = eventWindows.find(window =>
            String(window.metadata?.divisionRank) === String(playerDivision)
        );

        if (!eventWindow) {
            console.error("Division nicht gefunden. Möglicherweise ungültige oder nicht übereinstimmende Division.");
            //throw new Error("Division non trouvée dans la liste des événements.");
        }

        const template = eventList?.templates.find(
            t => t.eventTemplateId === eventWindow?.eventTemplateId
        );

        if (!template) {
            console.error("Kein passendes Template gefunden für eventTemplateId:", eventWindow?.eventTemplateId);
            //throw new Error("Aucun template trouvé pour cet événement.");
        }

        const scoringRule = template?.scoringRules.find(rule => rule.trackedStat === statType);

        if (scoringRule) {
            const pointsEarned = scoringRule?.rewardTiers?.[0]?.pointsEarned ?? 0;
            return pointsEarned;
        }

        return 0;
    }
    async updateHypePoints(user, points) {
        const accountId = user?.accountId;
        let playerData = await Arena.findOne({
            accountId
        });
        let currentHype = playerData ? playerData.hype : 0;
        let currentDivision = playerData ? playerData.division : 0;
        currentHype += points;
        const nextDivision = this.getNextDivision(currentHype, currentDivision);
        currentDivision = nextDivision;
        await Arena.updateOne({
            accountId
        }, {
            $set: {
                accountId: accountId,
                hype: currentHype,
                division: currentDivision
            }
        }, {
            upsert: true
        });
        return {
            success: true,
            data: `Points updated to ${currentHype}, Current division: ${currentDivision}`,
        };
    }
    async getNextDivision(hypePoints, currentDivision) {
        const thresholds = [500, 1000, 2500, 4500, 6000, 7500, 10000, 12500, 16000, 99999999];
        for (let i = 0; i < thresholds.length; i++) {
            if (hypePoints < thresholds[i])
                return i;
        }
        return currentDivision;
    }
    // Füge async hier hinzu, um await verwenden zu können
    async addEliminationHypePoints(user) {
        const points = await this.getDivisionPoints(user?.accountId, "TEAM_ELIMS_STAT_INDEX");
        return await this.updateHypePoints(user, points);
    }
    async addVictoryHypePoints(user) {
        const points = await this.getDivisionPoints(user?.accountId, "PLACEMENT_STAT_INDEX");
        return await this.updateHypePoints(user, points);
    }
    async deductBusFareHypePoints(user) {
        const points = await this.getDivisionPoints(user?.accountId, "MATCH_PLAYED_STAT") || 0;
        return await this.updateHypePoints(user, -points);
    }
    async updateHypePoints(user, points) {
        const accountId = user?.accountId;

        let playerData = await Arena.findOne({
            accountId
        });
        let currentHype = playerData ? playerData.hype : 0;
        let currentDivision = playerData ? playerData.division : 0;

        currentHype += points;

        const nextDivision = getNextDivision(currentHype, currentDivision);
        currentDivision = nextDivision;

        await Arena.updateOne({
            accountId
        }, {
            $set: {
                accountId: accountId,
                hype: currentHype,
                division: currentDivision
            }
        }, {
            upsert: true
        });

        return {
            success: true,
            data: `Points mis à jour à ${currentHype}, Division actuelle : ${currentDivision}`,
        };
    }
    async addvbucks(user, amount) {
        const accountId = user?.accountId;
        if (!accountId) {
            return;
        }

        const filter = { accountId: accountId };
        const update = { $inc: { 'profiles.common_core.items.Currency:MtxPurchased.quantity': amount } };
        const options = { new: true };

        const updatedProfile = await Profile?.findOneAndUpdate(filter, update, options);

        if (!updatedProfile || !updatedProfile.profiles?.common_core) {
            return;
        }

        const common_core = updatedProfile.profiles.common_core;
        
        common_core.rvn = (common_core.rvn ?? 0) + 1;
        common_core.commandRevision = (common_core.commandRevision ?? 0) + 1;

        await Profile?.updateOne(filter, { $set: { 'profiles.common_core': common_core } });
    }

    async updateKills(user) {
        const accountId = user?.accountId;

        let playerData = await Arena?.findOne({
            accountId
        });
        let currentKills = playerData ? playerData?.kills : 0;

        currentKills += 1;

        await Arena.updateOne({
            accountId
        }, {
            $set: {
                kills: currentKills
            }
        }, {
            upsert: true
        });

        return {
            success: true,
            data: `Kills aktualisiert auf ${currentKills}`,
        };
    }

    async updateWins(user) {
        const accountId = user?.accountId;

        let playerData = await Arena.findOne({
            accountId
        });
        let currentWins = playerData ? playerData.wins : 0;

        currentWins += 1;

        await Arena.updateOne({
            accountId
        }, {
            $set: {
                wins: currentWins
            }
        }, {
            upsert: true
        });

        return {
            success: true,
            data: `Wins aktualisiert auf ${currentWins}`,
        };
    }

    async updateHypePoints(user, points) {
        const accountId = user?.accountId;

        let playerData = await Arena?.findOne({
            accountId
        });
        let currentHype = playerData ? playerData?.hype : 0;
        let currentDivision = playerData ? playerData?.division : 0;

        currentHype += points;

        const nextDivision = await this?.getNextDivision(currentHype, currentDivision);
        currentDivision = nextDivision;

        await Arena?.updateOne({
            accountId
        }, {
            $set: {
                accountId: accountId,
                hype: currentHype,
                division: currentDivision
            }
        }, {
            upsert: true
        });

        return {
            success: true,
            data: `Points mis à jour à ${currentHype}, Division actuelle : ${currentDivision}`,
        };
    }
}
export default new functions();
//# sourceMappingURL=functions.js.map