// server/routes/demo.ts
import type { RequestHandler } from "express";

type DemoResponse = { message: string };

export const handleDemo: RequestHandler = (_req, res) => {
  const response: DemoResponse = { message: "Hello from Express server" };
  res.status(200).json(response);
};

export default handleDemo;
