import { Router } from "express";
import { prisma } from "../prisma";
import { requireAuth, requireAdmin, type AuthedRequest } from "../middlewares/auth";
import { createProductValidationRules, updateProductValidationRules, validate } from "../middlewares/validation";
 
export const adminProductsRouter = Router();
 
adminProductsRouter.use(requireAuth, requireAdmin);
 
// CREATE
adminProductsRouter.post("/", createProductValidationRules, validate, async (req: AuthedRequest, res, next) => {
  try {
    const { title, description, priceCents, currency, categoryId, details, mainImageUrl, gallery } = req.body;
  
    // Validaciones adicionales para URLs de imágenes, si se quieren manejar fuera de express-validator
    // o si express-validator no tiene una opción específica para URL como la que tenía Zod.
    // Aquí asumo que la validación de URL se hará dentro del controlador o se ha simplificado.
    if (mainImageUrl && typeof mainImageUrl !== 'string') {
      return res.status(400).json({ message: "URL de imagen principal inválida" });
    }
    if (gallery && (!Array.isArray(gallery) || gallery.some(url => typeof url !== 'string'))) {
      return res.status(400).json({ message: "URL de imagen de galería inválida" });
    }
  
    const product = await prisma.product.create({
      data: {
        title,
        description,
        priceCents,
        currency,
        categoryId: categoryId || null,
        details: details ? { create: details } : undefined,
        images: {
          create: [
            ...(mainImageUrl ? [{ url: mainImageUrl, type: "MAIN", sortOrder: 0 }] : []),
            ...(gallery?.map((url: string, idx: number) => ({ url, type: "GALLERY" as const, sortOrder: idx + 1 })) || []),
          ],
        },
      },
      include: { category: true, details: true, images: { orderBy: { sortOrder: "asc" } } },
    });
  
    res.status(201).json({ product });
  } catch (error) {
    next(error);
  }
});
 
// LIST (con búsqueda simple)
adminProductsRouter.get("/", async (req, res, next) => {
  try {
    const q = (req.query.q as string | undefined)?.trim();
 
    const products = await prisma.product.findMany({
      where: q
        ? {
            OR: [{ title: { contains: q } }, { description: { contains: q } }],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
      take: 50,
    });
 
    res.json({ products });
  } catch (error) {
    next(error);
  }
});
 
// GET ONE
adminProductsRouter.get("/:id", async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        details: true,
        certificates: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
 
    if (!product) {
      res.status(404); // Establece el status para el errorHandler
      throw new Error("Producto no encontrado");
    }
    res.json({ product });
  } catch (error) {
    next(error);
  }
});
 
// UPDATE
adminProductsRouter.put("/:id", updateProductValidationRules, validate, async (req, res, next) => {
  try {
    const { details, mainImageUrl, gallery, ...rest } = req.body;
 
    // Validaciones adicionales para URLs de imágenes, si se quieren manejar fuera de express-validator
    if (mainImageUrl && typeof mainImageUrl !== 'string') {
      return res.status(400).json({ message: "URL de imagen principal inválida" });
    }
    if (gallery && (!Array.isArray(gallery) || gallery.some(url => typeof url !== 'string'))) {
      return res.status(400).json({ message: "URL de imagen de galería inválida" });
    }
 
    // actualiza base
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        categoryId: rest.categoryId ?? undefined, // Aquí se debe asegurar que categoryId puede ser null
        details: details
          ? {
              upsert: {
                create: details,
                update: details,
              },
            }
          : undefined,
      },
    });
 
    // imágenes (si llegan, reescribimos set completo)
    if (mainImageUrl || gallery) {
      await prisma.productImage.deleteMany({ where: { productId: updated.id } });
 
      await prisma.productImage.createMany({
        data: [
          ...(mainImageUrl ? [{ productId: updated.id, url: mainImageUrl, type: "MAIN", sortOrder: 0 }] : []),
          ...(gallery?.map((url: string, idx: number) => ({
            productId: updated.id,
            url,
            type: "GALLERY",
            sortOrder: idx + 1,
          })) || []),
        ],
      });
    }
 
    const product = await prisma.product.findUnique({
      where: { id: updated.id },
      include: { category: true, details: true, images: { orderBy: { sortOrder: "asc" } } },
    });
 
    res.json({ product });
  } catch (error) {
    next(error);
  }
});
 
// DELETE
adminProductsRouter.delete("/:id", async (req, res, next) => {
  try {
    const id = req.params.id;
 
    // borra dependencias (por si no tienes cascade)
    await prisma.productImage.deleteMany({ where: { productId: id } });
    await prisma.productCertificate.deleteMany({ where: { productId: id } });
    await prisma.productDetail.deleteMany({ where: { productId: id } });
 
    await prisma.product.delete({ where: { id } });
 
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});
 
 
