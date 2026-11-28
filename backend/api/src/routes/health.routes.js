
import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  return res.status(200).json({
    status: "ok",
    service: "preparewise-api",
    timestamp: new Date().toISOString()
  });
});

export default router;
