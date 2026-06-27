import axios from "axios";
import { quoteRepository } from "../repositories/quoteRepository";
import { logger } from "../utils/logger";

const FASTAPI_URL = process.env.FASTAPI_URL || "http://localhost:8000";

// Mock FastAPI response if service unavailable
const mockAnalysis = (quote_id: string) => ({
  risk: "Medium",
  missing_items: ["Structural drawings", "Load requirements"],
  confidence: 91,
});

export const quoteService = {
  getAllQuotes: (page: number, limit: number, search: string) => {
    return quoteRepository.findAll(page, limit, search);
  },

  getQuoteById: (id: string) => {
    const quote = quoteRepository.findById(id);
    if (!quote) return null;
    const analysis = quoteRepository.findAnalysis(id);
    return { ...quote, analysis: analysis || null };
  },

  createQuote: (data: {
    customer: string;
    project: string;
    estimated_value: number;
    status?: string;
  }) => {
    // Business logic: default status is New
    return quoteRepository.create({
      customer: data.customer,
      project: data.project,
      estimated_value: data.estimated_value,
      status: "New",
    });
  },

  analyzeQuote: async (id: string) => {
    const quote = quoteRepository.findById(id);
    if (!quote) return null;

    let analysisData;
    try {
      // Call FastAPI with timeout — don't make client wait forever
      const response = await axios.post(
        `${FASTAPI_URL}/analyze`,
        { quote_id: id },
        { timeout: 5000 }
      );
      analysisData = response.data;
    } catch (err: any) {
      logger.error("FastAPI unavailable, using mock", { error: err.message });
      // Fallback to mock if FastAPI is down
      analysisData = mockAnalysis(id);
    }

    // Validate FastAPI response shape
    if (
      typeof analysisData.risk !== "string" ||
      typeof analysisData.confidence !== "number" ||
      !Array.isArray(analysisData.missing_items)
    ) {
      throw new Error("FastAPI returned invalid response format");
    }

    // Store only latest analysis (INSERT OR REPLACE)
    quoteRepository.saveAnalysis({
      quote_id: id,
      risk: analysisData.risk,
      confidence: analysisData.confidence,
      missing_items: JSON.stringify(analysisData.missing_items),
    });

    return {
      quote,
      analysis: {
        risk: analysisData.risk,
        confidence: analysisData.confidence,
        missing_items: analysisData.missing_items,
      },
    };
  },

  updateStatus: (id: string, status: string) => {
    if (!quoteRepository.findById(id)) return { error: "not_found" };
    if (!quoteRepository.isValidStatus(status)) return { error: "invalid_status" };
    return { data: quoteRepository.updateStatus(id, status) };
  },
};
