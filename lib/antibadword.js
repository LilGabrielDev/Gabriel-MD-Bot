const {
  setAntiBadword,
  getAntiBadword,
  removeAntiBadword,
  incrementWarningCount,
  resetWarningCount,
} = require("../lib/index");
const isAdmin = require("./isAdmin");
const fs = require("fs");
const path = require("path");

// Load antibadword config
function loadAntibadwordConfig(groupId) {
  try {
    const configPath = path.join(__dirname, "../data/userGroupData.json");
    if (!fs.existsSync(configPath)) {
      return {};
    }
    const data = JSON.parse(fs.readFileSync(configPath));
    return data.antibadword?.[groupId] || {};
  } catch (error) {
    console.error("Error loading antibadword config:", error.message);
    return {};
  }
}

async function handleAntiBadwordCommand(sock, chatId, message, match) {
  if (!match) {
    return sock.sendMessage(
      chatId,
      {
        text: `*ANTIBADWORD SETUP*\n\n*.antibadword on*\nTurn on antibadword (default action: delete and warn)\n\n*.antibadword set <action>*\nSet action: delete-only, delete-warn, delete-kick, or warn-kick\n\n*.antibadword off*\nDisables antibadword in this group`,
      },
      { quoted: message },
    );
  }

  if (match === "on") {
    const existingConfig = await getAntiBadword(chatId, "on");
    if (existingConfig?.enabled) {
      return sock.sendMessage(chatId, {
        text: "✅ *AntiBadword is already enabled for this group*",
      });
    }
    await setAntiBadword(chatId, "on", "delete-warn");
    return sock.sendMessage(
      chatId,
      {
        text: "✅ *AntiBadword has been enabled. Use .antibadword set <action> to customize action*",
      },
      { quoted: message },
    );
  }

  if (match === "off") {
    const config = await getAntiBadword(chatId, "on");
    if (!config?.enabled) {
      return sock.sendMessage(
        chatId,
        { text: "⚠️ *AntiBadword is already disabled for this group*" },
        { quoted: message },
      );
    }
    await removeAntiBadword(chatId);
    return sock.sendMessage(
      chatId,
      { text: "✅ *AntiBadword has been disabled for this group*" },
      { quoted: message },
    );
  }

  if (match.startsWith("set")) {
    const action = match.split(" ")[1];
    if (!action || !["delete-only", "delete-warn", "delete-kick", "warn-kick"].includes(action)) {
      return sock.sendMessage(
        chatId,
        { text: "❌ *Invalid action. Choose: delete-only, delete-warn, delete-kick, or warn-kick*" },
        { quoted: message },
      );
    }
    await setAntiBadword(chatId, "on", action);
    return sock.sendMessage(
      chatId,
      { text: `✅ *AntiBadword action set to: ${action}*` },
      { quoted: message },
    );
  }

  return sock.sendMessage(
    chatId,
    { text: "❌ *Invalid command. Use .antibadword to see usage*" },
    { quoted: message },
  );
}

async function handleBadwordDetection(
  sock,
  chatId,
  message,
  userMessage,
  senderId,
) {
  // Check global antibadword status
  let isGlobalEnabled = false;
  try {
    const globalConfigPath = path.join(__dirname, "../data/antibadword.json");
    if (fs.existsSync(globalConfigPath)) {
      const globalConfig = JSON.parse(fs.readFileSync(globalConfigPath));
      if (globalConfig.enabled === false) return;
      if (globalConfig.enabled === true) isGlobalEnabled = true;
    }
  } catch (error) {
    console.error("Error reading global antibadword config:", error);
  }

  const config = loadAntibadwordConfig(chatId);

  // If not globally enabled and not group-enabled, skip
  if (!isGlobalEnabled && !config.enabled) {
    const antiBadwordConfig = await getAntiBadword(chatId, "on");
    if (!antiBadwordConfig?.enabled) return;
  }

  // Skip if not group
  if (!chatId.endsWith("@g.us")) return;

  // Skip if message is from bot
  if (message.key.fromMe) return;

  // List of bad words (converted to lowercase for case-insensitive matching)
  const badWords = [
    "bingwa", "sokoni", "data", "dm", "forex", "trading", "electronics", "sms", "bundle", "idiot", "till", "services", "okoa", "calls", "mins", "gb", "mb", "fuliza", "text", "boobs", "boobies", "tits", "deals", "nigga", "fuck", "dick", "bitch", "bastard", "asshole", "asu", "awyu", "teri ma ki chut", "teri maa ki", "lund", "lund ke baal", "mc", "lodu", "benchod", "shit", "damn", "hell", "piss", "crap", "slut", "whore", "prick", "motherfucker", "cock", "cunt", "pussy", "twat", "wanker", "douchebag", "jackass", "moron", "retard", "scumbag", "skank", "slutty", "arse", "bugger", "sod off", "chut", "laude ka baal", "madar", "behen ke lode", "chodne", "sala kutta", "harami", "randi ki aulad", "gaand mara", "chodu", "lund le", "gandu saala", "kameena", "haramzada", "chamiya", "chodne wala", "chudai", "chutiye ke baap", "fck", "fckr", "fcker", "fuk", "fukk", "fcuk", "btch", "bch", "bsdk", "f*ck", "assclown", "a**hole", "f@ck", "b!tch", "d!ck", "n!gga", "f***er", "s***head", "a$$", "l0du", "lund69", "spic", "chink", "cracker", "towelhead", "gook", "kike", "paki", "honky", "wetback", "raghead", "jungle bunny", "sand nigger", "beaner", "blowjob", "handjob", "cum", "cumshot", "jizz", "deepthroat", "fap", "hentai", "milf", "anal", "orgasm", "dildo", "vibrator", "gangbang", "threesome", "porn", "sex", "xxx", "fag", "faggot", "dyke", "tranny", "homo", "sissy", "fairy", "lesbo", "weed", "pot", "coke", "heroin", "meth", "crack", "dope", "bong", "kush", "hash", "trip", "rolling"
  ];

  const lowerMessage = userMessage.toLowerCase();
  let containsBadWord = false;

  // Check for each bad word in the message
  for (const badWord of badWords) {
    const escapedBadWord = badWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(\\b|\\s|^)${escapedBadWord}(\\b|\\s|$)`, 'i');

    if (regex.test(lowerMessage)) {
      containsBadWord = true;
      break;
    }
  }

  if (!containsBadWord) return;

  // Use isAdmin helper for reliable bot-admin and sender-admin detection
  try {
    const { isBotAdmin, isSenderAdmin } = await isAdmin(sock, chatId, senderId);
    if (!isBotAdmin) return;
    if (isSenderAdmin) return;
  } catch (err) {
    console.error("Error checking admin status in antibadword:", err);
    return;
  }

  // Delete message immediately
  try {
    await sock.sendMessage(chatId, {
      delete: message.key,
    });
  } catch (err) {
    console.error("Error deleting message:", err);
    return;
  }

  // Determine action: use group config if available, otherwise default to delete-only for global override
  const antiBadwordConfig = await getAntiBadword(chatId, "on");
  const action = antiBadwordConfig?.action || "delete-only";

  // Take action based on config
  switch (action) {
    case "delete-only":
      break;

    case "delete-warn":
      await sock.sendMessage(chatId, {
        text: `*@${senderId.split("@")[0]} bad words are not allowed here. Warning 1/3*`,
        mentions: [senderId],
      });
      const warningCountDeleteWarn = await incrementWarningCount(chatId, senderId);
      if (warningCountDeleteWarn >= 3) {
        try {
          await sock.groupParticipantsUpdate(chatId, [senderId], "remove");
          await resetWarningCount(chatId, senderId);
          await sock.sendMessage(chatId, {
            text: `*@${senderId.split("@")[0]} has been kicked after 3 warnings*`,
            mentions: [senderId],
          });
        } catch (error) {
          console.error("Error kicking user after warnings:", error);
        }
      }
      break;

    case "delete-kick":
      try {
        await sock.groupParticipantsUpdate(chatId, [senderId], "remove");
        await sock.sendMessage(chatId, {
          text: `*@${senderId.split("@")[0]} has been kicked for using bad words*`,
          mentions: [senderId],
        });
      } catch (error) {
        console.error("Error kicking user:", error);
      }
      break;

    case "warn-kick":
      const warningCountWarnKick = await incrementWarningCount(chatId, senderId);
      if (warningCountWarnKick >= 3) {
        try {
          await sock.groupParticipantsUpdate(chatId, [senderId], "remove");
          await resetWarningCount(chatId, senderId);
          await sock.sendMessage(chatId, {
            text: `*@${senderId.split("@")[0]} has been kicked after 3 warnings*`,
            mentions: [senderId],
          });
        } catch (error) {
          console.error("Error kicking user after warnings:", error);
        }
      } else {
        await sock.sendMessage(chatId, {
          text: `*@${senderId.split("@")[0]} warning ${warningCountWarnKick}/3 for using bad words*`,
          mentions: [senderId],
        });
      }
      break;
  }
}

module.exports = {
  handleAntiBadwordCommand,
  handleBadwordDetection,
};
