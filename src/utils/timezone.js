import { DateTime } from 'luxon';

/**
 * Converts a local timezone date string to a UTC JavaScript Date object.
 * Supports ISO-8601 strings and custom formats like "yyyy-MM-dd HH:mm".
 * @param {string} localStr - e.g., "2026-06-06 18:00" or ISO string
 * @param {string} timezone - e.g., "Asia/Kolkata"
 * @returns {Date}
 */
export const convertToUTC = (localStr, timezone) => {
  let dt = DateTime.fromISO(localStr, { zone: timezone });
  
  if (!dt.isValid) {
    dt = DateTime.fromFormat(localStr, "yyyy-MM-dd HH:mm", { zone: timezone });
  }
  
  if (!dt.isValid) {
    dt = DateTime.fromFormat(localStr, "yyyy-MM-dd HH:mm:ss", { zone: timezone });
  }
  
  if (!dt.isValid) {
    throw new Error(`Invalid date format or timezone: "${localStr}" for zone "${timezone}"`);
  }
  
  return dt.toUTC().toJSDate();
};

/**
 * Converts a UTC Date object to a formatted local timezone string.
 * @param {Date|string} utcDate 
 * @param {string} timezone 
 * @returns {string}
 */
export const convertFromUTC = (utcDate, timezone) => {
  const dateObj = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
  return DateTime.fromJSDate(dateObj).setZone(timezone).toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
};
