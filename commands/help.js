const settings = require("../settings");
const { getPrimaryPrefix } = require("../lib/prefix");
const fs = require("fs");
const path = require("path");

// ─── helpers for dynamic data ───────────────────────────────────
function formatUptime() {
  const total = Math.floor(process.uptime());
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0) parts.push(`${s}s`);
  return parts.join(" ") || "0s";
}

async function getBotMode(sock) {
  try {
    const data = JSON.parse(fs.readFileSync("./data/messageCount.json"));
    if (typeof data.isPublic === "boolean") return data.isPublic ? "Public" : "Private";
  } catch {}
  if (sock && typeof sock.public === "boolean") return sock.public ? "Public" : "Private";
  return settings.commandMode === "public" ? "Public" : "Private";
}

async function getSenderName(sock, senderId) {
  try {
    // Use sock.getName to get the actual WhatsApp display name
    const name = await sock.getName(senderId);
    // getName returns a Promise for groups, string for individuals
    const resolved = typeof name?.then === "function" ? await name : name;
    if (resolved && resolved !== senderId && resolved !== senderId.split("@")[0]) {
      return resolved;
    }
  } catch {}
  // Fallback: check store.contacts directly
  try {
    const store = require("../lib/lightweight_store");
    const contact = store.contacts[senderId];
    if (contact && contact.name) return contact.name;
  } catch {}
  // Last fallback
  return senderId.split("@")[0];
}

// ─── command ────────────────────────────────────────────────────
async function helpCommand(sock, chatId, message) {
  const senderId = message.key.participant || message.key.remoteJid || "";
  const isGroup = message.key.remoteJid && message.key.remoteJid.endsWith("@g.us");

  const senderName = await getSenderName(sock, senderId);
  const mode = await getBotMode(sock);
  const uptime = formatUptime();
  const senderNum = senderId.split("@")[0];
  const isOwner = settings.ownerNumber === senderNum;

  // Read premium status from premium.json
  let isPremium = isOwner;
  try {
    const premiumData = JSON.parse(fs.readFileSync("./data/premium.json", "utf8"));
    if (Array.isArray(premiumData) && premiumData.includes(senderNum)) {
      isPremium = true;
    }
  } catch (e) {}

  const platform = isOwner
    ? "Host of the bot"
    : isGroup
      ? "Group Member"
      : "Private Chat";
  const country = settings.ownerNumber.startsWith("254") ? "Kenya" : "Unknown";

  // Read the current prefix from settings.js at runtime
  const p = getPrimaryPrefix();

  const infoBoxes = `╭─❒ BOT INFO
│ 🤖 Name      : ${settings.botName || "Gabriel MD Bot"}
│ ⚡ Version   : v${settings.version || "1.0.0"}
│ 📦 Mode      : ${mode}
│ 👑 Owner     : ${settings.botOwner || "Lil Gabriel"}
│ 📈 Uptime    : ${uptime}
│ 🔑 Prefix    : ${p}
╰──────────────

╭─❒ USER INFO
│ ⭐ Premium   : ${isPremium ? "Yes" : "No"}
│ 📍 Country   : ${country}
│ 📱 Platform  : ${platform}
╰──────────────`;

  const helpMessage = `╭───────────────
   Developer: *Lil Gabriel*
   YT : ${global.ytch}
╰──────────────

*Available Commands:*

╭─❒ 🌐 *General*:
│ ➤ ${p} menu
│ ➤ ${p} ping
│ ➤ ${p} alive
│ ➤ ${p} tts <text>
│ ➤ ${p} owner
│ ➤ ${p} joke
│ ➤ ${p} quote
│ ➤ ${p} fact
│ ➤ ${p} weather
│ ➤ ${p} news
│ ➤ ${p} attp
│ ➤ ${p} lyrics
│ ➤ ${p} 8ball
│ ➤ ${p} staff or ${p}admins
│ ➤ ${p} vv
│ ➤ ${p} trt
│ ➤ ${p} ss
│ ➤ ${p} jid
│ ➤ ${p} url
│ ➤ ${p} topmembers 
│ ➤ ${p} members
│ ➤ ${p} analytics
│ ➤ ${p} topusers
│ ➤ ${p} peakhours
│ ➤ ${p} vcfgen
│ ➤ ${p} vcfgroup
│ ➤ ${p} vcfnumber <phone>
│ ➤ ${p} vcfread
╰──────────────

╭─❒ 👮‍♂️ *Admin*:
│ ➤ ${p} ban
│ ➤ ${p} unban
│ ➤ ${p} promote
│ ➤ ${p} demote
│ ➤ ${p} mute
│ ➤ ${p} unmute
│ ➤ ${p} delete or ${p}del
│ ➤ ${p} kick
│ ➤ ${p} warnings
│ ➤ ${p} warn
│ ➤ ${p} antilink
│ ➤ ${p} antiscam
│ ➤ ${p} antibadword
│ ➤ ${p} clear
│ ➤ ${p} tag
│ ➤ ${p} tagall
│ ➤ ${p} tagnotadmin
│ ➤ ${p} hidetag
│ ➤ ${p} chatbot
│ ➤ ${p} resetlink
│ ➤ ${p} antitag
│ ➤ ${p} antistatusmention
│ ➤ ${p} welcome
│ ➤ ${p} goodbye
│ ➤ ${p} setgdesc
│ ➤ ${p} setgname
│ ➤ ${p} setgpp
╰──────────────

╭─❒ 🔒 *Owner*:
│ ➤ ${p} mode
│ ➤ ${p} clearsession
│ ➤ ${p} antidelete
│ ➤ ${p} cleartmp
│ ➤ ${p} update
│ ➤ ${p} settings
│ ➤ ${p} setpp
│ ➤ ${p} areact
│ ➤ ${p} autostatus
│ ➤ ${p} autostatus react
│ ➤ ${p} autotyping
│ ➤ ${p} autoread
│ ➤ ${p} anticall
│ ➤ ${p} pmblocker
│ ➤ ${p} pmblocker setmsg
│ ➤ ${p} alwaysonline
│ ➤ ${p} setmention
│ ➤ ${p} mention
│ ➤ ${p} sudo
│ ➤ ${p} antiban
│ ➤ ${p} antivv
│ ➤ ${p} setprefix
│ ➤ ${p} globalantistatusmention
│ ➤ ${p} block @user | .blocknum <number>
│ ➤ ${p} unblock @user | .unblocknum <number>
╰──────────────

╭─❒ 🎨 *Image/Sticker*:
│ ➤ ${p} blur
│ ➤ ${p} simage
│ ➤ ${p} sticker
│ ➤ ${p} removebg
│ ➤ ${p} remini
│ ➤ ${p} crop
│ ➤ ${p} tgsticker
│ ➤ ${p} meme
│ ➤ ${p} take
│ ➤ ${p} emojimix
│ ➤ ${p} igs
│ ➤ ${p} igsc
╰────────────── 

╭─❒ 🖼️ *Pies*:
│ ➤ ${p} pies
│ ➤ ${p} china 
│ ➤ ${p} indonesia 
│ ➤ ${p} japan 
│ ➤ ${p} korea 
│ ➤ ${p} india
│ ➤ ${p} malaysia
│ ➤ ${p} thailand
╰──────────────

╭─❒ 🎮 *Game*:
│ ➤ ${p} tictactoe
│ ➤ ${p} hangman
│ ➤ ${p} guess
│ ➤ ${p} trivia
│ ➤ ${p} answer
│ ➤ ${p} truth
│ ➤ ${p} dare
│ ➤ ${p} surrender
╰──────────────

╭─❒ 🤖 *AI*:
│ ➤ ${p} gpt
│ ➤ ${p} gemini
│ ➤ ${p} imagine
│ ➤ ${p} flux
│ ➤ ${p} sora
╰──────────────

╭─❒ 🎯 *Fun*:
│ ➤ ${p} compliment
│ ➤ ${p} insult
│ ➤ ${p} flirt 
│ ➤ ${p} shayari
│ ➤ ${p} goodnight
│ ➤ ${p} roseday
│ ➤ ${p} character
│ ➤ ${p} wasted
│ ➤ ${p} ship
│ ➤ ${p} simp
│ ➤ ${p} stupid
╰──────────────

╭─❒ 🔤 *Textmaker*:
│ ➤ ${p} metallic
│ ➤ ${p} ice
│ ➤ ${p} snow
│ ➤ ${p} impressive
│ ➤ ${p} matrix
│ ➤ ${p} light
│ ➤ ${p} neon
│ ➤ ${p} devil
│ ➤ ${p} purple
│ ➤ ${p} thunder
│ ➤ ${p} leaves
│ ➤ ${p} 1917
│ ➤ ${p} arena
│ ➤ ${p} hacker
│ ➤ ${p} sand
│ ➤ ${p} blackpink
│ ➤ ${p} glitch
│ ➤ ${p} fire
╰──────────────

╭─❒ 📥 *Downloader*:
│ ➤ ${p} play
│ ➤ ${p} song
│ ➤ ${p} spotify
│ ➤ ${p} instagram
│ ➤ ${p} facebook
│ ➤ ${p} tiktok
│ ➤ ${p} video
│ ➤ ${p} ytmp4
│ ➤ ${p} music
╰──────────────

╭─❒ 🧩 *MISC*:
│ ➤ ${p} heart
│ ➤ ${p} horny
│ ➤ ${p} circle
│ ➤ ${p} lgbt
│ ➤ ${p} lolice
│ ➤ ${p} its-so-stupid
│ ➤ ${p} namecard u|b|d
│ ➤ ${p} tweet dn|un|c|t
│ ➤ ${p} ytcomment un|c
│ ➤ ${p} comrade 
│ ➤ ${p} gay 
│ ➤ ${p} glass 
│ ➤ ${p} jail 
│ ➤ ${p} passed 
│ ➤ ${p} triggered
│ ➤ ${p} lied
│ ➤ ${p} simpcard
│ ➤ ${p} tonikawa
│ ➤ ${p} oogway
│ ➤ ${p} oogway2
╰──────────────

╭─❒ 🖼️ *ANIME*:
│ ➤ ${p} nom 
│ ➤ ${p} poke 
│ ➤ ${p} cry 
│ ➤ ${p} kiss 
│ ➤ ${p} pat 
│ ➤ ${p} hug 
│ ➤ ${p} wink 
│ ➤ ${p} facepalm 
│ ➤ ${p} quote
│ ➤ ${p} animu
╰──────────────

╭─❒ 💻 *Github:*
│ ➤ ${p} git
│ ➤ ${p} github
│ ➤ ${p} sc
│ ➤ ${p} script
│ ➤ ${p} repo
╰──────────────

`;

  try {
    // Combine info boxes and help message into one
    const combinedMessage = `${infoBoxes}\n\n${helpMessage}`;

    // Send the full help menu with image
    const imagePath = path.join(__dirname, "../assets/bot_image.jpg");

    if (fs.existsSync(imagePath)) {
      const imageBuffer = fs.readFileSync(imagePath);

      await sock.sendMessage(
        chatId,
        {
          image: imageBuffer,
          caption: combinedMessage,
          contextInfo: {
            forwardingScore: 1,
            isForwarded: true,
          },
        },
        { quoted: message },
      );
    } else {
      console.error("Bot image not found at:", imagePath);
      await sock.sendMessage(chatId, {
        text: combinedMessage,
        contextInfo: {
          forwardingScore: 1,
          isForwarded: true,
        },
      }, { quoted: message });
    }
  } catch (error) {
    console.error("Error in help command:", error);
    const fallbackMessage = `${infoBoxes}\n\n${helpMessage}`;
    await sock.sendMessage(chatId, { text: fallbackMessage }, { quoted: message });
  }
}

module.exports = helpCommand;
