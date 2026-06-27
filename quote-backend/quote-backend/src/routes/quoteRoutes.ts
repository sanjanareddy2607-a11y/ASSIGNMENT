import { Router } from "express";
import { quoteController } from "../controllers/quoteController";

const router = Router();

router.get("/quotes", quoteController.getAll);
router.get("/quotes/:id", quoteController.getById);
router.post("/quotes", quoteController.create);
router.post("/quotes/:id/analyze", quoteController.analyze);
router.patch("/quotes/:id/status", quoteController.updateStatus);

export default router;
