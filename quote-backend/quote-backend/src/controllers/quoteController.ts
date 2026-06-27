import { Request, Response } from "express";
import { quoteService } from "../services/quoteService";
import { logger } from "../utils/logger";

export const quoteController = {
  getAll: (req: Request, res: Response) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = (req.query.search as string) || "";
      const quotes = quoteService.getAllQuotes(page, limit, search);
      res.json({ success: true, page, limit, data: quotes });
    } catch (err) {
      logger.error("getAll failed", { err });
      res.status(500).json({ success: false, error: "Database failure" });
    }
  },

  getById: (req: Request, res: Response) => {
    try {
      const result = quoteService.getQuoteById(req.params.id);
      if (!result) return res.status(404).json({ success: false, error: "Quote not found" });
      res.json({ success: true, data: result });
    } catch (err) {
      logger.error("getById failed", { err });
      res.status(500).json({ success: false, error: "Database failure" });
    }
  },

  create: (req: Request, res: Response) => {
    try {
      const { customer, project, estimated_value } = req.body;
      const errors: string[] = [];
      if (!customer || !customer.trim()) errors.push("customer is required");
      if (!project || !project.trim()) errors.push("project is required");
      if (estimated_value === undefined || estimated_value === null)
        errors.push("estimated_value is required");
      if (typeof estimated_value === "number" && estimated_value < 0)
        errors.push("estimated_value cannot be negative");
      if (errors.length > 0)
        return res.status(400).json({ success: false, errors });

      const quote = quoteService.createQuote({ customer, project, estimated_value });
      res.status(201).json({ success: true, data: quote });
    } catch (err) {
      logger.error("create failed", { err });
      res.status(500).json({ success: false, error: "Database failure" });
    }
  },

  analyze: async (req: Request, res: Response) => {
    try {
      const result = await quoteService.analyzeQuote(req.params.id);
      if (!result) return res.status(404).json({ success: false, error: "Quote not found" });
      res.json({ success: true, data: result });
    } catch (err: any) {
      logger.error("analyze failed", { err });
      if (err.message === "FastAPI returned invalid response format") {
        return res.status(502).json({ success: false, error: err.message });
      }
      res.status(500).json({ success: false, error: "Analysis failed" });
    }
  },

  updateStatus: (req: Request, res: Response) => {
    try {
      const { status } = req.body;
      if (!status) return res.status(400).json({ success: false, error: "status is required" });
      const result = quoteService.updateStatus(req.params.id, status);
      if (result.error === "not_found")
        return res.status(404).json({ success: false, error: "Quote not found" });
      if (result.error === "invalid_status")
        return res.status(400).json({
          success: false,
          error: "Invalid status. Allowed: New, In Review, Needs Info, Completed",
        });
      res.json({ success: true, data: result.data });
    } catch (err) {
      logger.error("updateStatus failed", { err });
      res.status(500).json({ success: false, error: "Database failure" });
    }
  },
};
