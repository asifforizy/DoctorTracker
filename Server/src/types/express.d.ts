import type { AuthUser } from "../module/auth/auth.interface.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
