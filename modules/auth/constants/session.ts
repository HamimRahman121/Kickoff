const prefix = process.env.NODE_ENV === "production" ? "__Host-" : "";
export const sessionCookie = prefix + "kickoff";
export const adminCookie = prefix + "kickoff-admin";
