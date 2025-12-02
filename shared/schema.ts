import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  decimal,
  timestamp,
  index,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// Users table with role-based access control
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { enum: ["admin", "accountant", "viewer"] }).default("viewer"),
  phone: varchar("phone"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  notifications: many(notifications),
}));

// Students table
export const students = pgTable("students", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  phone: varchar("phone").notNull(),
  age: integer("age").notNull(),
  address: text("address").notNull(),
  currentStudy: text("current_study"),
  photoUrl: varchar("photo_url"),
  parentName: varchar("parent_name"),
  parentPhone: varchar("parent_phone"),
  feePlanId: varchar("fee_plan_id").references(() => feePlans.id),
  status: varchar("status", { enum: ["active", "inactive", "graduated"] }).default("active"),
  enrollmentDate: timestamp("enrollment_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const studentsRelations = relations(students, ({ one, many }) => ({
  feePlan: one(feePlans, {
    fields: [students.feePlanId],
    references: [feePlans.id],
  }),
  studentFees: many(studentFees),
  transactions: many(transactions),
  notifications: many(notifications),
}));

// Fee plans table
export const feePlans = pgTable("fee_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  admissionFee: decimal("admission_fee", { precision: 10, scale: 2 }).notNull(),
  monthlyFee: decimal("monthly_fee", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const feePlansRelations = relations(feePlans, ({ many }) => ({
  students: many(students),
  studentFees: many(studentFees),
}));

// Student fees tracking
export const studentFees = pgTable("student_fees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  feePlanId: varchar("fee_plan_id").references(() => feePlans.id),
  month: varchar("month", { length: 7 }).notNull(), // Format: YYYY-MM
  feeType: varchar("fee_type", { enum: ["admission", "monthly"] }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  amountPaid: decimal("amount_paid", { precision: 10, scale: 2 }).default("0"),
  status: varchar("status", { enum: ["pending", "partial", "paid", "overdue"] }).default("pending"),
  dueDate: timestamp("due_date"),
  paidOn: timestamp("paid_on"),
  transactionId: varchar("transaction_id").references(() => transactions.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const studentFeesRelations = relations(studentFees, ({ one }) => ({
  student: one(students, {
    fields: [studentFees.studentId],
    references: [students.id],
  }),
  feePlan: one(feePlans, {
    fields: [studentFees.feePlanId],
    references: [feePlans.id],
  }),
  transaction: one(transactions, {
    fields: [studentFees.transactionId],
    references: [transactions.id],
  }),
}));

// Transactions table
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  method: varchar("method", { enum: ["cash", "upi", "bank_transfer", "card", "qr_payment"] }).default("cash"),
  providerTxnId: varchar("provider_txn_id"),
  status: varchar("status", { enum: ["pending", "completed", "failed", "refunded"] }).default("pending"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  student: one(students, {
    fields: [transactions.studentId],
    references: [students.id],
  }),
  studentFees: many(studentFees),
}));

// Notifications table for WhatsApp messages
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: varchar("student_id").notNull().references(() => students.id),
  userId: varchar("user_id").references(() => users.id),
  type: varchar("type", { enum: ["payment_reminder", "payment_received", "fee_due", "general"] }).notNull(),
  channel: varchar("channel", { enum: ["whatsapp", "sms", "email"] }).default("whatsapp"),
  recipient: varchar("recipient").notNull(),
  payload: jsonb("payload"),
  status: varchar("status", { enum: ["pending", "sent", "delivered", "failed"] }).default("pending"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  student: one(students, {
    fields: [notifications.studentId],
    references: [students.id],
  }),
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

// Settings table for admin configuration
export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key").notNull().unique(),
  value: jsonb("value"),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFeePlanSchema = createInsertSchema(feePlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudentFeeSchema = createInsertSchema(studentFees).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertSettingSchema = createInsertSchema(settings).omit({
  id: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type Student = typeof students.$inferSelect;
export type InsertStudent = z.infer<typeof insertStudentSchema>;

export type FeePlan = typeof feePlans.$inferSelect;
export type InsertFeePlan = z.infer<typeof insertFeePlanSchema>;

export type StudentFee = typeof studentFees.$inferSelect;
export type InsertStudentFee = z.infer<typeof insertStudentFeeSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingSchema>;

// Extended types for API responses
export type StudentWithFees = Student & {
  feePlan?: FeePlan | null;
  studentFees?: StudentFee[];
};

export type StudentFeeWithDetails = StudentFee & {
  student?: Student;
  feePlan?: FeePlan | null;
};
