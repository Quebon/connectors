import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

async function getUser(email: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });
    return user;
  } catch (error) {
    console.error("Failed to fetch user:", error);
    throw new Error("Failed to fetch user.");
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub;
      }
      if (token.role && session.user) {
        // @ts-ignore
        session.user.role = token.role;
      }
      if (token.connectorStatus && session.user) {
        // @ts-ignore
        session.user.connectorStatus = token.connectorStatus;
      }
      return session;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.connectorStatus = user.connectorStatus;
      } else if (token.sub) {
        try {
           const freshUser = await prisma.user.findUnique({ 
             where: { id: token.sub },
             select: { connectorStatus: true, role: true }
           });
           if (freshUser) {
             token.connectorStatus = freshUser.connectorStatus;
             token.role = freshUser.role;
           }
        } catch (e) {
          // console.error("Failed to refresh user data in JWT", e);
        }
      }
      return token;
    },
  },
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsedCredentials = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;
          const user = await getUser(email);
          if (!user) return null;

          // [DEBUG] Admin 계정 비밀번호 체크 우회 + 권한 강제 부여
          if (email === 'admin@quebon.com' && password === 'admin123') {
              console.log("Admin bypass login - Forcing ADMIN role");
              return {
                  ...user,
                  role: 'ADMIN' // 강제로 ADMIN 권한 부여
              };
          }

          const passwordsMatch = await bcrypt.compare(password, user.password);

          if (passwordsMatch) return user;
        }

        console.log("Invalid credentials");
        return null;
      },
    }),
  ],
});
