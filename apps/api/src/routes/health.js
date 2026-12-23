import { Router } from "express";

const healthRouter = Router();

healthRouter.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "fitform-api",
  });
});

export default healthRouter;
