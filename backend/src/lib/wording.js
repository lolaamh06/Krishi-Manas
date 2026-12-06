/**
 * External-facing text (farmer notifications, SMS, broadcasts, farmer-visible messages) must never mention
 * wellbeing or safety. This guard is applied wherever such text is produced.
 */
const BANNED =
  /well-?being|safety|suicid|self[- ]?harm|depress|hopeless|mental|ending (my|his|her|their) life/i;

export function isExternalSafe(text) {
  return !BANNED.test(text);
}

export function assertExternalSafe(text) {
  if (!isExternalSafe(text)) throw new Error('External text must not mention wellbeing or safety');
  return text;
}
