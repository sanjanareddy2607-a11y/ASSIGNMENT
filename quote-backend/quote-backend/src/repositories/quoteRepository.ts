import db from "../utils/database";
import { v4 as uuidv4 } from "uuid";

export interface QuoteRequest {
  id: string;
  customer: string;
  project: string;
  status: string;
  estimated_value: number;
  created_date: string;
}

export interface AnalysisResult {
  quote_id: string;
  risk: string;
  confidence: number;
  missing_items: string;
  analyzed_at: string;
}

const VALID_STATUSES = ["New", "In Review", "Needs Info", "Completed"];

export const quoteRepository = {
  findAll: (page = 1, limit = 10, search = ""): QuoteRequest[] => {
    const offset = (page - 1) * limit;
    if (search) {
      return db
        .prepare(
          `SELECT * FROM QuoteRequest WHERE customer LIKE ? OR project LIKE ? LIMIT ? OFFSET ?`
        )
        .all(`%${search}%`, `%${search}%`, limit, offset) as QuoteRequest[];
    }
    return db
      .prepare(`SELECT * FROM QuoteRequest LIMIT ? OFFSET ?`)
      .all(limit, offset) as QuoteRequest[];
  },

  findById: (id: string): QuoteRequest | undefined => {
    return db
      .prepare(`SELECT * FROM QuoteRequest WHERE id = ?`)
      .get(id) as QuoteRequest | undefined;
  },

  create: (data: Omit<QuoteRequest, "id" | "created_date">): QuoteRequest => {
    const id = `Q${uuidv4().slice(0, 8).toUpperCase()}`;
    db.prepare(
      `INSERT INTO QuoteRequest (id, customer, project, status, estimated_value) VALUES (?, ?, ?, ?, ?)`
    ).run(id, data.customer, data.project, data.status || "New", data.estimated_value);
    return quoteRepository.findById(id)!;
  },

  updateStatus: (id: string, status: string): QuoteRequest | null => {
    if (!VALID_STATUSES.includes(status)) return null;
    db.prepare(`UPDATE QuoteRequest SET status = ? WHERE id = ?`).run(status, id);
    return quoteRepository.findById(id) || null;
  },

  saveAnalysis: (data: Omit<AnalysisResult, "analyzed_at">): void => {
    db.prepare(
      `INSERT OR REPLACE INTO AnalysisResult (quote_id, risk, confidence, missing_items) VALUES (?, ?, ?, ?)`
    ).run(data.quote_id, data.risk, data.confidence, data.missing_items);
  },

  findAnalysis: (quote_id: string): AnalysisResult | undefined => {
    return db
      .prepare(`SELECT * FROM AnalysisResult WHERE quote_id = ?`)
      .get(quote_id) as AnalysisResult | undefined;
  },

  isValidStatus: (status: string) => VALID_STATUSES.includes(status),
};
