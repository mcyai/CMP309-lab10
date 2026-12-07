import jwt from 'jsonwebtoken';
import { JWT_SECRET, JWT_EXPIRES_IN } from './config.js';

const ALGORITHM = 'HS256';

// The token carries only the user's id (sub) and role, plus the standard iat and exp.
// No e-mail and no hash: the payload is signed, not encrypted, so anyone can read it.
export function signToken(user) {
  return jwt.sign({ role: user.role }, JWT_SECRET, {
    algorithm: ALGORITHM,
    subject: String(user.id ?? user._id),
    expiresIn: JWT_EXPIRES_IN,
  });
}

// Checks the signature and the expiry. The algorithm is pinned, so a token that claims
// "alg: none" or any other algorithm is rejected. Throws JsonWebTokenError or
// TokenExpiredError; never use jwt.decode for decisions, it verifies nothing.
export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, { algorithms: [ALGORITHM] });
}
