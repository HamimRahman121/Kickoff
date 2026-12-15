export const sessionCookie =
  process.env.NODE_ENV === "production" ? "__Host-kickoff" : "kickoff";
