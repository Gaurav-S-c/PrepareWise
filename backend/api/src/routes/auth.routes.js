
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      id: req.user.id,
      email: req.user.email
    }
  });
});

export default router;
