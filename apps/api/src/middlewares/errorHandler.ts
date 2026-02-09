import { Request, Response, NextFunction } from 'express';

// Middleware de manejo de errores
export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  // En desarrollo, imprime el stack trace
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Prepara un mensaje de error genérico
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  const message = statusCode === 500 ? 'Error interno del servidor' : err.message;

  res.status(statusCode).json({
    message,
    // Solo muestra el stack en desarrollo
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};

// Middleware para rutas no encontradas
export const notFound = (req: Request, res: Response, next: NextFunction) => {
  const error = new Error(`Ruta no encontrada - ${req.originalUrl}`);
  res.status(404);
  next(error);
};
