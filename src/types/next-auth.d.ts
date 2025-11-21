import { Role, ConnectorStatus } from "@prisma/client";
import NextAuth, { DefaultSession } from "next-auth";
import { JWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      role: Role;
      connectorStatus: ConnectorStatus;
      id: string;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    connectorStatus: ConnectorStatus;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: Role;
    connectorStatus: ConnectorStatus;
  }
}
