import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  ApiError,
  generateRetakeQuizWithGemini,
  generateTopicStudyWithGemini,
  parseSyllabusWithGemini,
  type Difficulty,
} from "./server/gemini.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "64kb" }));

function handleApiError(res: Response, err: unknown): void {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  console.error("Server error:", err instanceof Error ? err.message : err);
  res.status(500).json({
    error: "Something went wrong on the server. Please try again.",
    code: "SERVER_ERROR",
  });
}

const VALID_DIFFICULTIES = new Set<Difficulty>(["Easy", "Medium", "Hard"]);

app.post("/api/syllabus", async (req: Request, res: Response) => {
  try {
    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
    const syllabus =
      typeof req.body?.syllabus === "string" ? req.body.syllabus.trim() : "";

    if (!subject || subject.length > 160) {
      res.status(400).json({
        error: "Please enter a subject name (up to 160 characters).",
        code: "INVALID_INPUT",
      });
      return;
    }

    if (syllabus.length < 40 || syllabus.length > 8000) {
      res.status(400).json({
        error: "Syllabus must be between 40 and 8,000 characters.",
        code: "INVALID_INPUT",
      });
      return;
    }

    const result = await parseSyllabusWithGemini({ subject, syllabus });
    res.json(result);
  } catch (err) {
    handleApiError(res, err);
  }
});

app.post("/api/topic", async (req: Request, res: Response) => {
  try {
    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
    const topicTitle =
      typeof req.body?.topicTitle === "string" ? req.body.topicTitle.trim() : "";
    const unit =
      typeof req.body?.unit === "string" ? req.body.unit.trim() : "";
    const difficulty =
      typeof req.body?.difficulty === "string" ? req.body.difficulty : "";

    if (!subject || !topicTitle || topicTitle.length > 300 || subject.length > 160) {
      res.status(400).json({
        error: "Valid subject and topic details are required.",
        code: "INVALID_INPUT",
      });
      return;
    }

    const safeDifficulty: Difficulty = VALID_DIFFICULTIES.has(
      difficulty as Difficulty
    )
      ? (difficulty as Difficulty)
      : "Medium";

    const result = await generateTopicStudyWithGemini({
      subject,
      topicTitle,
      unit: unit.slice(0, 120),
      difficulty: safeDifficulty,
    });
    res.json(result);
  } catch (err) {
    handleApiError(res, err);
  }
});

app.post("/api/quiz/retake", async (req: Request, res: Response) => {
  try {
    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
    const topicTitle =
      typeof req.body?.topicTitle === "string" ? req.body.topicTitle.trim() : "";
    const unit =
      typeof req.body?.unit === "string" ? req.body.unit.trim() : "";
    const missedConceptsRaw = Array.isArray(req.body?.missedConcepts)
      ? req.body.missedConcepts
      : [];
    const previousQuestionsRaw = Array.isArray(req.body?.previousQuestions)
      ? req.body.previousQuestions
      : [];

    if (!subject || !topicTitle || topicTitle.length > 300 || subject.length > 160) {
      res.status(400).json({
        error: "Valid subject and topic details are required.",
        code: "INVALID_INPUT",
      });
      return;
    }

    const missedConcepts = missedConceptsRaw
      .filter((c: unknown): c is string => typeof c === "string" && c.trim().length > 0)
      .map((c: string) => c.trim().slice(0, 100))
      .slice(0, 10);

    const previousQuestions = previousQuestionsRaw
      .filter((q: unknown): q is string => typeof q === "string" && q.trim().length > 0)
      .map((q: string) => q.trim().slice(0, 300))
      .slice(0, 10);

    const result = await generateRetakeQuizWithGemini({
      subject,
      topicTitle,
      unit: unit.slice(0, 120),
      missedConcepts,
      previousQuestions,
    });
    res.json(result);
  } catch (err) {
    handleApiError(res, err);
  }
});

// Return JSON for unknown /api routes
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API route not found.", code: "NOT_FOUND" });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Exam Planner Agent server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
