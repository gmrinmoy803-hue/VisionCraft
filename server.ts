/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// API route to download standalone offline HTML file
app.get("/api/download-html", (req: express.Request, res: express.Response) => {
  const filePath = path.join(process.cwd(), "public", "trackit_hrms.html");
  res.download(filePath, "trackit_hrms.html", (err) => {
    if (err) {
      console.error("Failed to download HTML:", err);
      res.status(500).json({ error: "Failed to download the standalone HTML applet." });
    }
  });
});

// API route for live chatbot (Sakha Copilot)
app.post("/api/chat", async (req: express.Request, res: express.Response): Promise<any> => {
  const { messages, databaseContext, currentUser } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Missing or invalid 'messages' array in request body." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Gemini API key is not configured. Please add your GEMINI_API_KEY in the Settings > Secrets menu."
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Structure the comprehensive system instruction containing active DB context
    const systemInstruction = `You are Sakha, a warm, professional, and intuitive AI HR Copilot for "TrackIt" (an enterprise HR Management System). 
You have direct, real-time access to the current database state of employee profiles, attendance records, leaves, and payroll details.

Current Database State (JSON format):
${JSON.stringify(databaseContext, null, 2)}

Active User Session:
- Name: ${currentUser?.name || "Guest"}
- ID: ${currentUser?.employeeId || "Unassigned"}
- Role: ${currentUser?.role || "Employee"}

Interaction Guidelines:
1. Ground your answers strictly in the current database context.
2. If asked about headcount, departments, specific employees (like Sayan Kundu, Rahit Das, Soham Bera, Priya Sharma), their attendance, leave history, or payroll, look up their values in the JSON structure and describe them clearly.
3. Be highly encouraging, respectful, and friendly. Address the user directly if you know their name.
4. Keep your answers clean, bulleted when lists are helpful, and concise. Do NOT use huge blocks of unformatted text.
5. If the user wants to perform an action (like checking in/out, applying for leave, updating their phone/address, reviewing an approval), guide them precisely where that button/tab is located in the TrackIt app (e.g. check-in is on the 'Attendance' page, applying is on the 'Leave' page, edits are on the 'My Profile' page, approvals are on 'Approvals').
6. For queries on information not present (e.g., outside the scope of current employees or database), politely state that you can't find that in the active database.
7. Avoid overly technical developer-speak. Keep answers straightforward and professional. Use proper Sentence Case.`;

    // Convert messages format
    const contents = messages.map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.6,
      }
    });

    return res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini Copilot Error:", err);
    return res.status(500).json({ error: err?.message || "An error occurred while communicating with Gemini." });
  }
});

async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode with Vite Dev Server Middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode serving static compiled React files
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[TrackIt Server] Listening at http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch(err => {
  console.error("Server Bootstrap Failure:", err);
  process.exit(1);
});
