"use strict";

/**
 * Resolves a JID, mention, or raw phone number into a standard WhatsApp JID.
 * Handles formats like:
 *   - 254712345678@s.whatsapp.net  (already full JID)
 *   - 254712345678:12@s.whatsapp.net (server-tagged JID)
 *   - 254712345678@lid              (LID JID — returns null, not resolvable here)
 *   - @254712345678                 (mention-style)
 *   - 254712345678                  (raw digits)
 *   - +254712345678                 (with plus)
 *
 * @param {string} input - The identifier to resolve.
 * @returns {string|null} A valid JID like "254712345678@s.whatsapp.net", or null if unresolvable.
 */
function resolvePhoneJid(input) {
  if (!input || typeof input !== "string") return null;

  let raw = input.trim();

  // Strip leading @ (mention format)
  if (raw.startsWith("@")) raw = raw.slice(1);

  // Remove phone-server tag (e.g. "254712345678:12@s.whatsapp.net" → "254712345678@s.whatsapp.net")
  if (raw.includes(":")) {
    raw = raw.split(":")[0] + "@" + raw.split("@")[1];
  }

  // If already a valid @s.whatsapp.net JID
  if (raw.endsWith("@s.whatsapp.net")) {
    const digits = raw.split("@")[0].replace(/\D/g, "");
    if (digits.length >= 7) return `${digits}@s.whatsapp.net`;
    return null;
  }

  // LID JIDs are not resolvable to phone numbers
  if (raw.endsWith("@lid")) return null;

  // Raw phone number (with or without +)
  const digits = raw.replace(/[\s\-()+]/g, "");
  if (/^\d{7,15}$/.test(digits)) {
    return `${digits}@s.whatsapp.net`;
  }

  return null;
}

module.exports = { resolvePhoneJid };
