// apps/api/src/middlewares/validation.ts
import { validationResult, body } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

export const validate = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  const extractedErrors: Record<string, any>[] = [];
  errors.array().map(err => extractedErrors.push({ [err.param]: err.msg }));

  return res.status(422).json({
    errors: extractedErrors,
  });
};

// Reglas de validación para la creación de un producto
export const createProductValidationRules = [
  body('title')
    .notEmpty().withMessage('El título es requerido')
    .isString().withMessage('El título debe ser una cadena de texto'),
  body('priceCents')
    .notEmpty().withMessage('El precio es requerido')
    .isInt({ gt: 0 }).withMessage('El precio debe ser un número entero positivo'),
  body('currency')
    .optional()
    .isString().withMessage('La moneda debe ser una cadena de texto')
    .isIn(['MXN', 'USD', 'EUR']).withMessage('La moneda no es válida'),
  body('description')
    .optional()
    .isString().withMessage('La descripción debe ser una cadena de texto'),
  body('categoryId')
    .optional()
    .isString().withMessage('El ID de categoría debe ser una cadena de texto'),
];

// Reglas de validación para la actualización de un producto
export const updateProductValidationRules = [
  body('title')
    .optional()
    .isString().withMessage('El título debe ser una cadena de texto'),
  body('priceCents')
    .optional()
    .isInt({ gt: 0 }).withMessage('El precio debe ser un número entero positivo'),
  body('currency')
    .optional()
    .isString().withMessage('La moneda debe ser una cadena de texto')
    .isIn(['MXN', 'USD', 'EUR']).withMessage('La moneda no es válida'),
  body('description')
    .optional()
    .isString().withMessage('La descripción debe ser una cadena de texto'),
  body('categoryId')
    .optional()
    .isString().withMessage('El ID de categoría debe ser una cadena de texto'),
];

// Nuevas reglas de validación para autenticación
export const signupValidationRules = [
  body('email')
    .isEmail().withMessage('El correo electrónico no es válido'),
  body('password')
    .isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('name')
    .notEmpty().withMessage('El nombre es requerido')
    .isString().withMessage('El nombre debe ser una cadena de texto'),
];

export const loginValidationRules = [
  body('email')
    .isEmail().withMessage('El correo electrónico no es válido'),
  body('password')
    .notEmpty().withMessage('La contraseña es requerida'),
];
