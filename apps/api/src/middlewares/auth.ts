import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
 
export type AuthedRequest = Request & {
  auth?: {
    userId: string;
    role: "CLIENT" | "ADMIN";
  };
};
 
function getTokenFromCookie(req: Request) {
  const cookieName = process.env.COOKIE_NAME || "afz_session";
  return req.cookies?.[cookieName];
}
 
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const token = getTokenFromCookie(req);
 
    if (!token) {
      return res.status(401).json({ message: "No autenticado" });
    }
 
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
      sub: string;
      role: "USER" | "ADMIN";
    };
 
    req.auth = {
      userId: payload.sub,
      role: payload.role,
    };
 
    next();
  } catch {
    return res.status(401).json({ message: "Sesión inválida o expirada" });
  }
}
 
export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.auth?.role !== "ADMIN") {
    return res.status(403).json({ message: "No autorizado (solo admin)" });
  }
  next();
}
 
 