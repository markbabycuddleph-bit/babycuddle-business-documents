
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";
import { sendPasswordResetEmail } from "./email/mailer";

export const auth = betterAuth({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  trustedOrigins: [
    "https://docs.babycuddle.ph",
    "http://localhost:3000",
  ],

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  user: {
    modelName: "User",
  },

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,

    revokeSessionsOnPasswordReset: true,

    resetPasswordTokenExpiresIn: 30 * 60,

    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail({
        recipientEmail: user.email,
        resetUrl: url,
      });
    },
  },

  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-real-ip"],
    },
  },

  logger: {
    level: "warn",
  },
});
