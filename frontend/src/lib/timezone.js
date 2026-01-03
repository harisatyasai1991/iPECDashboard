/**
 * Timezone utilities for the Project Tracking application
 * Handles timezone detection, conversion, and formatting
 */

// Common timezones for the Middle East and India region
export const COMMON_TIMEZONES = [
  { value: 'Asia/Riyadh', label: 'Saudi Arabia (AST, UTC+3)', offset: '+03:00' },
  { value: 'Asia/Dubai', label: 'UAE (GST, UTC+4)', offset: '+04:00' },
  { value: 'Asia/Qatar', label: 'Qatar (AST, UTC+3)', offset: '+03:00' },
  { value: 'Asia/Kuwait', label: 'Kuwait (AST, UTC+3)', offset: '+03:00' },
  { value: 'Asia/Bahrain', label: 'Bahrain (AST, UTC+3)', offset: '+03:00' },
  { value: 'Asia/Muscat', label: 'Oman (GST, UTC+4)', offset: '+04:00' },
  { value: 'Asia/Kolkata', label: 'India (IST, UTC+5:30)', offset: '+05:30' },
  { value: 'Europe/London', label: 'UK (GMT/BST)', offset: '+00:00' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)', offset: '+00:00' },
];

/**
 * Detect the user's browser timezone
 * @returns {string} IANA timezone identifier (e.g., "Asia/Riyadh")
 */
export function detectBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (e) {
    console.warn('Could not detect browser timezone, defaulting to UTC');
    return 'UTC';
  }
}

/**
 * Get the timezone offset string (e.g., "+03:00")
 * @param {string} timezone - IANA timezone identifier
 * @returns {string} Offset string
 */
export function getTimezoneOffset(timezone) {
  try {
    const date = new Date();
    const options = { timeZone: timezone, timeZoneName: 'shortOffset' };
    const parts = new Intl.DateTimeFormat('en-US', options).formatToParts(date);
    const tzPart = parts.find(p => p.type === 'timeZoneName');
    return tzPart ? tzPart.value : '';
  } catch (e) {
    return '';
  }
}

/**
 * Get a short timezone label (e.g., "GST", "IST")
 * @param {string} timezone - IANA timezone identifier
 * @returns {string} Short timezone abbreviation
 */
export function getTimezoneShortLabel(timezone) {
  try {
    const date = new Date();
    const options = { timeZone: timezone, timeZoneName: 'short' };
    const parts = new Intl.DateTimeFormat('en-US', options).formatToParts(date);
    const tzPart = parts.find(p => p.type === 'timeZoneName');
    return tzPart ? tzPart.value : timezone;
  } catch (e) {
    return timezone;
  }
}

/**
 * Format a UTC ISO string to the user's timezone
 * @param {string} utcDateString - ISO date string in UTC
 * @param {string} timezone - Target IANA timezone
 * @param {object} options - Intl.DateTimeFormat options
 * @returns {string} Formatted date string
 */
export function formatInTimezone(utcDateString, timezone, options = {}) {
  if (!utcDateString) return '-';
  
  try {
    const date = new Date(utcDateString);
    if (isNaN(date.getTime())) return utcDateString;
    
    const defaultOptions = {
      timeZone: timezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      ...options
    };
    
    return new Intl.DateTimeFormat('en-US', defaultOptions).format(date);
  } catch (e) {
    console.warn('Error formatting date:', e);
    return utcDateString;
  }
}

/**
 * Format date only (no time) - timezone-agnostic for calendar dates
 * @param {string} dateString - Date string (YYYY-MM-DD)
 * @param {object} options - Intl.DateTimeFormat options
 * @returns {string} Formatted date string
 */
export function formatDateOnly(dateString, options = {}) {
  if (!dateString) return '-';
  
  try {
    // Parse as local date to avoid timezone shifts for date-only values
    const [year, month, day] = dateString.split('T')[0].split('-');
    const date = new Date(year, month - 1, day);
    
    const defaultOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...options
    };
    
    return new Intl.DateTimeFormat('en-US', defaultOptions).format(date);
  } catch (e) {
    return dateString;
  }
}

/**
 * Format timestamp with full date and time
 * @param {string} utcDateString - ISO date string in UTC
 * @param {string} timezone - Target IANA timezone
 * @returns {string} Formatted datetime string
 */
export function formatDateTime(utcDateString, timezone) {
  return formatInTimezone(utcDateString, timezone, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Format timestamp with time only
 * @param {string} utcDateString - ISO date string in UTC
 * @param {string} timezone - Target IANA timezone
 * @returns {string} Formatted time string
 */
export function formatTimeOnly(utcDateString, timezone) {
  return formatInTimezone(utcDateString, timezone, {
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Get relative time string (e.g., "2 hours ago", "in 3 days")
 * @param {string} utcDateString - ISO date string in UTC
 * @returns {string} Relative time string
 */
export function getRelativeTime(utcDateString) {
  if (!utcDateString) return '-';
  
  try {
    const date = new Date(utcDateString);
    if (isNaN(date.getTime())) return utcDateString;
    
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    
    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
    if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? '' : 's'} ago`;
    if (diffDay < 7) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`;
    
    // For older dates, show the actual date
    return formatDateOnly(utcDateString);
  } catch (e) {
    return utcDateString;
  }
}

/**
 * Get current time in a specific timezone
 * @param {string} timezone - IANA timezone identifier
 * @returns {Date} Date object representing current time
 */
export function getCurrentTimeInTimezone(timezone) {
  const now = new Date();
  return new Date(now.toLocaleString('en-US', { timeZone: timezone }));
}

/**
 * Check if a timezone is valid
 * @param {string} timezone - IANA timezone identifier
 * @returns {boolean} True if valid
 */
export function isValidTimezone(timezone) {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch (e) {
    return false;
  }
}

// Storage key for timezone preference
const TIMEZONE_STORAGE_KEY = 'user_timezone_preference';

/**
 * Get stored timezone preference or detect from browser
 * @returns {string} Timezone identifier
 */
export function getStoredTimezone() {
  const stored = localStorage.getItem(TIMEZONE_STORAGE_KEY);
  if (stored && isValidTimezone(stored)) {
    return stored;
  }
  return detectBrowserTimezone();
}

/**
 * Store timezone preference
 * @param {string} timezone - IANA timezone identifier
 */
export function storeTimezone(timezone) {
  if (isValidTimezone(timezone)) {
    localStorage.setItem(TIMEZONE_STORAGE_KEY, timezone);
  }
}
