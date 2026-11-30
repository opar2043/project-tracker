// Login is off unless NEXT_PUBLIC_LOGIN_ENABLED=true (read at build time).
// While off, everyone who can open the app acts as one built-in superadmin.
export const LOGIN_ENABLED = process.env.NEXT_PUBLIC_LOGIN_ENABLED === "true";
