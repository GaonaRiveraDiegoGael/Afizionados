import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma";
import { body } from "express-validator";
import { loginValidationRules, signupValidationRules, validate } from "../middlewares/validation";
import type { AuthedRequest } from "../middlewares/auth";

export const authRouter = Router();

// Función auxiliar para generar JWT y establecer cookie
function generateTokenAndSetCookie(userId: string, role: string, res: Response) {
  const token = jwt.sign({ sub: userId, role: role }, process.env.JWT_SECRET!, { expiresIn: "7d" });
  res.cookie(process.env.COOKIE_NAME || "afz_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production", // Usar secure en producción
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 días
    path: "/",
    sameSite: "lax", // 'strict' o 'lax' son más seguros que 'none'
  });
  return token;
}

// Ruta de Registro de Cliente
authRouter.post("/signup", signupValidationRules, validate, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Verificar si el usuario ya existe
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ message: "El correo electrónico ya está registrado" });
    }

    // Hashear la contraseña
    const hashedPassword = await bcrypt.hash(password, 10); // 10 es el costo del salt

    // Crear el usuario con rol CLIENT
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "CLIENT", // Por defecto, es un cliente
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      }
    });

    // Generar token y cookie para autologin
    const token = generateTokenAndSetCookie(newUser.id, newUser.role, res);

    res.status(201).json({
      message: "Registro exitoso",
      user: newUser,
      token,
    });
  } catch (error) {
    next(error);
  }
});

// Ruta de Inicio de Sesión
authRouter.post("/login", loginValidationRules, validate, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario por email
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: "Credenciales inválidas" });
    }

    // Comparar contraseñas
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Credenciales inválidas" });
    }

    // Generar token y cookie
    const token = generateTokenAndSetCookie(user.id, user.role, res);

    res.status(200).json({
      message: "Inicio de sesión exitoso",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
});

// Ruta de Cierre de Sesión
authRouter.post("/logout", (req, res) => {
  res.clearCookie(process.env.COOKIE_NAME || "afz_session", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
  });
  res.json({ message: "Sesión cerrada exitosamente" });
});

// Ruta para obtener el usuario autenticado
authRouter.get("/me", async (req: AuthedRequest, res, next) => {
  try {
    if (!req.auth?.userId) {
      return res.status(401).json({ message: "No autenticado" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.auth.userId },
      select: {
        id: true,
        name: true,
        lastNamePaterno: true,
        lastNameMaterno: true,
        email: true,
        role: true,
        phone: true,
        birthDate: true,
        gender: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});
