import express from "express";
import path from "path";
import fs from "fs";

interface Vote {
  voterId: string;
  timestamp: number;
  ratings: Record<number, number>; // Maps groupId (1-7) to rating (1-5)
}

interface GroupDetails {
  name: string;
  emoji: string;
  photoUrl: string;
}

// Global Cache supporting custom Group Names, Emojis/Icons, and custom Photo visual assets
let groups: GroupDetails[] = [
  { name: "المجموعة 1", emoji: "✨", photoUrl: "" },
  { name: "المجموعة 2", emoji: "✨", photoUrl: "" },
  { name: "المجموعة 3", emoji: "✨", photoUrl: "" },
  { name: "المجموعة 4", emoji: "✨", photoUrl: "" },
  { name: "المجموعة 5", emoji: "✨", photoUrl: "" },
  { name: "المجموعة 6", emoji: "✨", photoUrl: "" },
  { name: "المجموعة 7", emoji: "✨", photoUrl: "" }
];

let votes: Vote[] = [];
let revealState: boolean = false;
let appTitle: string = "ورشة سحر القصة - تقييم المجموعات";
let appSubtitle: string = "علّم لأجل قطر — تقييم قصص المجموعات";
let appDescription: string = " يرجى تقييم العرض القصصي لكل مجموعة من نجمة واحدة إلى 5 نجوم بناءً على الإبداع في استخدام عنصر التشويق.";

const DB_FILE = path.join(process.cwd(), "db.json");

// Robust load logic
function loadStateFromLocalFile() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const rawData = fs.readFileSync(DB_FILE, "utf-8");
      if (rawData) {
        const parsed = JSON.parse(rawData);
        if (parsed.groups && Array.isArray(parsed.groups)) {
          groups = parsed.groups;
        }
        if (parsed.votes && Array.isArray(parsed.votes)) {
          votes = parsed.votes;
        }
        if (typeof parsed.revealState === "boolean") {
          revealState = parsed.revealState;
        }
        if (typeof parsed.appTitle === "string") {
          appTitle = parsed.appTitle;
        }
        if (typeof parsed.appSubtitle === "string") {
          appSubtitle = parsed.appSubtitle;
        }
        if (typeof parsed.appDescription === "string") {
          appDescription = parsed.appDescription;
        }
        console.log("[Local DB] Loaded application state successfully from file system.");
      }
    }
  } catch (error) {
    console.error("[Local DB] Error loading database file, keeping defaults:", error);
  }
}

// Robust save helper
function saveStateToLocalFile() {
  try {
    const data = {
      groups,
      votes,
      revealState,
      appTitle,
      appSubtitle,
      appDescription,
      updatedAt: Date.now()
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
    console.log("[Local DB] Saved state successfully to file system.");
  } catch (error) {
    console.error("[Local DB] Error saving data to file system:", error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Bootstrap initial load on boot
  loadStateFromLocalFile();

  // API Endpoints
  app.get("/api/status", (req, res) => {
    try {
      loadStateFromLocalFile();
    } catch (e) {
      console.warn("[API status] autoload failed, serving memory cache:", e);
    }
    res.json({
      storyNames: groups.map((g) => g.name),
      groups,
      votes,
      revealState,
      appTitle,
      appSubtitle,
      appDescription,
    });
  });

  app.post("/api/groups", (req, res) => {
    const { groups: newGroups } = req.body;
    if (newGroups && Array.isArray(newGroups) && newGroups.length >= 2 && newGroups.length <= 10) {
      groups = newGroups;
      saveStateToLocalFile();
      res.json({ success: true, groups });
    } else {
      res.status(400).json({ error: "Invalid groups array (must be between 2 and 10 items)" });
    }
  });

  app.post("/api/config", (req, res) => {
    const { title, subtitle, description } = req.body;
    if (typeof title === "string") appTitle = title;
    if (typeof subtitle === "string") appSubtitle = subtitle;
    if (typeof description === "string") appDescription = description;
    saveStateToLocalFile();
    res.json({
      success: true,
      appTitle,
      appSubtitle,
      appDescription,
    });
  });

  app.post("/api/vote", (req, res) => {
    const { voterId, ratings } = req.body;
    if (!voterId || !ratings) {
      res.status(400).json({ error: "Missing voterId or ratings" });
      return;
    }

    const vote: Vote = {
      voterId,
      timestamp: Date.now(),
      ratings,
    };

    // Update existing vote or append new one
    const existingIndex = votes.findIndex((v) => v.voterId === voterId);
    if (existingIndex > -1) {
      votes[existingIndex] = vote;
    } else {
      votes.push(vote);
    }

    saveStateToLocalFile();
    res.json({ success: true, voteCount: votes.length });
  });

  app.post("/api/stories", (req, res) => {
    const { storyNames: newStoryNames } = req.body;
    if (newStoryNames && Array.isArray(newStoryNames) && newStoryNames.length >= 2 && newStoryNames.length <= 10) {
      groups = groups.map((g, i) => ({
        ...g,
        name: newStoryNames[i]
      }));
      saveStateToLocalFile();
      res.json({ success: true, storyNames: groups.map(g => g.name) });
    } else {
      res.status(400).json({ error: "Invalid storyNames array (must be between 2 and 10 items)" });
    }
  });

  app.post("/api/reveal", (req, res) => {
    const { reveal } = req.body;
    if (typeof reveal === "boolean") {
      revealState = reveal;
      saveStateToLocalFile();
      res.json({ success: true, revealState });
    } else {
      res.status(400).json({ error: "Invalid reveal value" });
    }
  });

  app.post("/api/reset", (req, res) => {
    votes = [];
    revealState = false;
    saveStateToLocalFile();
    res.json({ success: true, votesCount: 0 });
  });

  // Vite Integration for Assets and SPA handling
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA Fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running at http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
