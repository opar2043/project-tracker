import { dayKey, TIME_ZONE } from "@/lib/domain";

// Fixed names: locales disagree ("Sept" in en-GB).
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Plain calendar day -> "01 Dec 2026".
export function formatDate(value) {
    if (!value) return "";
    const [year, month, day] = value.split("-");
    return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

const parts = (value, options) => Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, ...options }).formatToParts(new Date(value)).map((p) => [p.type, p.value]));

// Instant -> "03:05 PM" in the business time zone.
export function formatTime(value) {
    const t = parts(value, { hour: "2-digit", minute: "2-digit", hour12: true });
    return `${t.hour}:${t.minute} ${t.dayPeriod.toUpperCase()}`;
}

// Instant -> "01 Dec 2026, 03:05 PM" in the business time zone.
export function formatDateTime(value) {
    return value ? `${formatDate(dayKey(new Date(value)))}, ${formatTime(value)}` : "";
}

// Hours -> "5 h" or "3.2 d".
export function formatDuration(hours) {
    if (hours === null || hours === undefined) return "—";
    return hours < 48 ? `${hours} h` : `${(hours / 24).toFixed(1)} d`;
}

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
    return error?.response?.data?.message || fallback;
}
