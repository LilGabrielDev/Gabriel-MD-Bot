const fs = require("fs");
const isOwnerOrSudo = require("../lib/isOwner");
const { getPrimaryPrefix } = require("../lib/prefix");

const GLOBAL_ASM_PATH = "./data/globalantistatusmention.json";

function readState() {
  try {
    if (!fs.existsSync(GLOBAL_ASM_PATH))
      return {
        enabled: false,
        mode: "warn",
      };
    const raw = fs.readFileSync(GLOBAL_ASM_PATH, "utf8");
    const data = JSON.parse(raw || "{}");
    return {
      enabled: !!data.enabled,
      mode: typeof data.mode === "string" && ["off", "warn", "kick"].includes(data.mode)
        ? data.mode
        : "warn",
    };
  } catch {
    return {
      enabled: false,
      mode: "warn",
    };
  }
}

function writeState(enabled, mode) {
  try {
    if (!fs.existsSync("./data")) fs.mkdirSync("./data", { recursive: true });
    const current = readState();
    const payload = {
      enabled: !!enabled,
      mode:
        typeof mode === "string" && ["off", "warn", "kick"].includes(mode)
          ? mode
          : current.mode,
    };
    fs.writeFileSync(GLOBAL_ASM_PATH, JSON.stringify(payload, null, 2));
  } catch {}
}

async function globalantistatusmentionCommand(sock, chatId, message, args) {
  const senderId = message.key.participant || message.key.remoteJid;
  const isOwner = await isOwnerOrSudo(senderId, sock, chatId);

  if (!message.key.fromMe && !isOwner) {
    await sock.sendMessage(
      chatId,
      { text: "❌ Only bot owner can use this command!" },
      { quoted: message },
    );
    return;
  }

  const argStr = typeof args === "string"
    ? args.trim()
    : Array.isArray(args)
      ? args.join(" ").trim()
      : "";
  const [sub, ...rest] = argStr.split(/\s+/);
  const state = readState();

  if (!sub || !["on", "off", "status", "set", "mode"].includes(sub.toLowerCase())) {
    await sock.sendMessage(
      chatId,
      {
        text: `*🌐 GLOBAL ANTI-STATUS MENTION (Owner only)*\n\n${getPrimaryPrefix()}globalantistatusmention on — Enable globally (auto-enforce in all groups)\n${getPrimaryPrefix()}globalantistatusmention off — Disable globally\n${getPrimaryPrefix()}globalantistatusmention status — Show current status\n${getPrimaryPrefix()}globalantistatusmention set warn — Set warn mode ⚠️\n${getPrimaryPrefix()}globalantistatusmention set kick — Set kick mode 🚫`,
      },
      { quoted: message },
    );
    return;
  }

  if (sub.toLowerCase() === "status") {
    await sock.sendMessage(
      chatId,
      {
        text: `📊 Global Anti-StatusMention is currently *${state.enabled ? "ON" : "OFF"}*\nMode: *${state.mode.toUpperCase()}*`,
      },
      { quoted: message },
    );
    return;
  }

  if (sub.toLowerCase() === "set" || sub.toLowerCase() === "mode") {
    const newMode = rest.join(" ").trim().toLowerCase();
    if (!["warn", "kick"].includes(newMode)) {
      await sock.sendMessage(
        chatId,
        { text: `❗ Usage: ${getPrimaryPrefix()}globalantistatusmention set warn | kick` },
        { quoted: message },
      );
      return;
    }
    writeState(state.enabled, newMode);
    await sock.sendMessage(
      chatId,
      { text: `✅ Global Anti-StatusMention mode set to *${newMode.toUpperCase()}*.` },
      { quoted: message },
    );
    return;
  }

  const enable = sub.toLowerCase() === "on";
  writeState(enable, state.mode);
  await sock.sendMessage(
    chatId,
    {
      text: `${enable ? "✅" : "❌"} Global Anti-StatusMention is now *${enable ? "ENABLED" : "DISABLED"}*.\nStatus mentions will be auto-enforced in all groups where you are admin.`,
    },
    { quoted: message },
  );
}

module.exports = { globalantistatusmentionCommand, readState };
