import express, { Express, Request, Response } from "express";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import cors from "cors";
import http from "http";
import authRouter from "./routes/authRouter";
import userRouter from "./routes/userRouter";
import comicRouter from "./routes/comicRouter";
import adminRouter from "./routes/adminRouter";
import connectMongoDB from "./database/mongodb";
import initSocketIO from "./lib/socket";

dotenv.config();

const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const localhostOrigin = allowedOrigins.find((origin) =>
  /^http:\/\/localhost(?::\d+)?$/.test(origin)
);

if (localhostOrigin) {
  allowedOrigins.push(localhostOrigin.replace("localhost", "127.0.0.1"));
}

const app: Express = express();
const port = process.env.PORT || 8080;

const server = http.createServer(app);
const io = require("socket.io")(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

// check connect database
connectMongoDB();

// config cors

app.use(
  cors({
    origin: allowedOrigins,
    optionsSuccessStatus: 200,
    credentials: true,
  })
);

// config body-parser
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// defind routes
app.use("/user", userRouter);
app.use("/auth", authRouter);
app.use("/comic", comicRouter);

// admin router
app.use("/admin", adminRouter);

app.get("/", (req: Request, res: Response) => {
  res.send("Express + TypeScript Server");
});

initSocketIO(io);

server.listen(port, () => {
  console.log(`[server]: Server đang hoạt động tại: http://localhost:${port}`);
});
