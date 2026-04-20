const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "players.json");

app.use(cors());
app.use(express.json());

function ensureDataFile() {
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), "utf8");
    }
}

function readPlayers() {
    ensureDataFile();
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    return JSON.parse(raw);
}

function writePlayers(players) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(players, null, 2), "utf8");
}

function pickFirst(...values) {
    for (const value of values) {
        if (value !== undefined && value !== null) {
            return value;
        }
    }
    return undefined;
}

function normalizePlayer(input) {
    const player = input || {};

    const rawSpeedMultiplier = pickFirst(
        player.SpeedMultiplier,
        player.speedMultiplier
    );

    const rawName = pickFirst(
        player.Name,
        player.name
    );

    const rawTime = pickFirst(
        player.Time,
        player.time
    );

    const rawNem = pickFirst(
        player.Nem,
        player.nem
    );

    const rawDOB = pickFirst(
        player.DOB,
        player.dOB,
        player.dob
    );

    const rawEmail = pickFirst(
        player.Email,
        player.email
    );

    return {
        SpeedMultiplier:
            typeof rawSpeedMultiplier === "number"
                ? rawSpeedMultiplier
                : parseInt(rawSpeedMultiplier) || 0,

        Name:
            typeof rawName === "string"
                ? rawName
                : "",

        Time:
            typeof rawTime === "string"
                ? rawTime
                : "",

        Nem:
            typeof rawNem === "string"
                ? rawNem
                : "",

        DOB:
            typeof rawDOB === "string"
                ? rawDOB
                : "",

        Email:
            typeof rawEmail === "string"
                ? rawEmail
                : ""
    };
}

app.get("/", (req, res) => {
    res.json({
        message: "Local Unreal test API is running"
    });
});

app.get("/players", (req, res) => {
    const players = readPlayers();
    console.log("GET /players ->", players.length, "players");
    res.json(players);
});

app.get("/player", (req, res) => {
    res.json({
        message: "Use /player/:name for one player, or /players for all players"
    });
});

app.get("/player/:name", (req, res) => {
    const players = readPlayers();

    const player = players.find(
        p => p.Name.toLowerCase() === req.params.name.toLowerCase()
    );

    if (!player) {
        console.log("GET /player/:name -> not found:", req.params.name);
        return res.status(404).json({ error: "Player not found" });
    }

    console.log("GET /player/:name -> found:", player.Name);
    res.json(player);
});

app.post("/player", (req, res) => {
    console.log("POST /player body:", req.body);

    const newPlayer = normalizePlayer(req.body);

    if (!newPlayer.Name || newPlayer.Name.trim() === "") {
        console.log("POST /player -> missing Name after normalization");
        return res.status(400).json({ error: "Name is required" });
    }

    const players = readPlayers();

    const alreadyExists = players.some(
        p => p.Name.toLowerCase() === newPlayer.Name.toLowerCase()
    );

    if (alreadyExists) {
        console.log("POST /player -> player already exists:", newPlayer.Name);
        return res.status(409).json({ error: "Player already exists" });
    }

    players.push(newPlayer);
    writePlayers(players);

    console.log("POST /player -> player added:", newPlayer.Name);
    res.status(201).json(newPlayer);
});

app.put("/player/:name", (req, res) => {
    console.log("PUT /player/:name body:", req.body);

    const updatedPlayer = normalizePlayer(req.body);
    const players = readPlayers();

    const index = players.findIndex(
        p => p.Name.toLowerCase() === req.params.name.toLowerCase()
    );

    if (index === -1) {
        console.log("PUT /player/:name -> not found:", req.params.name);
        return res.status(404).json({ error: "Player not found" });
    }

    if (!updatedPlayer.Name || updatedPlayer.Name.trim() === "") {
        updatedPlayer.Name = players[index].Name;
    }

    players[index] = updatedPlayer;
    writePlayers(players);

    console.log("PUT /player/:name -> updated:", updatedPlayer.Name);
    res.json(updatedPlayer);
});

app.listen(PORT, "0.0.0.0", () => {
    ensureDataFile();
    console.log(`Server running on http://127.0.0.1:${PORT}`);
});