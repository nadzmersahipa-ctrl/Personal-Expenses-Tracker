
const express = require("express");
const Expense = require("../models/Expense");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ADD EXPENSE
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { title, amount, category, date, notes } = req.body;

    if (!title || !category || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        message: "Valid title, amount, and category are required",
      });
    }

    const expense = await Expense.create({
      user: req.userId,
      title: title.trim(),
      amount: Number(amount),
      category: category.trim(),
      date: date || Date.now(),
      notes: notes || "",
    });

    res.status(201).json({
      message: "Expense added successfully",
      expense,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Failed to add expense",
    });
  }
});

// GET ALL USER EXPENSES
router.get("/", authMiddleware, async (req, res) => {
  try {
    const expenses = await Expense.find({
      user: req.userId,
    }).sort({ date: -1 });

    res.json({
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve expenses",
    });
  }
});

// UPDATE EXPENSE
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const allowedFields = ["title", "amount", "category", "date", "notes"];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.amount !== undefined) {
      updates.amount = Number(updates.amount);

      if (!Number.isFinite(updates.amount) || updates.amount <= 0) {
        return res.status(400).json({
          message: "Amount must be greater than zero",
        });
      }
    }

    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found",
      });
    }

    res.json({
      message: "Expense updated successfully",
      expense,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update expense",
    });
  }
});

// DELETE EXPENSE
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found",
      });
    }

    res.json({
      message: "Expense deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete expense",
    });
  }
});

module.exports = router;
