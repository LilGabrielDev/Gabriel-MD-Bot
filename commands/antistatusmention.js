const fs = require("fs");
const path = require("path");
const isAdmin = require("../lib/isAdmin");

// ─── Persistence ──────────────────────────────────────────────────────────────
const DATA_PATH = path.join(__dirname, "../data/antistatusmention.json");

function loadData() {
  try {
    if (fs.existsSync(DATA_PATH))
      return JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  } catch {
    /* ignore */
  }
  return {};
}

function saveData(data) {
  try {
    const dir = path.dirname(DATA_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
  } catch {
    /* ignore */
  }
}

function getGroupCfg(jid) {
  const data = loadData();
  return data[jid] || { mode: "off", warnLimit: 3 };
}

function setGroupCfg(jid, cfg) {
  const data = loadData();
  data[jid] = cfg;
  saveData(data);
}

// ─── Formatting helper ────────────────────────────────────────────────────────
function fmt(msg) {
  return `╭━━━ᕙ    Gabriel MD    ᕗ━━━\n├━━━≫ ANTISTATUSMENTION ≪━━━\n├ \n├ ${msg}\n╰━━━━━━━━━━━━━━━━ᕗ\n> Powered by Gabriel`;
}

// ─── Command Handler ──────────────────────────────────────────────────────────
async function antistatusmentionCommand(sock, chatId, message, args) {
  const senderId = message.key.participant || message.key.remoteJid;

  // Group check
  if (!chatId.endsWith("@g.us")) {
    return await sock.sendMessage(
      chatId,
      { text: fmt("❌ Groups only, genius. 😤") },
      { quoted: message },
    );
  }

  // Admin checks
  const adminStatus = await isAdmin(sock, chatId, senderId);

  if (!adminStatus.isSenderAdmin) {
    return await sock.sendMessage(
      chatId,
      { text: fmt("❌ Admins only. You're not special enough. 😒") },
      { quoted: message },
    );
  }

  if (!adminStatus.isBotAdmin) {
    return await sock.sendMessage(
      chatId,
      { text: fmt("⚠️ Make me admin first. I can't delete messages without power. 🙄") },
      { quoted: message },
    );
  }

  const sub = (args[0] || "").toLowerCase();

  // ── Toggle modes ──
  const validModes = ["off", "warn", "kick"];

  if (validModes.includes(sub)) {
    const cfg = getGroupCfg(chatId);
    if (cfg.mode === sub) {
      return await sock.sendMessage(
        chatId,
        { text: fmt(`⚠️ AntiStatusMention is already *${sub.toUpperCase()}*. Pay attention. 😒`) },
        { quoted: message },
      );
    }

    cfg.mode = sub;
    setGroupCfg(chatId, cfg);

    const desc =
      sub === "off"
        ? "✅ Status mentions are now allowed. Hope that's intentional. 🙄"
        : sub === "warn"
          ? `⚠️ Status mentions deleted + user warned.\nHit the warn limit and they're KICKED. 😈`
          : "🚫 Status mention = Instant kick. Zero tolerance. 😈";

    return await sock.sendMessage(
      chatId,
      { text: fmt(`✅ AntiStatusMention set to *${sub.toUpperCase()}*.\n├ ${desc}`) },
      { quoted: message },
    );
  }

  // ── Set warn limit ──
  if (sub === "warnlimit" || sub === "setwarncount") {
    const limit = parseInt(args[1], 10);
    if (isNaN(limit) || limit < 1 || limit > 20) {
      return await sock.sendMessage(
        chatId,
        { text: fmt("❗ Invalid limit. Use a number between 1-20.\n├ Example: .antistatusmention warnlimit 3") },
        { quoted: message },
      );
    }
    const cfg = getGroupCfg(chatId);
    cfg.warnLimit = limit;
    setGroupCfg(chatId, cfg);
    return await sock.sendMessage(
      chatId,
      { text: fmt(`✅ Warn limit set to *${limit}*. Hit that and they're out. 😈`) },
      { quoted: message },
    );
  }

  // ── Show current status ──
  const cfg = getGroupCfg(chatId);

  await sock.sendMessage(
    chatId,
    {
      text: fmt(
        `📊 Current mode: *${cfg.mode.toUpperCase()}*\n` +
        `├ Warn limit: *${cfg.warnLimit}* (set with .antistatusmention warnlimit <number>)\n` +
        `├ \n` +
        `├ 📖 *How to use:*\n` +
        `├ .antistatusmention off — Allow status mentions ✅\n` +
        `├ .antistatusmention warn — Delete + warn user ⚠️\n` +
        `├ .antistatusmention kick — Delete + instant kick 🚫\n` +
        `├ \n` +
        `├ In warn mode, hitting the limit\n` +
        `├ = auto kick. 😈\n` +
        `├ \n` +
        `├ Aliases: .antimention`,
      ),
    },
    { quoted: message },
  );
}

// ─── Auto-detection hook ─────────────────────────────────────────────────────
async function handleStatusMentionDetection(sock, chatId, message, senderId) {
  if (!chatId.endsWith("@g.us")) return;

  // Check global toggle first
  const globalState = require("./globalantistatusmention").readState();
  const isGlobalOn = globalState.enabled;

  const cfg = getGroupCfg(chatId);

  // Group-level "off" only skips if global is also off
  if (cfg.mode === "off" && !isGlobalOn) return;

  // Determine effective mode: global overrides group when global is on
  const effectiveMode = isGlobalOn
    ? (cfg.mode === "off" ? globalState.mode : cfg.mode)
    : cfg.mode;

  // Skip if sender is admin/owner
  const isOwnerOrSudo = require("../lib/isOwner");
  const isOwner =
    message.key.fromMe || (await isOwnerOrSudo(senderId, sock, chatId));
  const adminStatus = await isAdmin(sock, chatId, senderId);
  if (isOwner || adminStatus.isSenderAdmin) return;

  // Check if the message mentions someone (extended text or direct mentions)
  const mentionedJid =
    message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const quotedParticipant =
    message.message?.extendedTextMessage?.contextInfo?.participant || null;
  const hasMention = mentionedJid.length > 0 || quotedParticipant !== null;

  if (!hasMention) return;

  const senderNum = senderId.split("@")[0];
  const isBotAdmin = adminStatus.isBotAdmin;

  // Determine all mentioned users for warn-limit tracking
  const targets = hasMention
    ? mentionedJid.length > 0
      ? mentionedJid
      : [quotedParticipant]
    : [];

  // Delete the message
  if (
    (effectiveMode === "warn" || effectiveMode === "kick") &&
    isBotAdmin
  ) {
    try {
      await sock.sendMessage(chatId, { delete: message.key });
    } catch {}
  }

  // Warn
  if (effectiveMode === "warn") {
    await sock.sendMessage(
      chatId,
      {
        text: `⚠️ @${senderNum} — status mentions are not allowed here.\n├ Delete + warn applied. Hit the limit and you're *kicked*. 😈`,
        mentions: [senderId],
      },
    );

    // Track warnings per-user in group
    const data = loadData();
    const warnKey = `warns_${chatId}`;
    if (!data[warnKey]) data[warnKey] = {};
    if (!data[warnKey][senderId]) data[warnKey][senderId] = 0;
    data[warnKey][senderId]++;

    // Auto-kick at limit
    if (data[warnKey][senderId] >= cfg.warnLimit) {
      if (isBotAdmin) {
        try {
          await sock.groupParticipantsUpdate(chatId, [senderId], "remove");
          await sock.sendMessage(
            chatId,
            {
              text: `🚫 @${senderNum} was *kicked* for hitting the warn limit (${cfg.warnLimit} status mentions). Zero tolerance. 😈`,
              mentions: [senderId],
            },
          );
        } catch {}
      }
      delete data[warnKey][senderId];
    }

    saveData(data);
  }

  // Kick
  if (effectiveMode === "kick" && isBotAdmin) {
    try {
      await sock.groupParticipantsUpdate(chatId, [senderId], "remove");
      await sock.sendMessage(
        chatId,
        {
          text: `🚫 @${senderNum} was *instant-kicked* for mentioning a status. Zero tolerance. 😈`,
          mentions: [senderId],
        },
      );
    } catch {}
  }
}

module.exports = {
  antistatusmentionCommand,
  handleStatusMentionDetection,
  readState: loadData,
};
