import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutos
	max: 100, // Limita cada IP a 100 solicitudes por `window` (aquí, por 15 minutos)
	standardHeaders: true, // Devuelve la información del límite de velocidad en las cabeceras `RateLimit-*`
	legacyHeaders: false, // Deshabilita las cabeceras `X-RateLimit-*`
    message: { message: "Demasiadas solicitudes desde esta IP, por favor intente de nuevo después de 15 minutos" },
});
