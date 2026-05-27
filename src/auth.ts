import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { UserRole } from "@/generated/prisma/client";

import { db } from "./lib/prisma/db";
import { verifyPassword } from "./lib/security/password";
import { loginSchema } from "./features/auth/schemas";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,

  pages: {
    signIn: "/login",
  },

  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 jam
  },

  providers: [
    Credentials({
      name: "Credentials",

      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        const user = await db.user.findUnique({
          where: { email },
        });

        // Error login dibuat generic supaya tidak membocorkan apakah email terdaftar.
        if (!user || user.status !== "ACTIVE") {
          return null;
        }

        const isPasswordValid = await verifyPassword(
          password,
          user.passwordHash,
        );

        if (!isPasswordValid) {
          return null;
        }

        await db.auditLog.create({
          data: {
            userId: user.id,
            action: "LOGIN",
            tableName: "User",
            recordId: user.id,
            newValue: {
              email: user.email,
              role: user.role,
            },
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
      }

      return session;
    },
  },
});
