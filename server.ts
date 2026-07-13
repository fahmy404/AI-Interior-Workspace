import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API route for room analysis
  app.post("/api/analyze-room", async (req, res) => {
    try {
      const { images } = req.body;
      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: "No images provided" });
      }

      // Download images and convert to base64 for Gemini
      const imageParts = await Promise.all(
        images.map(async (url) => {
          const response = await fetch(url);
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const mimeType = response.headers.get("content-type") || "image/jpeg";
          return {
            inlineData: {
              data: buffer.toString("base64"),
              mimeType,
            },
          };
        })
      );

      const prompt = `Analyze these room images and extract detailed architectural geometry and features.
You MUST provide bounding box coordinates for walls, windows, doors, columns, ceiling, floor, and furniture.
Use normalized bounding box coordinates [ymin, xmin, ymax, xmax] where 0 is top-left and 1000 is bottom-right.
For example, [250, 100, 750, 900] represents a box.

If you don't detect an element or a specific field, leave the array empty.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: [prompt, ...imageParts],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              room_type: { type: Type.STRING },
              camera: {
                type: Type.OBJECT,
                properties: {
                  direction: { type: Type.STRING },
                  fov: { type: Type.NUMBER },
                },
                required: ["direction"],
              },
              walls: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                      description: "[ymin, xmin, ymax, xmax] normalized 0-1000",
                    },
                  },
                  required: ["label", "box"],
                },
              },
              windows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              doors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              columns: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              floor: {
                type: Type.OBJECT,
                properties: {
                  material: { type: Type.STRING },
                  box: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                  },
                },
                required: ["material"],
              },
              ceiling: {
                type: Type.OBJECT,
                properties: {
                  material: { type: Type.STRING },
                  box: {
                    type: Type.ARRAY,
                    items: { type: Type.NUMBER },
                  },
                },
              },
              existing_furniture: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                  },
                  required: ["label", "box"],
                },
              },
              structural_confidence: { type: Type.NUMBER },
            },
            required: [
              "room_type",
              "camera",
              "walls",
              "windows",
              "doors",
              "columns",
              "floor",
              "ceiling",
              "existing_furniture",
              "structural_confidence",
            ],
          },
        },
      });

      const resultText = response.text;
      if (!resultText) {
        return res.status(500).json({ error: "Empty response from AI" });
      }

      res.json(JSON.parse(resultText));
    } catch (error) {
      console.error("Room analysis error:", error);
      res.status(500).json({ error: "Failed to analyze room" });
    }
  });

  // Vite middleware for development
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
