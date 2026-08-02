"use strict";

/**
 * Formats a message with the Gabriel MD bot theme header/footer.
 * @param {string} msg - The message body to display.
 * @returns {string} Formatted message string.
 */
function fmt(msg) {
  return `╭━━━ᕙ    Gabriel MD    ᕗ━━━\n├ \n├ ${msg}\n╰━━━━━━━━━━━━━━━━ᕗ\n> Powered by Gabriel`;
}

module.exports = { fmt };
