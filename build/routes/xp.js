import express from "express";
import fs from 'fs';
import path from 'path';
import functions from "../utilities/structs/functions.js";
import Profile from "../model/profiles.js";
import User from "../model/user.js";
import Arena from "../model/arena.js";

const app = express.Router();
const LEVEL_LOOKUP = 0;
const API_KEY = "5c0dad63-37a8-4c44-b696-944cb5e24076";
const ALLOWED_REASONS = [
    "kill", "win", "arenakill", "arenawin",
    "busfare",
    "placement1", "placement2", "placement3", "placement4", "placement5",
    "placement10", "placement20", "placement25"
];
const PLACEMENT_PREFIX = "placement";

const validateRequestParams = (params, requiredFields) => {
    for (const field of requiredFields) {
        if (!params[field]) {
            return { isValid: false, error: `Missing ${field}.` };
        }
    }
    return { isValid: true };
};

const getPlayerData = async (accountId) => {
  const doc = await Arena.findOne({ accountId });
  return doc ?? { hype: 0, division: 0 };
};


const processReasonAction = async (user, reason) => {
    const actions = {
        kill: async () => {
            functions.updateKills(user);
            functions.addvbucks(user, parseInt(process.env.VBUCKS_PER_KILL, 10));
        },
        win: async () => {
            functions.updateWins(user);
            functions.addvbucks(user, parseInt(process.env.VBUCKS_PER_WIN, 10));
        },
        arenakill: async () => {
            functions.addEliminationHypePoints(user);
            functions.updateKills(user);
            functions.addvbucks(user, parseInt(process.env.VBUCKS_PER_KILL, 10));
        },
        arenawin: async () => {
            functions.addVictoryHypePoints(user);
            functions.updateWins(user);
            functions.addvbucks(user, parseInt(process.env.VBUCKS_PER_WIN, 10));
        },
        busfare: async () => {
            const playerData = await getPlayerData(user.accountId);
            const fareKey = `DIVISION_${playerData.division}_BUSFARE`;
            const fare = parseInt(process.env[fareKey] || "0", 10);
            functions.updateHypePoints(user, -fare);
        }
    };

    if (actions[reason]) {
        await actions[reason]();
    } else if (reason.startsWith(PLACEMENT_PREFIX)) {
        const placementKey = reason.replace(PLACEMENT_PREFIX, "");
        const placementPoints = parseInt(process.env[`PLACEMENT_${placementKey}`] || "0", 10);
        functions.updateHypePoints(user, placementPoints);
    }
};

app.get("/wave/ApplyMatchStats", async (req, res) => {
    const { auth, username, reason } = req.query;

    if (auth !== API_KEY) {
        return res.status(401).json({ code: "401", error: "Invalid or missing API key." });
    }

    const validation = validateRequestParams(req.query, ["username", "reason"]);
    if (!validation.isValid) {
        return res.status(400).json({ code: "400", error: validation.error });
    }

    if (!ALLOWED_REASONS.includes(reason)) {
        return res.status(400).json({ 
            code: "400", 
            error: `Invalid reason. Allowed values: ${ALLOWED_REASONS.join(", ")}.` 
        });
    }

    try {
        const user = await User.findOne({ username: username });
        if (!user) {
            return res.status(404).json({ code: "404", error: "User not found." });
        }

        await processReasonAction(user, reason);

        const playerData = await getPlayerData(user.accountId);
        const vbucksamount = await Profile.findOne({ accountId: user.accountId });
        const currency = vbucksamount?.profiles.common_core.items["Currency:MtxPurchased"].quantity;

        return res.status(200).json({
            vbucks: currency,
            hype: playerData.hype,
            division: playerData.division
        });

    } catch (err) {
        console.error("Server error:", err);
        return res.status(500).json({ code: "500", error: "Server error. Check console logs for more details." });
    }
});


const xpRequirements = {
  1: 0,
  2: 10000,
  3: 20000,
  4: 40000,
  5: 40000,
  6: 40000,
  7: 40000,
  8: 50000,
  9: 60000,
  10: 70000,
  11: 80000,
  12: 80000,
  13: 80000,
  14: 80000,
  15: 80000,
  16: 80000,
  17: 80000,
  18: 80000,
  19: 80000,
  20: 80000,
  21: 80000,
  22: 80000,
  23: 80000,
  24: 80000,
  25: 80000,
  26: 80000,
  27: 80000,
  28: 80000,
  29: 80000,
  30: 80000,
  31: 80000,
  32: 80000,
  33: 80000,
  34: 80000,
  35: 80000,
  36: 80000,
  37: 80000,
  38: 80000,
  39: 80000,
  40: 80000,
  41: 80000,
  42: 80000,
  43: 80000,
  44: 80000,
  45: 80000,
  46: 80000,
  47: 80000,
  48: 80000,
  49: 80000,
  50: 80000,
  51: 80000,
  52: 80000,
  53: 80000,
  54: 80000,
  55: 80000,
  56: 80000,
  57: 80000,
  58: 80000,
  59: 80000,
  60: 80000,
  61: 80000,
  62: 80000,
  63: 80000,
  64: 80000,
  65: 80000,
  66: 80000,
  67: 80000,
  68: 80000,
  69: 80000,
  70: 80000,
  71: 80000,
  72: 80000,
  73: 80000,
  74: 80000,
  75: 80000,
  76: 80000,
  77: 80000,
  78: 80000,
  79: 80000,
  80: 80000,
  81: 80000,
  82: 80000,
  83: 80000,
  84: 80000,
  85: 80000,
  86: 80000,
  87: 80000,
  88: 80000,
  89: 80000,
  90: 80000,
  91: 80000,
  92: 80000,
  93: 80000,
  94: 80000,
  95: 80000,
  96: 80000,
  97: 80000,
  98: 80000,
  99: 80000,
  100: 80000
};


function calculateXPForNextLevel(currentLevel) {
    return xpRequirements[currentLevel + 1] || null;
  }
  
  const variantsFilePath = path.join('./responses/xp/variants.json');
  const variants = JSON.parse(fs.readFileSync(variantsFilePath, 'utf8'));
  
  const getVariantsForItem = (templateId) => {
    const lowerTemplateId = templateId.toLowerCase();
    return variants.find(variant => variant.id.toLowerCase() === lowerTemplateId)?.variants || [];
  };

  async function addvbucks(user, amount) {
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
  
  const grantReward = async (accountId, level) => {
    const battlePass = JSON.parse(fs.readFileSync(path.join(`./responses/xp/Season12.json`), 'utf8'));
    const user = await User.findOne({ accountId: accountId });
    const freeRewards = battlePass.freeRewards[level - 1] || {};
    const paidRewards = battlePass.paidRewards[level - 1] || {};
  
    const profile = await Profile.findOne({ accountId: accountId });
    if (!profile) throw new Error('Profile not found.');
  
    const athena = profile.profiles.athena;
    const common_core = profile.profiles.common_core;
  
    if (!athena.items) athena.items = {};
    if (!common_core.items) common_core.items = {};
  
    if (!common_core.items['Currency:MtxPurchased']) {
      common_core.items['Currency:MtxPurchased'] = {
        templateId: 'Currency:MtxPurchased',
        quantity: 0
      };
    }
  
    const giftBoxItemID = functions.MakeID();
    const giftBoxItem = {
      templateId: "GiftBox:gb_battlepass",
      attributes: {
        max_level_bonus: 0,
        fromAccountId: "",
        lootList: [],
        itemGifted: true
      },
      quantity: 1
    };
  
    const processReward = async (reward, accountId) => {
        for (let key in reward) {
          if (key === "Currency:mtxgiveaway") {
            common_core.items['Currency:MtxPurchased'].quantity += reward[key];
            await addvbucks(user, 100);
          } 
          else if (!athena.items[key]) {
            const ID = functions.MakeID();
            const item = {
              templateId: key,
              attributes: {
                item_seen: false,
                variants: getVariantsForItem(key)
              },
              quantity: 1
            };
            athena.items[ID] = item;
            giftBoxItem.attributes.lootList.push({
              itemType: item.templateId,
              itemGuid: ID,
              itemProfile: "athena",
              quantity: 1
            });
          }
        }
      };
      
  
    processReward(freeRewards, accountId);
  
    if (profile.profiles.athena.stats.attributes.book_purchased) {
      processReward(paidRewards, accountId);
    }
  
    if (giftBoxItem.attributes.lootList.length > 0) {
      common_core.items[giftBoxItemID] = giftBoxItem;
  
      athena.rvn += 1;
      athena.commandRevision += 1;
      athena.updated = new Date().toISOString();
      common_core.rvn += 1;
      common_core.commandRevision += 1;
      common_core.updated = new Date().toISOString();
  
      await Profile.findOneAndUpdate({ accountId }, {
        $set: {
          'profiles.athena': athena,
          'profiles.common_core': common_core
        }
      }, { new: true });
  
      functions.sendXmppMessageToId({
        type: "com.epicgames.gift.received",
        payload: {},
        timestamp: new Date().toISOString()
      }, accountId);
    }
  };
  
  async function handleXPUpdate(accountId, xpToAdd) {
    const profile = await Profile.findOne({ accountId: accountId });

    if (!profile) throw new Error('Profile not found.');
  
    const currentLevel = profile.profiles.athena.stats.attributes.level;
    const newXP = profile.profiles.athena.stats.attributes.xp + xpToAdd;
    const xpForNextLevel = xpRequirements[currentLevel + 1] || calculateXPForNextLevel(currentLevel);
    const xpDifference = newXP - xpForNextLevel;
  
    if (xpDifference >= 0) {
      const updatedXP = xpDifference % xpForNextLevel;
  
      await Profile.findOneAndUpdate({ accountId }, {
        $inc: {
          'profiles.athena.stats.attributes.level': 1,
          'profiles.athena.stats.attributes.book_level': 1,
          'profiles.athena.stats.attributes.accountLevel': 1,
        },
        $set: {
          'profiles.athena.stats.attributes.xp': updatedXP,
          'profiles.athena.stats.attributes.book_xp': 10
        }
      });
  
      await grantReward(accountId, currentLevel + 1);
    } else {
      await Profile.findOneAndUpdate({ accountId }, {
        $inc: {
          'profiles.athena.stats.attributes.xp': xpToAdd,
          'profiles.athena.stats.attributes.book_xp': 10
        }
      });
    }
  
    return await Profile.findOne({ accountId: accountId });
  }
  
  app.get("/xplookup", async (req, res) => {
    const { username, reason } = req.query;
  
    if (!username || !reason) {
      return res.status(400).send('Missing parameters.');
    }
  
    try {
      const user = await User.findOne({ username: username});
      if (!user) return res.status(404).send('User not found.');
  
      let xpToAdd;
      if (reason === "lookup") xpToAdd = LEVEL_LOOKUP;
      else return res.status(400).send('Invalid reason.');
  
      const updatedProfile = await handleXPUpdate(user.accountId, xpToAdd);
      const currentlvl = updatedProfile.profiles.athena.stats.attributes.level;
  
      return res.status(200).json({
        status: 'success',
        currentlvl,
        nextlvl: currentlvl + 1,
        xpfornextlvl: xpRequirements[currentlvl + 1] || calculateXPForNextLevel(currentlvl)
      });
    } catch (error) {
      console.error(error);
      return res.status(500).send('Server error.');
    }
  });
  
  app.get("/addxpamount", async (req, res) => {
    const { auth, username, amount } = req.query;
  
    if (!auth || !username || !amount) {
      return res.status(400).send('Missing parameters.');
    }

    if (auth !== "5c0dad63-37a8-4c44-b696-944cb5e24076") {
      return res.status(400).send('Invalid auth.');
    }

  
    try {
      const user = await User.findOne({ username: username });
      if (!user) return res.status(404).send('User not found.');
  
      const xpAmount = Number(amount) || 0;
      const updatedProfile = await handleXPUpdate(user.accountId, xpAmount);
      const currentlvl = updatedProfile.profiles.athena.stats.attributes.level;
      return res.status(200).json({
        status: 'success',
        currentlvl,
        nextlvl: currentlvl + 1,
        xpfornextlvl: xpRequirements[currentlvl + 1] || calculateXPForNextLevel(currentlvl)
      });
    } catch (error) {
      console.error(error);
      return res.status(500).send('Server error.');
    }
  });
  
  export default app;
