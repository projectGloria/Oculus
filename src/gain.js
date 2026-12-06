export const MAX_SYSTEM_DB = 6;
// Many headsets deliver speech far below full scale with no boost of their own in Windows.
// Keep in step with MAX_MIC_GAIN in settings.rs.
export const MAX_MIC_DB = 30;
export const gainToDb = (gain) => gain > 0 ? Math.max(-59.5, Math.min(MAX_MIC_DB, 20 * Math.log10(gain))) : -60;
export const dbToGain = (db) => db <= -60 ? 0 : 10 ** (db / 20);
export const formatGain = (gain) => gain > 0 ? `${gain > 1 ? "+" : ""}${(20 * Math.log10(gain)).toFixed(1)} dB` : "−∞ dB";
