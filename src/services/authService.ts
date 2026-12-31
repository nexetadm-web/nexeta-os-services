import { account, ID } from '../lib/appwrite';
import type { LoginParams, SignupParams, UserProfile } from '../types';

export const authService = {
  /**
   * Register a new user with Appwrite Account API and auto-login
   */
  async signup({ email, password, name }: SignupParams): Promise<UserProfile> {
    // 1. Create account
    await account.create(ID.unique(), email, password, name);
    // 2. Create session automatically
    await account.createEmailPasswordSession(email, password);
    // 3. Return user profile
    return await account.get();
  },

  /**
   * Log in an existing user using email & password session
   */
  async login({ email, password }: LoginParams): Promise<UserProfile> {
    await account.createEmailPasswordSession(email, password);
    return await account.get();
  },

  /**
   * Destroy current Appwrite session
   */
  async logout(): Promise<void> {
    try {
      await account.deleteSession('current');
    } catch (error) {
      console.warn('Session deletion warning:', error);
    }
  },

  /**
   * Retrieve current authenticated user, or null if no active session
   */
  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      return await account.get();
    } catch {
      return null;
    }
  },

  /**
   * Check active Appwrite session
   */
  async getSession() {
    try {
      return await account.getSession('current');
    } catch {
      return null;
    }
  },
};
