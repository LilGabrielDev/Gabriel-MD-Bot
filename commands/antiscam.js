"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Normalizes stylized Unicode text (fonts, bold, script, etc.) to standard Latin characters.
 * Also returns whether the text contained stylized fonts.
 */
function processText(text) {
  if (!text) return { normalized: "", hasStylized: false };

  // Mapping of common stylized unicode characters to their standard latin equivalents
  const charMap = {
    // Bold Serif
    '𝐀': 'A', '𝐁': 'B', '𝐂': 'C', '𝐃': 'D', '𝐄': 'E', '𝐅': 'F', '𝐆': 'G', '𝐇': 'H', '𝐈': 'I', '𝐉': 'J', '𝐊': 'K', '𝐋': 'L', '𝐌': 'M', '𝐍': 'N', '𝐎': 'O', '𝐏': 'P', '𝐐': 'Q', '𝐑': 'R', '𝐒': 'S', '𝐓': 'T', '𝐔': 'U', '𝐕': 'V', '𝐖': 'W', '𝐗': 'X', '𝐘': 'Y', '𝐙': 'Z',
    '𝐚': 'a', '𝐛': 'b', '𝐜': 'c', '𝐝': 'd', '𝐞': 'e', '𝐟': 'f', '𝐠': 'g', '𝐡': 'h', '𝐢': 'i', '𝐣': 'j', '𝐤': 'k', '𝐥': 'l', '𝐦': 'm', '𝐧': 'n', '𝐨': 'o', '𝐩': 'p', '𝐪': 'q', '𝐫': 'r', '𝐬': 's', '𝐭': 't', '𝐮': 'u', '𝐯': 'v', '𝐰': 'w', '𝐱': 'x', '𝐲': 'y', '𝐳': 'z',
    // Bold Sans-serif
    '𝗔': 'A', '𝗕': 'B', '𝗖': 'C', '𝗗': 'D', '𝗘': 'E', '𝗙': 'F', '𝗚': 'G', '𝗛': 'H', '𝗜': 'I', '𝗝': 'J', '𝗞': 'K', '𝗟': 'L', '𝗠': 'M', '𝗡': 'N', '𝗢': 'O', '𝗣': 'P', '𝗤': 'Q', '𝗥': 'R', '𝗦': 'S', '𝗧': 'T', '𝗨': 'U', '𝗩': 'V', '𝗪': 'W', '𝗫': 'X', '𝗬': 'Y', '𝗭': 'Z',
    '𝗮': 'a', '𝗯': 'b', '𝗰': 'c', '𝗱': 'd', '𝗲': 'e', '𝗳': 'f', '𝗴': 'g', '𝗵': 'h', '𝗶': 'i', '狠': 'j', '𝗸': 'k', '𝗹': 'l', '𝗺': 'm', '𝗻': 'n', '𝗼': 'o', '𝐩': 'p', '𝐪': 'q', '𝐫': 'r', '𝐬': 's', '𝐭': 't', '𝐮': 'u', '𝐯': 'v', '𝐰': 'w', '𝐱': 'x', '𝐲': 'y', '𝐳': 'z',
    // Italic Serif
    '𝐴': 'A', '𝐵': 'B', '𝐶': 'C', '𝐷': 'D', '𝐸': 'E', '𝐹': 'F', '𝐺': 'G', '𝐻': 'H', '𝐼': 'I', '𝐽': 'J', '𝐾': 'K', '𝐿': 'L', '𝑀': 'M', '𝑁': 'N', '𝑂': 'O', '𝑃': 'P', '𝑄': 'Q', '𝑅': 'R', '𝑆': 'S', '𝑇': 'T', '𝑈': 'U', '𝑉': 'V', '𝑊': 'W', '𝑋': 'X', '𝑌': 'Y', '𝑍': 'Z',
    '𝑎': 'a', '𝑏': 'b', '𝑐': 'c', '𝑑': 'd', '𝑒': 'e', '𝑓': 'f', '𝑔': 'g', 'ℎ': 'h', '𝑖': 'i', '𝑗': 'j', '𝑘': 'k', '𝑙': 'l', '𝑚': 'm', '𝑛': 'n', '𝑜': 'o', '𝑝': 'p', '𝑞': 'q', '𝑟': 'r', '𝑠': 's', '𝑡': 't', '𝑢': 'u', '𝑣': 'v', '𝑤': 'w', '𝑥': 'x', '𝑦': 'y', '𝑧': 'z',
    // Italic Sans-serif
    '𝘈': 'A', '𝘉': 'B', '𝘊': 'C', '𝘋': 'D', '𝘌': 'E', '𝘍': 'F', '𝘎': 'G', '𝘏': 'H', '𝘐': 'I', '𝘑': 'J', '𝘒': 'K', '𝘓': 'L', '𝘔': 'M', '𝘕': 'N', '𝘖': 'O', '𝘗': 'P', '𝘘': 'Q', '𝘙': 'R', '𝘚': 'S', '𝘛': 'T', '𝘜': 'U', '𝘝': 'V', '𝘞': 'W', '𝘟': 'X', '𝘠': 'Y', '𝘡': 'Z',
    '𝘢': 'a', '𝘣': 'b', '𝘤': 'c', '𝘥': 'd', '𝘦': 'e', '𝘧': 'f', '𝘨': 'g', '𝘩': 'h', '𝘪': 'i', '𝘫': 'j', '𝑘': 'k', '𝑙': 'l', '𝑚': 'm', 'ｎ': 'n', 'ｏ': 'o', 'ｐ': 'p', '𝑞': 'q', '𝓇': 'r', '𝓈': 's', '𝓉': 't', '𝓊': 'u', '𝓋': 'v', '𝓌': 'w', '𝓍': 'x', '𝓎': 'y', '𝓏': 'z',
    // Script
    '𝒜': 'A', 'ℬ': 'B', '𝒞': 'C', '𝒟': 'D', 'ℰ': 'E', 'ℱ': 'F', '𝒢': 'G', 'ℋ': 'H', 'ℐ': 'I', '𝒥': 'J', '𝒦': 'K', 'ℒ': 'L', 'ℳ': 'M', '𝒩': 'N', '𝒪': 'O', '𝒫': 'P', '𝒬': 'Q', 'ℛ': 'R', '𝒮': 'S', '𝒯': 'T', '𝒰': 'U', '𝒱': 'V', '𝒲': 'W', '𝒳': 'X', '𝒴': 'Y', '𝒵': 'Z',
    '𝒶': 'a', '𝒷': 'b', '𝒸': 'c', '𝒹': 'd', 'ℯ': 'e', '𝒻': 'f', 'ℊ': 'g', '𝒽': 'h', '𝒾': 'i', '𝒿': 'j', '𝓀': 'k', '𝓁': 'l', '𝓂': 'm', '𝓃': 'n', 'ℴ': 'o', '𝓅': 'p', '𝓆': 'q', '𝓇': 'r', '𝓈': 's', '𝓉': 't', '𝓊': 'u', '𝓋': 'v', '𝓌': 'w', '𝓍': 'x', '𝓎': 'y', '𝓏': 'z',
    // Fraktur
    '𝔄': 'A', '𝔅': 'B', 'ℭ': 'C', '𝔇': 'D', '𝔈': 'E', '𝔉': 'F', '𝔊': 'G', 'ℌ': 'H', 'ℑ': 'I', '𝔍': 'J', '𝔎': 'K', '𝔏': 'L', '𝔐': 'M', '𝔑': 'N', '𝔒': 'O', '𝔓': 'P', '𝔔': 'Q', 'ℜ': 'R', '𝔖': 'S', '𝔗': 'T', '𝔘': 'U', '𝔙': 'V', '𝔚': 'W', '𝔛': 'X', '𝔜': 'Y', 'ℨ': 'Z',
    '𝔞': 'a', '𝔟': 'b', '𝔳': 'c', '𝔡': 'd', '𝔢': 'e', '𝔣': 'f', '𝔤': 'g', '𝔥': 'h', '𝔦': 'i', '𝔧': 'j', '𝔨': 'k', '𝔩': 'l', '𝔪': 'm', '𝔫': 'n', '𝔬': 'o', '𝔭': 'p', '𝔮': 'q', '𝔯': 'r', '𝔰': 's', '𝔱': 't', '𝔲': 'u', '𝔳': 'v', '𝔴': 'w', '𝔵': 'x', '𝔶': 'y', '𝔷': 'z',
    // Monospace
    '𝙰': 'A', '𝙱': 'B', '𝙲': 'C', '𝙳': 'D', '𝙴': 'E', '𝙵': 'F', '𝙶': 'G', '𝙷': 'H', '𝙸': 'I', '𝙹': 'J', '𝙺': 'K', '𝙻': 'L', '𝙼': 'M', '𝙽': 'N', '𝙾': 'O', '𝙿': 'P', '𝚀': 'Q', '𝚁': 'R', '𝚂': 'S', '𝚃': 'T', '𝚄': 'U', '𝚅': 'V', '𝚆': 'W', '𝚇': 'X', '𝚈': 'Y', '𝚉': 'Z',
    '𝚊': 'a', '𝚋': 'b', '𝚌': 'c', '𝚍': 'd', '𝚎': 'e', '𝚏': 'f', '𝚐': 'g', '𝚑': 'h', '𝚒': 'i', '𝚓': 'j', '𝚔': 'k', '𝚕': 'l', 'ｍ': 'm', 'ｎ': 'n', 'ｏ': 'o', 'ｐ': 'p', '𝚚': 'q', 'ｒ': 'r', 'ｓ': 's', 'ｔ': 't', '𝚞': 'u', 'ｖ': 'v', 'ｗ': 'w', '𝚡': 'x', 'ｙ': 'y', '𝚣': 'z',
    // Double-struck
    '𝔸': 'A', '𝔹': 'B', 'ℂ': 'C', '𝔻': 'D', '𝔼': 'E', '𝔽': 'F', '𝔾': 'G', 'ℍ': 'H', '𝕀': 'I', '𝕁': 'J', '𝕂': 'K', '𝕃': 'L', '𝕄': 'M', 'ℕ': 'N', '𝕆': 'O', 'ℙ': 'P', 'ℚ': 'Q', 'ℝ': 'R', '𝕊': 'S', '𝕋': 'T', '𝕌': 'U', '𝕍': 'V', '𝕎': 'W', '𝕏': 'X', '𝕐': 'Y', 'ℤ': 'Z',
    '𝕒': 'a', '𝕓': 'b', '𝕔': 'c', '𝕕': 'd', '𝕖': 'e', '𝕗': 'f', '𝕘': 'g', '𝕙': 'h', '𝕚': 'i', '𝕛': 'j', '𝕜': 'k', '𝕝': 'l', '𝕞': 'm', '𝕟': 'n', '𝕠': 'o', '𝕡': 'p', '𝕢': 'q', '𝕣': 'r', '𝕤': 's', '𝕥': 't', '𝕦': 'u', '𝕧': 'v', '𝕨': 'w', '𝕩': 'x', '𝕪': 'y', '𝕫': 'z',
    // Digits
    '𝟎': '0', '𝟏': '1', '𝟐': '2', '𝟑': '3', '𝟒': '4', '𝟓': '5', '𝟔': '6', '𝟕': '7', '𝟖': '8', '𝟗': '9',
    '𝟘': '0', '𝟙': '1', '𝟚': '2', '𝟛': '3', '𝟜': '4', '𝟝': '5', '𝟞': '6', '𝟟': '7', '𝟠': '8', '𝟡': '9',
    '𝟶': '0', '𝟷': '1', '𝟸': '2', '𝟹': '3', '𝟺': '4', '𝟻': '5', '𝟼': '6', '𝟽': '7', '𝟾': '8', '𝟿': '9',
    '𝟬': '0', '𝟭': '1', '𝟮': '2', '𝟯': '3', '𝟰': '4', '𝟱': '5', '𝟲': '6', '𝟳': '7', '𝟴': '8', '𝟵': '9',
  };

  let hasStylized = false;
  const chars = Array.from(text);
  const normalized = chars.map(char => {
    if (charMap[char]) {
      hasStylized = true;
      return charMap[char];
    }
    return char;
  }).join("");

  return {
    normalized: normalized.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""),
    hasStylized: hasStylized
  };
}

// ─── Scam phrase patterns ─────────────────────────────────────────────────────
const SCAM_CATEGORIES = [
  {
    label: "Investment Fraud",
    patterns: [
      /double\s+your\s+(money|investment|cash|crypto)/i,
      /\d+[x×%]\s*(profit|return|roi|gains?)\s*(guaranteed|daily|weekly|monthly)?/i,
      /guaranteed\s+(returns?|profits?|income|investment)/i,
      /invest\s+(and|to)\s+(earn|make|get)\s+\d/i,
      /minimum\s+invest(ment)?\s+of?\s+[a-z]*\s*\d/i,
      /withdrawal\s+of\s+[a-z]*\s*\d+\s*(daily|weekly|per day)/i,
      /ponzi|pyramid\s+scheme/i,
      /send\s+(btc|eth|usdt|crypto|coins?|money)\s+(to|and\s+get)/i,
    ],
  },
  {
    label: "Fake Giveaway / Prize",
    patterns: [
      /you\s+(have|'ve|ve|hav)\s+(won|win|been\s+selected)/i,
      /congratulations.{0,40}(won|prize|winner|selected)/i,
      /claim\s+your\s+(prize|reward|gift|winnings?|free\s+iphone|cash)/i,
      /free\s+(iphone|airpods|laptop|car|cash|money|gift\s+card)/i,
      /click\s+(here|the\s+link)\s+to\s+(claim|collect|receive|win)/i,
      /\b(giveaway|give\s*away)\b.{0,30}(click|link|dm|text|whatsapp)/i,
      /send\s+(your\s+)?(details|info|number|address)\s+to\s+claim/i,
    ],
  },
  {
    label: "Phishing / Credential Theft",
    patterns: [
      /verify\s+your\s+(account|whatsapp|bank|mpesa|paypal|number)/i,
      /your\s+account\s+(will\s+be\s+)?(suspended|closed|disabled|banned)/i,
      /enter\s+your\s+(pin|password|otp|code|details)/i,
      /otp\s+(code\s+)?(for\s+verification|expired|invalid)/i,
      /bank\s+(details?|account\s+number)\s+(required|needed|send)/i,
      /log\s*in\s+to\s+(verify|confirm|update)\s+your/i,
    ],
  },
  {
    label: "Loan / Money Mule Scam",
    patterns: [
      /instant\s+loan.{0,30}(no\s+(credit|collateral|security)|apply\s+now)/i,
      /quick\s+(loan|cash)\s+(no\s+documents?|apply\s+now|within\s+\d+\s*(mins?|hours?))/i,
      /transfer\s+(money|funds?)\s+(for\s+me|on\s+my\s+behalf|to\s+this\s+account)/i,
      /i\s+will\s+pay\s+you\s+\d+(%|percent)\s+(commission|for\s+transferring)/i,
      /help\s+me\s+(transfer|move|send)\s+(money|funds?|cash)/i,
    ],
  },
  {
    label: "Crypto / Forex Scam",
    patterns: [
      /forex\s+(trading\s+)?(signal|mentor|expert|guaranteed|profit)/i,
      /crypto\s+(trading\s+)?(signal|mentor|expert|guaranteed|roi)/i,
      /bitcoin\s+(flip|doubler|multiplier|generator)/i,
      /(recover\s+lost\s+crypto|crypto\s+recovery\s+expert)/i,
      /trade\s+(with\s+)?(me|us|our\s+(team|expert))\s+(and\s+earn|for\s+guaranteed)/i,
      /\$\d+\s+(per\s+day|daily)\s+(trading|forex|crypto|signal)/i,
    ],
  },
  {
    label: "Fake Job Offer",
    patterns: [
      /earn\s+\$?\d+(,\d+)?\s+(per\s+(day|week|month)|daily|weekly)\s+(from\s+home|online|working)/i,
      /work\s+from\s+home.{0,40}earn\s+\$?\d+/i,
      /part[\s-]time\s+(job|work|earn).{0,30}(no\s+experience|anyone\s+can)/i,
      /whatsapp\s+(job|task|earn)\s+(daily|weekly|\$\d+)/i,
      /typing\s+job.{0,30}earn\s+\$?\d+/i,
      /data\s+entry.{0,40}no\s+(experience|skill|qualification)/i,
    ],
  },
  {
    label: "Safaricom Data/Till Scam",
    patterns: [
      /\bbingwa\b/i,
      /(?:bingwa|internet|data).{0,100}(?:deals?|offers?|bundles?)/i,
      /(?:bingwa|data|internet).{0,120}(?:till|paybill|mpesa|payment)/i,
      /(?:kes|ksh)\s*\d+.{0,50}(?:gb|mb|sms|minutes?)/i,
      /(?:gb|mb|sms|minutes?).{0,50}(?:kes|ksh)\s*\d+/i,
      /(?:till|paybill)\s*(?:no\.?|number)?\s*[:\-]?\s*\d{5,10}/i,
      /(?:monthly|daily|weekly|tunukiwa)\s+deals?/i,
      /\btill\s*(?:no\.?|number)?\s*[:\-]?\s*\d{5,10}\b/i,
      /(?:\+?254|0)(?:7|1)\d{8}/,
      /midnight\s+plug|spend\s+less/i,
      /dataplug|instant\s+reliable/i,
    ],
  },
];

// ─── Persistence ──────────────────────────────────────────────────────────────
const DATA_PATH = path.join(__dirname, "../data/antiscam.json");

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
  return data[jid] || { enabled: false, action: "delete+warn" };
}

// ─── Match helper ─────────────────────────────────────────────────────────────
function detectScam(text) {
  const { normalized, hasStylized } = processText(text);
  
  // If the text uses stylized fonts and contains common scam indicators, flag it
  const scamIndicators = ["till", "paybill", "gb", "mb", "kes", "ksh", "deals", "offers", "data", "internet", "minutes", "sms", "bingwa"];
  if (hasStylized && scamIndicators.some(ind => normalized.toLowerCase().includes(ind))) {
    return "Stylized Font Scam";
  }

  for (const cat of SCAM_CATEGORIES) {
    for (const pattern of cat.patterns) {
      if (pattern.test(normalized)) return cat.label;
    }
  }
  return null;
}

// ─── Command Handler ──────────────────────────────────────────────────────────
async function antiscamCommand(sock, chatId, message, args) {
  const isOwnerOrSudo = require("../lib/isOwner");
  const isAdmin = require("../lib/isAdmin");
  const senderId = message.key.participant || message.key.remoteJid;

  const isOwner =
    message.key.fromMe || (await isOwnerOrSudo(senderId, sock, chatId));
  const adminStatus = await isAdmin(sock, chatId, senderId);
  const isSenderAdmin = adminStatus.isSenderAdmin;

  const sub = (args[0] || "").toLowerCase();

  // scamcheck is allowed for everyone (useful tool)
  if (sub === "check" || sub === "scamcheck") {
    const checkText = args.slice(1).join(" ");
    if (!checkText)
      return sock.sendMessage(
        chatId,
        {
          text: "❓ Provide text to check.\n\nExample: `.antiscam check I will double your investment`",
        },
        { quoted: message },
      );
    const hit = detectScam(checkText);
    if (hit) {
      return sock.sendMessage(
        chatId,
        {
          text: `🚨 *Scam Detected!*\n\nCategory: *${hit}*\n\n_The provided text matches a known scam pattern._`,
        },
        { quoted: message },
      );
    }
    return sock.sendMessage(
      chatId,
      {
        text: "✅ *No scam patterns detected.*\n\n_Text appears clean based on known patterns._",
      },
      { quoted: message },
    );
  }

  if (!isSenderAdmin && !isOwner) {
    return sock.sendMessage(
      chatId,
      { text: "🚫 *Only admins can configure antiscam.*" },
      { quoted: message },
    );
  }

  const data = loadData();
  const cfg = data[chatId] || { enabled: false, action: "delete+warn" };

  if (!sub) {
    // No argument → flip current state (same as antivv)
    cfg.enabled = !cfg.enabled;
    data[chatId] = cfg;
    saveData(data);

    const icon = cfg.enabled ? "✅" : "❌";
    const label = cfg.enabled ? "ENABLED" : "DISABLED";

    await sock.sendMessage(chatId, {
      react: { text: cfg.enabled ? "🕵️" : "🙈", key: message.key },
    });
    return sock.sendMessage(
      chatId,
      {
        text:
          `${icon} *Anti-Scam ${label}*\n\n` +
          `Action: *${cfg.action}*\n` +
          `${cfg.enabled ? "I will scan every message for fraud patterns (including stylized fonts, Tills, and phone numbers)." : "Automatic scam detection is now off."}\n\n` +
          `_Tip: Use .antiscam action <type> to change behavior or .antiscam check <text> to test._`,
      },
      { quoted: message },
    );
  }

  if (sub === "on") {
    data[chatId] = { ...cfg, enabled: true };
    saveData(data);
    return sock.sendMessage(
      chatId,
      {
        text: `🕵️ *Anti-Scam: ON*\n\nAction: *${cfg.action}*\nI will scan every message for fraud patterns (including stylized fonts, Tills, and phone numbers).`,
      },
      { quoted: message },
    );
  }

  if (sub === "off") {
    data[chatId] = { ...cfg, enabled: false };
    saveData(data);
    return sock.sendMessage(
      chatId,
      { text: "🕵️ *Anti-Scam: OFF*" },
      { quoted: message },
    );
  }

  if (sub === "action") {
    const act = (args[1] || "").toLowerCase();
    const valid = ["delete+warn", "delete", "warn", "kick"];
    if (!valid.includes(act)) {
      return sock.sendMessage(
        chatId,
        {
          text: `❌ Invalid action. Choose: ${valid.map((a) => `\`${a}\``).join(", ")}`,
        },
        { quoted: message },
      );
    }
    data[chatId] = { ...cfg, action: act };
    saveData(data);
    return sock.sendMessage(
      chatId,
      { text: `✅ Action set to *${act}*.` },
      { quoted: message },
    );
  }

  return sock.sendMessage(
    chatId,
    {
      text: "Usage: `.antiscam on | off | action <delete+warn|delete|warn|kick> | check <text>`",
    },
    { quoted: message },
  );
}

// ─── Detection Hook ───────────────────────────────────────────────────────────
async function handleScamDetection(sock, chatId, message, text, senderId) {
  if (!chatId.endsWith("@g.us")) return;

  const cfg = getGroupCfg(chatId);
  if (!cfg.enabled) return;

  // Skip if sender is admin/owner
  const isOwnerOrSudo = require("../lib/isOwner");
  const isAdmin = require("../lib/isAdmin");
  const isOwner =
    message.key.fromMe || (await isOwnerOrSudo(senderId, sock, chatId));
  const adminStatus = await isAdmin(sock, chatId, senderId);
  if (isOwner || adminStatus.isSenderAdmin) return;

  if (!text || text.length < 10) return;

  const hit = detectScam(text);
  if (!hit) return;

  const senderNum = senderId.split("@")[0];
  const action = cfg.action;
  const isBotAdmin = adminStatus.isBotAdmin;

  // Delete
  if (
    (action === "delete" || action === "delete+warn" || action === "kick") &&
    isBotAdmin
  ) {
    try {
      await sock.sendMessage(chatId, { delete: message.key });
    } catch {}
  }

  // Warn
  if (action === "delete+warn" || action === "warn") {
    await sock.sendMessage(chatId, {
      text: `🚨 *Scam Alert!*\n\n@${senderNum} — your message was flagged as a potential *${hit}*.\n\n⚠️ Sharing fraudulent content may result in removal.`,
      mentions: [senderId],
    });
  }

  // Kick
  if (action === "kick" && isBotAdmin) {
    try {
      await sock.groupParticipantsUpdate(chatId, [senderId], "remove");
      await sock.sendMessage(chatId, {
        text: `🚫 @${senderNum} was *removed* for posting suspected *${hit}* content.`,
        mentions: [senderId],
      });
    } catch {}
  }
}

module.exports = { antiscamCommand, handleScamDetection, readState: loadData };
