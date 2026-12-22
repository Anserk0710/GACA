import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { UserRole } from "@/generated/prisma/client";

import { db } from "./lib/prisma/db";
import { verifyPassword } from "./lib/security/password";
import { allowLoginAccount, allowLoginSource } from "./lib/security/login-limit";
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

      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success || !(await allowLoginSource(request.headers))) {
          return null;
        }

        const { email, password } = parsed.data;

        const user = await db.user.findUnique({
          where: { email },
        });

        // Error login dibuat generic supaya tidak membocorkan apakah email terdaftar.
        if (!user || user.status !== "ACTIVE" || !(await allowLoginAccount(user.id))) {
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
      const id = user?.id ?? token.id;
      if (typeof id !== "string" || !id.trim()) return null;

      const account = await db.user.findUnique({
        where: { id },
        select: { status: true, role: true },
      });
      if (account?.status !== "ACTIVE") return null;

      token.id = id;
      token.role = account.role;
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
