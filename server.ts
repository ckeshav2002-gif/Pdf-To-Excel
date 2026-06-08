import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();

  // Configure JSON and URL-encoded body parsers with higher limits for PDFs
  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ limit: "25mb", extended: true }));

  // Initialize Gemini API client securely
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // API endpoint for table extraction
  app.post("/api/extract", async (req, res) => {
    try {
      const { pdfBase64, fileName } = req.body;

      if (!pdfBase64) {
        return res.status(400).json({ error: "Missing PDF data in request payload." });
      }

      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY environment variable is not configured. Please add your key in Settings > Secrets.",
        });
      }

      console.log(`Processing extraction for: ${fileName || "unnamed PDF"}`);

      // Query Gemini model
      const systemInstruction = `You are an expert document parsing AI specializing in table extraction.
Your task is to identify and extract ALL structured table data from the uploaded PDF document.

Follow these strict extraction guidelines:
1. Ignore all unstructured body text, headers, footers, narrative paragraphs, or surrounding descriptions. Only extract table data.
2. If a single cohesive table spans across multiple pages of the PDF, AUTOMATICALLY MERGE it into a single clean table instead of outputting separate tables.
3. Detect separate, unrelated tables and output them as distinct tables with a descriptive, logical 'tableName' based on the column headers or surrounding cues (e.g., "Financial Statement Q1", "Employee Records", "Material Registry").
4. Maintain the exact vertical and horizontal layout. Every row in a table must have the same layout structure. Ensure columns are aligned properly.
5. Capture headers as the first element of 'rows' or as a distinct headers array.
6. If a cell is empty or contains no value, output an empty string "".
7. Do not hallucinate or omit any rows or columns. Make sure values matches the original text.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: pdfBase64,
            },
          },
          {
            text: "Extract all tables from this PDF doc. Merge continuous tables spanning multiple pages, and keep separate tables separate. Rely strictly on the PDF structure.",
          },
        ],
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tables: {
                type: Type.ARRAY,
                description: "Array of extracted tables",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    tableName: {
                      type: Type.STRING,
                      description: "Descriptive name, title, or index for the table.",
                    },
                    rows: {
                      type: Type.ARRAY,
                      description: "Grid representation of the table. A list of rows, where each row is an array of cell strings matching the columns.",
                      items: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.STRING,
                        },
                      },
                    },
                  },
                  required: ["tableName", "rows"],
                },
              },
            },
            required: ["tables"],
          },
        },
      });

      const text = response.text;
      if (!text) {
        return res.status(500).json({ error: "No response text received from Gemini models." });
      }

      // Parse JSON from Gemini
      let parsedData;
      try {
        parsedData = JSON.parse(text.trim());
      } catch (e: any) {
        console.error("JSON Parsing Error on Gemini Output. Raw Text:", text);
        return res.status(500).json({
          error: "Failed to parse the structured response. Gemini output was not in correct JSON format.",
          rawOutput: text,
        });
      }

      return res.json(parsedData);
    } catch (error: any) {
      console.error("Extraction error:", error);
      return res.status(500).json({
        error: error.message || "An unexpected error occurred during table extraction.",
      });
    }
  });

  // Setup Vite Dev server middleware or production static assets server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
