import type { PrismaClient } from "@prisma/client";

/**
 * User repository. Password hashes stay behind this module so route handlers
 * never receive them by accident: only `findUserCredentialsByEmail` selects
 * the hash, and it is used solely for sign-in verification.
 */

export function findUserById(db: PrismaClient, userId: string) {
  return db.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true, email: true, name: true, lastSignedInAt: true, createdAt: true },
  });
}

export function findUserByEmail(db: PrismaClient, email: string) {
  return db.user.findFirst({
    where: { email, deletedAt: null },
    select: { id: true, email: true, name: true, lastSignedInAt: true, createdAt: true },
  });
}

/** Sign-in only: includes the password hash. Never return this object as-is. */
export function findUserCredentialsByEmail(db: PrismaClient, email: string) {
  return db.user.findFirst({
    where: { email, deletedAt: null },
    select: { id: true, email: true, name: true, passwordHash: true },
  });
}

export interface CreateUserInput {
  email: string;
  name?: string | null;
  passwordHash?: string | null;
}

export function createUser(db: PrismaClient, input: CreateUserInput) {
  return db.user.create({
    data: input,
    select: { id: true, email: true, name: true },
  });
}

export function setUserPassword(db: PrismaClient, userId: string, passwordHash: string) {
  return db.user.update({
    where: { id: userId },
    data: { passwordHash },
    select: { id: true, email: true, name: true },
  });
}

export function recordSignIn(db: PrismaClient, userId: string, at: Date) {
  return db.user.update({
    where: { id: userId },
    data: { lastSignedInAt: at },
    select: { id: true, lastSignedInAt: true },
  });
}
