import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { verifyToken } from '../tokens.js';
import { isValidId } from './validateId.js';

// One generic answer for every authentication failure: a missing header, a malformed,
// tampered or expired token, or a token whose user was deleted. The client learns nothing
// about which one it was. WWW-Authenticate tells the client which scheme to use.
function unauthorized(res) {
  return res
    .status(401)
    .set('WWW-Authenticate', 'Bearer')
    .json({ error: 'Authentication required' });
}

// Authentication: who is calling? Reads "Authorization: Bearer <token>", verifies it,
// loads the user and puts it on req.user. Everything that is the client's fault is a 401;
// anything else (for example the database being down) goes to the error middleware as 500.
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization;
    const match = typeof header === 'string' ? /^Bearer +(\S+)$/i.exec(header) : null;
    if (!match) return unauthorized(res);

    let payload;
    try {
      payload = verifyToken(match[1]);
    } catch (err) {
      // JsonWebTokenError (bad or tampered), TokenExpiredError and NotBeforeError all
      // extend JsonWebTokenError. Any other error is not the client's fault.
      if (err instanceof jwt.JsonWebTokenError) return unauthorized(res);
      throw err;
    }

    if (typeof payload.sub !== 'string' || !isValidId(payload.sub)) return unauthorized(res);

    // The role is read from the database, not from the token, so a demoted or deleted
    // user loses access immediately instead of when the token expires.
    const user = await User.findById(payload.sub);
    if (!user) return unauthorized(res);

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Authorization: may this user do this? Returns a middleware that answers 403 unless
// req.user has one of the given roles. It must be registered after requireAuth.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new Error('requireRole must run after requireAuth'));
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to do this' });
    }
    next();
  };
}
