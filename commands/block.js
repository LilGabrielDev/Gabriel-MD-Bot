"use strict";

const { fmt } = require("../lib/theme");
const { resolvePhoneJid } = require("../lib/phone-utils");
const isOwnerOrSudo = require("../lib/isOwner");

// action = 'block' | 'unblock'
async function setBlock(sock, jid, action) {
  await sock.updateBlockStatus(jid, action);
}

async function blockCommand(sock, chatId, message) {
  const senderId = message.key.participant || message.key.remoteJid;
  const isOwner =
    message.key.fromMe || (await isOwnerOrSudo(senderId, sock, chatId));

  if (!isOwner) {
    return sock.sendMessage(
      chatId,
      { text: fmt("⛔ Only the owner can block/unblock numbers.") },
      { quoted: message },
    );
  }

  const rawText = (
    message.message?.extendedTextMessage?.text ||
    message.message?.conversation ||
    ""
  ).trim();
  const parts = rawText.split(/\s+/);
  const rawCmd = parts[0].replace(/^\./, "").toLowerCase();
  const args = parts.slice(1);

  const isBlock = rawCmd === "block" || rawCmd === "blocknum";
  const isUnblock = rawCmd === "unblock" || rawCmd === "unblocknum";

  // ── Collect targets ────────────────────────────────────────────────
  const targets = [];

  // @mentions
  const mentionedJid =
    message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  for (const j of mentionedJid) {
    const resolved = resolvePhoneJid(j);
    if (resolved && !targets.includes(resolved)) targets.push(resolved);
  }

  // Reply-quoted participant
  const quoted =
    message.message?.extendedTextMessage?.contextInfo?.participant ||
    message.message?.extendedTextMessage?.contextInfo?.remoteJid;
  if (quoted && !targets.length) {
    const resolved = resolvePhoneJid(quoted);
    if (resolved) targets.push(resolved);
  }

  // Raw phone number arg (blocknum / unblocknum)
  if (!targets.length && args[0]) {
    const digits = args[0].replace(/\D/g, "");
    if (digits.length >= 7) targets.push(`${digits}@s.whatsapp.net`);
  }

  if (!targets.length) {
    const verb = isBlock ? "block" : "unblock";
    return sock.sendMessage(
      chatId,
      {
        text: fmt(
          `❌ No target found.\n\n` +
            `*Usage:*\n` +
            `• \`.${verb} @user\` — mention them\n` +
            `• Reply to their message + \`.${verb}\`\n` +
            `• \`.${verb}num 2547XXXXXXXX\` — by phone number`,
        ),
      },
      { quoted: message },
    );
  }

  const action = isBlock ? "block" : "unblock";
  const emoji = isBlock ? "🚫" : "✅";
  const verb = isBlock ? "Blocked" : "Unblocked";

  const results = [];
  for (const t of targets) {
    const num = t.split("@")[0];
    try {
      await setBlock(sock, t, action);
      results.push(`${emoji} *${verb}:* +${num}`);
    } catch (e) {
      results.push(`❌ Failed for +${num}: ${e.message}`);
    }
  }

  await sock.sendMessage(
    chatId,
    {
      text: fmt(results.join("\n")),
      mentions: targets,
    },
    { quoted: message },
  );
}

module.exports = blockCommand;
