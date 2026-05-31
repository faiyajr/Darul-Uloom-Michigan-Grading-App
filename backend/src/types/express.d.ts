import { JwtPayload } from './index';

// Augment Express's Request so `req.user` is known to the type system
// after our auth middleware sets it.
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export {};
