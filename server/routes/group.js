import express from "express";
import pool from "../db/index.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// Create group
router.post("/", authMiddleware, async (req, res) => {
  const { name } = req.body;
  try {
    const group = await pool.query(
      "INSERT INTO groups (name, created_by) VALUES ($1, $2) RETURNING *",
      [name, req.user.id]
    );
    await pool.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)", [
      group.rows[0].id,
      req.user.id,
    ]);
    res.json(group.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Could not create group" });
  }
});

// Add expense
router.post("/:groupId/expenses", authMiddleware, async (req, res) => {
  const { groupId } = req.params;
  const { amount, description } = req.body;
  try {
    console.log("Adding expense:", { groupId, amount, description, userId: req.user.id });
    
    if (!amount || !description) {
      return res.status(400).json({ error: "Amount and description are required" });
    }
    
    const expense = await pool.query(
      "INSERT INTO expenses (group_id, paid_by, amount, description) VALUES ($1, $2, $3, $4) RETURNING *",
      [groupId, req.user.id, amount, description]
    );
    
    console.log("Expense created:", expense.rows[0]);
    res.json(expense.rows[0]);
  } catch (err) {
    console.error("Error adding expense:", err);
    res.status(500).json({ error: "Error adding expense" });
  }
});

// Get group expenses + balances
router.get("/:groupId/balance", authMiddleware, async (req, res) => {
  const { groupId } = req.params;
  try {
    const expenses = await pool.query("SELECT * FROM expenses WHERE group_id = $1", [groupId]);
    let total = 0;
    expenses.rows.forEach(e => (total += parseFloat(e.amount)));
    res.json({ total, expenses: expenses.rows });
  } catch (err) {
    res.status(500).json({ error: "Error fetching balance" });
  }
});

export default router;
