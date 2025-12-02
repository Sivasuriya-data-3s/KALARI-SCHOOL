import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, canWrite, isAdminOnly } from "./replitAuth";
import multer from "multer";
import path from "path";
import fs from "fs";
import QRCode from "qrcode";
import { Parser } from "json2csv";
import { log } from "./index";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storageConfig = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storageConfig,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error("Only image files are allowed"));
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  await setupAuth(app);

  // Serve uploaded files statically
  app.use("/uploads", (req, res, next) => {
    res.setHeader("Cache-Control", "public, max-age=31536000");
    next();
  }, express.static(uploadDir));

  // ===== AUTH ROUTES =====
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // ===== DASHBOARD ROUTES =====
  app.get("/api/dashboard/stats", isAuthenticated, async (_req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // ===== STUDENT ROUTES =====
  app.get("/api/students", isAuthenticated, async (_req, res) => {
    try {
      const students = await storage.getStudents();
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ message: "Failed to fetch students" });
    }
  });

  app.get("/api/students/:id", isAuthenticated, async (req, res) => {
    try {
      const student = await storage.getStudentWithFees(req.params.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      console.error("Error fetching student:", error);
      res.status(500).json({ message: "Failed to fetch student" });
    }
  });

  app.post("/api/students", isAuthenticated, canWrite, upload.single("photo"), async (req, res) => {
    try {
      const { name, phone, age, address, currentStudy, parentName, parentPhone, feePlanId, status } = req.body;

      if (!name || !phone || !age || !address) {
        return res.status(400).json({ message: "Name, phone, age, and address are required" });
      }

      const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

      const student = await storage.createStudent({
        name,
        phone,
        age: parseInt(age),
        address,
        currentStudy: currentStudy || null,
        parentName: parentName || null,
        parentPhone: parentPhone || null,
        feePlanId: feePlanId || null,
        status: status || "active",
        photoUrl,
      });

      // If a fee plan is assigned, create initial fee entries
      if (feePlanId) {
        const feePlan = await storage.getFeePlan(feePlanId);
        if (feePlan) {
          const now = new Date();
          const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

          // Create admission fee
          if (parseFloat(feePlan.admissionFee) > 0) {
            await storage.createStudentFee({
              studentId: student.id,
              feePlanId,
              month: currentMonth,
              feeType: "admission",
              amount: feePlan.admissionFee,
              status: "pending",
            });
          }

          // Create monthly fee
          if (parseFloat(feePlan.monthlyFee) > 0) {
            await storage.createStudentFee({
              studentId: student.id,
              feePlanId,
              month: currentMonth,
              feeType: "monthly",
              amount: feePlan.monthlyFee,
              status: "pending",
            });
          }
        }
      }

      log(`Student created: ${student.name} (${student.id})`);
      res.status(201).json(student);
    } catch (error) {
      console.error("Error creating student:", error);
      res.status(500).json({ message: "Failed to create student" });
    }
  });

  // Public registration endpoint (no auth required)
  app.post("/api/students/register", upload.single("photo"), async (req, res) => {
    try {
      const { name, phone, age, address, currentStudy, parentName, parentPhone } = req.body;

      if (!name || !phone || !age || !address) {
        return res.status(400).json({ message: "Name, phone, age, and address are required" });
      }

      const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

      const student = await storage.createStudent({
        name,
        phone,
        age: parseInt(age),
        address,
        currentStudy: currentStudy || null,
        parentName: parentName || null,
        parentPhone: parentPhone || null,
        status: "active",
        photoUrl,
      });

      log(`Student registered (public): ${student.name} (${student.id})`);
      res.status(201).json(student);
    } catch (error) {
      console.error("Error registering student:", error);
      res.status(500).json({ message: "Failed to register student" });
    }
  });

  app.put("/api/students/:id", isAuthenticated, canWrite, upload.single("photo"), async (req, res) => {
    try {
      const { name, phone, age, address, currentStudy, parentName, parentPhone, feePlanId, status } = req.body;

      const existingStudent = await storage.getStudent(req.params.id);
      if (!existingStudent) {
        return res.status(404).json({ message: "Student not found" });
      }

      const updateData: any = {
        name,
        phone,
        age: parseInt(age),
        address,
        currentStudy: currentStudy || null,
        parentName: parentName || null,
        parentPhone: parentPhone || null,
        feePlanId: feePlanId || null,
        status: status || existingStudent.status,
      };

      if (req.file) {
        updateData.photoUrl = `/uploads/${req.file.filename}`;
      }

      const student = await storage.updateStudent(req.params.id, updateData);
      log(`Student updated: ${student.name} (${student.id})`);
      res.json(student);
    } catch (error) {
      console.error("Error updating student:", error);
      res.status(500).json({ message: "Failed to update student" });
    }
  });

  app.delete("/api/students/:id", isAuthenticated, isAdminOnly, async (req, res) => {
    try {
      await storage.deleteStudent(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting student:", error);
      res.status(500).json({ message: "Failed to delete student" });
    }
  });

  // ===== FEE PLAN ROUTES =====
  app.get("/api/fee-plans", isAuthenticated, async (_req, res) => {
    try {
      const plans = await storage.getFeePlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching fee plans:", error);
      res.status(500).json({ message: "Failed to fetch fee plans" });
    }
  });

  app.get("/api/fee-plans/:id", isAuthenticated, async (req, res) => {
    try {
      const plan = await storage.getFeePlan(req.params.id);
      if (!plan) {
        return res.status(404).json({ message: "Fee plan not found" });
      }
      res.json(plan);
    } catch (error) {
      console.error("Error fetching fee plan:", error);
      res.status(500).json({ message: "Failed to fetch fee plan" });
    }
  });

  app.post("/api/fee-plans", isAuthenticated, canWrite, async (req, res) => {
    try {
      const { name, admissionFee, monthlyFee, description, isActive } = req.body;

      if (!name || admissionFee === undefined || monthlyFee === undefined) {
        return res.status(400).json({ message: "Name, admission fee, and monthly fee are required" });
      }

      const plan = await storage.createFeePlan({
        name,
        admissionFee: String(admissionFee),
        monthlyFee: String(monthlyFee),
        description: description || null,
        isActive: isActive !== false,
      });

      log(`Fee plan created: ${plan.name} (${plan.id})`);
      res.status(201).json(plan);
    } catch (error) {
      console.error("Error creating fee plan:", error);
      res.status(500).json({ message: "Failed to create fee plan" });
    }
  });

  app.put("/api/fee-plans/:id", isAuthenticated, canWrite, async (req, res) => {
    try {
      const { name, admissionFee, monthlyFee, description, isActive } = req.body;

      const plan = await storage.updateFeePlan(req.params.id, {
        name,
        admissionFee: admissionFee !== undefined ? String(admissionFee) : undefined,
        monthlyFee: monthlyFee !== undefined ? String(monthlyFee) : undefined,
        description,
        isActive,
      });

      log(`Fee plan updated: ${plan.name} (${plan.id})`);
      res.json(plan);
    } catch (error) {
      console.error("Error updating fee plan:", error);
      res.status(500).json({ message: "Failed to update fee plan" });
    }
  });

  app.delete("/api/fee-plans/:id", isAuthenticated, isAdminOnly, async (req, res) => {
    try {
      await storage.deleteFeePlan(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting fee plan:", error);
      res.status(500).json({ message: "Failed to delete fee plan" });
    }
  });

  // ===== STUDENT FEE ROUTES =====
  app.get("/api/fees/pending", isAuthenticated, async (req, res) => {
    try {
      const month = req.query.month as string | undefined;
      const pendingFees = await storage.getPendingFees(month);
      res.json(pendingFees);
    } catch (error) {
      console.error("Error fetching pending fees:", error);
      res.status(500).json({ message: "Failed to fetch pending fees" });
    }
  });

  app.get("/api/fees/pending/export", isAuthenticated, async (req, res) => {
    try {
      const month = req.query.month as string | undefined;
      const pendingFees = await storage.getPendingFees(month);

      const data = pendingFees.map((fee) => ({
        "Student Name": fee.student?.name || "",
        "Student Phone": fee.student?.phone || "",
        "Parent Name": fee.student?.parentName || "",
        "Parent Phone": fee.student?.parentPhone || "",
        Month: fee.month,
        "Fee Type": fee.feeType,
        Amount: fee.amount,
        Status: fee.status,
      }));

      const parser = new Parser({
        fields: [
          "Student Name",
          "Student Phone",
          "Parent Name",
          "Parent Phone",
          "Month",
          "Fee Type",
          "Amount",
          "Status",
        ],
      });

      const csv = parser.parse(data);
      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=pending-fees-${month || "all"}.csv`
      );
      res.send(csv);
    } catch (error) {
      console.error("Error exporting pending fees:", error);
      res.status(500).json({ message: "Failed to export pending fees" });
    }
  });

  app.get("/api/fees/:studentId", isAuthenticated, async (req, res) => {
    try {
      const fees = await storage.getStudentFees(req.params.studentId);
      res.json(fees);
    } catch (error) {
      console.error("Error fetching student fees:", error);
      res.status(500).json({ message: "Failed to fetch student fees" });
    }
  });

  app.post("/api/fees/:feeId/generate-qr", isAuthenticated, canWrite, async (req, res) => {
    try {
      const fee = await storage.getStudentFee(req.params.feeId);
      if (!fee) {
        return res.status(404).json({ message: "Fee record not found" });
      }

      const student = await storage.getStudent(fee.studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Generate payment data for QR code
      // In production, this would integrate with a payment gateway
      const paymentData = {
        pa: "kalari@upi", // UPI ID (mock)
        pn: "Kalari School",
        am: fee.amount,
        tn: `Fee payment for ${student.name} - ${fee.month} (${fee.feeType})`,
        feeId: fee.id,
      };

      const upiString = `upi://pay?pa=${paymentData.pa}&pn=${encodeURIComponent(paymentData.pn)}&am=${paymentData.am}&tn=${encodeURIComponent(paymentData.tn)}&cu=INR`;

      const qrCode = await QRCode.toDataURL(upiString, {
        width: 300,
        margin: 2,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });

      log(`QR code generated for fee: ${fee.id}, student: ${student.name}`);
      res.json({ qrCode, paymentData });
    } catch (error) {
      console.error("Error generating QR code:", error);
      res.status(500).json({ message: "Failed to generate QR code" });
    }
  });

  app.post("/api/fees/:feeId/mark-paid", isAuthenticated, canWrite, async (req, res) => {
    try {
      const fee = await storage.getStudentFee(req.params.feeId);
      if (!fee) {
        return res.status(404).json({ message: "Fee record not found" });
      }

      // Create a transaction record
      const transaction = await storage.createTransaction({
        studentId: fee.studentId,
        amount: fee.amount,
        method: "cash",
        status: "completed",
        description: `Payment for ${fee.month} (${fee.feeType})`,
      });

      // Mark the fee as paid
      const updatedFee = await storage.markFeePaid(fee.id, transaction.id);

      // Create notification record
      const student = await storage.getStudent(fee.studentId);
      if (student?.parentPhone) {
        await storage.createNotification({
          studentId: fee.studentId,
          type: "payment_received",
          channel: "whatsapp",
          recipient: student.parentPhone,
          payload: {
            amount: fee.amount,
            month: fee.month,
            feeType: fee.feeType,
          },
          status: "pending",
        });
      }

      log(`Fee marked as paid: ${fee.id}, transaction: ${transaction.id}`);
      res.json({ fee: updatedFee, transaction });
    } catch (error) {
      console.error("Error marking fee as paid:", error);
      res.status(500).json({ message: "Failed to mark fee as paid" });
    }
  });

  // ===== PAYMENT WEBHOOK =====
  app.post("/api/payments/webhook", async (req, res) => {
    try {
      const { feeId, transactionId, status, amount } = req.body;

      if (!feeId || !transactionId || !status) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const fee = await storage.getStudentFee(feeId);
      if (!fee) {
        return res.status(404).json({ message: "Fee record not found" });
      }

      if (status === "success" || status === "completed") {
        // Create transaction record
        const transaction = await storage.createTransaction({
          studentId: fee.studentId,
          amount: amount || fee.amount,
          method: "qr_payment",
          providerTxnId: transactionId,
          status: "completed",
          description: `Online payment for ${fee.month} (${fee.feeType})`,
        });

        // Mark fee as paid
        await storage.markFeePaid(fee.id, transaction.id);

        // Create notification
        const student = await storage.getStudent(fee.studentId);
        if (student?.parentPhone) {
          await storage.createNotification({
            studentId: fee.studentId,
            type: "payment_received",
            channel: "whatsapp",
            recipient: student.parentPhone,
            payload: {
              amount: fee.amount,
              month: fee.month,
              feeType: fee.feeType,
            },
            status: "pending",
          });
        }

        log(`Payment webhook processed: ${feeId}, txn: ${transactionId}`);
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error processing payment webhook:", error);
      res.status(500).json({ message: "Failed to process payment webhook" });
    }
  });

  // ===== SETTINGS ROUTES =====
  app.get("/api/settings", isAuthenticated, async (_req, res) => {
    try {
      const settingsList = await storage.getSettings();
      const settingsObj: any = {};
      settingsList.forEach((s) => {
        settingsObj[s.key] = s.value;
      });

      // Return with defaults
      res.json({
        schoolName: settingsObj.schoolName || "Kalari School",
        schoolPhone: settingsObj.schoolPhone || "",
        schoolEmail: settingsObj.schoolEmail || "",
        schoolAddress: settingsObj.schoolAddress || "",
        paymentReminderEnabled: settingsObj.paymentReminderEnabled ?? true,
        paymentReminderDaysBefore: settingsObj.paymentReminderDaysBefore ?? 5,
        paymentReceivedNotification: settingsObj.paymentReceivedNotification ?? true,
        whatsappEnabled: settingsObj.whatsappEnabled ?? false,
        paymentReminderTemplate:
          settingsObj.paymentReminderTemplate ||
          "Dear Parent, this is a reminder that the fee payment of {{amount}} for {{studentName}} is due on {{dueDate}}. Please make the payment at the earliest.",
        paymentReceivedTemplate:
          settingsObj.paymentReceivedTemplate ||
          "Dear Parent, we have received a payment of {{amount}} for {{studentName}}. Thank you for your timely payment.",
      });
    } catch (error) {
      console.error("Error fetching settings:", error);
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.put("/api/settings", isAuthenticated, isAdminOnly, async (req, res) => {
    try {
      const settings = req.body;

      for (const [key, value] of Object.entries(settings)) {
        await storage.upsertSetting(key, value);
      }

      log("Settings updated");
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating settings:", error);
      res.status(500).json({ message: "Failed to update settings" });
    }
  });

  // ===== NOTIFICATIONS ROUTES =====
  app.get("/api/notifications", isAuthenticated, async (req, res) => {
    try {
      const studentId = req.query.studentId as string | undefined;
      const notifications = await storage.getNotifications(studentId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post("/api/notifications/send", isAuthenticated, canWrite, async (req, res) => {
    try {
      const { studentId, type, message } = req.body;

      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      const recipient = student.parentPhone || student.phone;
      if (!recipient) {
        return res.status(400).json({ message: "No phone number available" });
      }

      // Create notification record
      const notification = await storage.createNotification({
        studentId,
        type: type || "general",
        channel: "whatsapp",
        recipient,
        payload: { message },
        status: "pending",
      });

      // In production, this would integrate with Twilio/WhatsApp Business API
      // For now, we just create the record and mark it as sent (mock)
      await storage.updateNotification(notification.id, {
        status: "sent",
        sentAt: new Date(),
      });

      log(`Notification sent: ${notification.id} to ${recipient}`);
      res.json(notification);
    } catch (error) {
      console.error("Error sending notification:", error);
      res.status(500).json({ message: "Failed to send notification" });
    }
  });

  // ===== HEALTH CHECK =====
  app.get("/api/health", (_req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  return httpServer;
}
