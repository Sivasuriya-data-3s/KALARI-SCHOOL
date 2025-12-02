import {
  users,
  students,
  feePlans,
  studentFees,
  transactions,
  notifications,
  settings,
  type User,
  type UpsertUser,
  type Student,
  type InsertStudent,
  type FeePlan,
  type InsertFeePlan,
  type StudentFee,
  type InsertStudentFee,
  type Transaction,
  type InsertTransaction,
  type Notification,
  type InsertNotification,
  type Setting,
  type InsertSetting,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Student operations
  getStudents(): Promise<Student[]>;
  getStudent(id: string): Promise<Student | undefined>;
  getStudentWithFees(id: string): Promise<any>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student>;
  deleteStudent(id: string): Promise<void>;

  // Fee Plan operations
  getFeePlans(): Promise<FeePlan[]>;
  getFeePlan(id: string): Promise<FeePlan | undefined>;
  createFeePlan(feePlan: InsertFeePlan): Promise<FeePlan>;
  updateFeePlan(id: string, feePlan: Partial<InsertFeePlan>): Promise<FeePlan>;
  deleteFeePlan(id: string): Promise<void>;

  // Student Fee operations
  getStudentFees(studentId: string): Promise<StudentFee[]>;
  getPendingFees(month?: string): Promise<any[]>;
  getStudentFee(id: string): Promise<StudentFee | undefined>;
  createStudentFee(studentFee: InsertStudentFee): Promise<StudentFee>;
  updateStudentFee(id: string, studentFee: Partial<InsertStudentFee>): Promise<StudentFee>;
  markFeePaid(feeId: string, transactionId?: string): Promise<StudentFee>;

  // Transaction operations
  getTransactions(studentId?: string): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction>;

  // Notification operations
  getNotifications(studentId?: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  updateNotification(id: string, notification: Partial<InsertNotification>): Promise<Notification>;

  // Settings operations
  getSettings(): Promise<Setting[]>;
  getSetting(key: string): Promise<Setting | undefined>;
  upsertSetting(key: string, value: any, description?: string): Promise<Setting>;

  // Dashboard stats
  getDashboardStats(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Student operations
  async getStudents(): Promise<Student[]> {
    return await db.select().from(students).orderBy(desc(students.createdAt));
  }

  async getStudent(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student;
  }

  async getStudentWithFees(id: string): Promise<any> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    if (!student) return undefined;

    let feePlan = null;
    if (student.feePlanId) {
      const [fp] = await db.select().from(feePlans).where(eq(feePlans.id, student.feePlanId));
      feePlan = fp;
    }

    const fees = await db
      .select()
      .from(studentFees)
      .where(eq(studentFees.studentId, id))
      .orderBy(desc(studentFees.month));

    const txns = await db
      .select()
      .from(transactions)
      .where(eq(transactions.studentId, id))
      .orderBy(desc(transactions.createdAt));

    return {
      ...student,
      feePlan,
      studentFees: fees,
      transactions: txns,
    };
  }

  async createStudent(studentData: InsertStudent): Promise<Student> {
    const [student] = await db.insert(students).values(studentData).returning();
    return student;
  }

  async updateStudent(id: string, studentData: Partial<InsertStudent>): Promise<Student> {
    const [student] = await db
      .update(students)
      .set({ ...studentData, updatedAt: new Date() })
      .where(eq(students.id, id))
      .returning();
    return student;
  }

  async deleteStudent(id: string): Promise<void> {
    await db.delete(students).where(eq(students.id, id));
  }

  // Fee Plan operations
  async getFeePlans(): Promise<FeePlan[]> {
    return await db.select().from(feePlans).orderBy(desc(feePlans.createdAt));
  }

  async getFeePlan(id: string): Promise<FeePlan | undefined> {
    const [feePlan] = await db.select().from(feePlans).where(eq(feePlans.id, id));
    return feePlan;
  }

  async createFeePlan(feePlanData: InsertFeePlan): Promise<FeePlan> {
    const [feePlan] = await db.insert(feePlans).values(feePlanData).returning();
    return feePlan;
  }

  async updateFeePlan(id: string, feePlanData: Partial<InsertFeePlan>): Promise<FeePlan> {
    const [feePlan] = await db
      .update(feePlans)
      .set({ ...feePlanData, updatedAt: new Date() })
      .where(eq(feePlans.id, id))
      .returning();
    return feePlan;
  }

  async deleteFeePlan(id: string): Promise<void> {
    await db.delete(feePlans).where(eq(feePlans.id, id));
  }

  // Student Fee operations
  async getStudentFees(studentId: string): Promise<StudentFee[]> {
    return await db
      .select()
      .from(studentFees)
      .where(eq(studentFees.studentId, studentId))
      .orderBy(desc(studentFees.month));
  }

  async getPendingFees(month?: string): Promise<any[]> {
    const conditions = [
      or(
        eq(studentFees.status, "pending"),
        eq(studentFees.status, "overdue"),
        eq(studentFees.status, "partial")
      ),
    ];

    if (month) {
      conditions.push(eq(studentFees.month, month));
    }

    const fees = await db
      .select()
      .from(studentFees)
      .where(and(...conditions))
      .orderBy(desc(studentFees.month));

    // Get student details for each fee
    const studentIds = [...new Set(fees.map((f) => f.studentId))];
    const studentsList = studentIds.length > 0
      ? await db.select().from(students).where(inArray(students.id, studentIds))
      : [];

    const studentsMap = new Map(studentsList.map((s) => [s.id, s]));

    return fees.map((fee) => ({
      ...fee,
      student: studentsMap.get(fee.studentId) || null,
    }));
  }

  async getStudentFee(id: string): Promise<StudentFee | undefined> {
    const [fee] = await db.select().from(studentFees).where(eq(studentFees.id, id));
    return fee;
  }

  async createStudentFee(studentFeeData: InsertStudentFee): Promise<StudentFee> {
    const [fee] = await db.insert(studentFees).values(studentFeeData).returning();
    return fee;
  }

  async updateStudentFee(id: string, feeData: Partial<InsertStudentFee>): Promise<StudentFee> {
    const [fee] = await db
      .update(studentFees)
      .set({ ...feeData, updatedAt: new Date() })
      .where(eq(studentFees.id, id))
      .returning();
    return fee;
  }

  async markFeePaid(feeId: string, transactionId?: string): Promise<StudentFee> {
    const [fee] = await db
      .update(studentFees)
      .set({
        status: "paid",
        paidOn: new Date(),
        transactionId: transactionId || null,
        updatedAt: new Date(),
      })
      .where(eq(studentFees.id, feeId))
      .returning();
    return fee;
  }

  // Transaction operations
  async getTransactions(studentId?: string): Promise<Transaction[]> {
    if (studentId) {
      return await db
        .select()
        .from(transactions)
        .where(eq(transactions.studentId, studentId))
        .orderBy(desc(transactions.createdAt));
    }
    return await db.select().from(transactions).orderBy(desc(transactions.createdAt));
  }

  async createTransaction(transactionData: InsertTransaction): Promise<Transaction> {
    const [txn] = await db.insert(transactions).values(transactionData).returning();
    return txn;
  }

  async updateTransaction(id: string, transactionData: Partial<InsertTransaction>): Promise<Transaction> {
    const [txn] = await db
      .update(transactions)
      .set({ ...transactionData, updatedAt: new Date() })
      .where(eq(transactions.id, id))
      .returning();
    return txn;
  }

  // Notification operations
  async getNotifications(studentId?: string): Promise<Notification[]> {
    if (studentId) {
      return await db
        .select()
        .from(notifications)
        .where(eq(notifications.studentId, studentId))
        .orderBy(desc(notifications.createdAt));
    }
    return await db.select().from(notifications).orderBy(desc(notifications.createdAt));
  }

  async createNotification(notificationData: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(notificationData).returning();
    return notification;
  }

  async updateNotification(id: string, notificationData: Partial<InsertNotification>): Promise<Notification> {
    const [notification] = await db
      .update(notifications)
      .set(notificationData)
      .where(eq(notifications.id, id))
      .returning();
    return notification;
  }

  // Settings operations
  async getSettings(): Promise<Setting[]> {
    return await db.select().from(settings);
  }

  async getSetting(key: string): Promise<Setting | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting;
  }

  async upsertSetting(key: string, value: any, description?: string): Promise<Setting> {
    const [setting] = await db
      .insert(settings)
      .values({ key, value, description })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, description, updatedAt: new Date() },
      })
      .returning();
    return setting;
  }

  // Dashboard stats
  async getDashboardStats(): Promise<any> {
    const allStudents = await db.select().from(students);
    const totalStudents = allStudents.length;
    const activeStudents = allStudents.filter((s) => s.status === "active").length;

    const pendingFeesList = await this.getPendingFees();
    const pendingFees = pendingFeesList.length;
    const pendingAmount = pendingFeesList.reduce(
      (sum, fee) => sum + parseFloat(fee.amount || "0"),
      0
    );

    // Monthly revenue calculation
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const paidThisMonth = await db
      .select()
      .from(studentFees)
      .where(
        and(
          eq(studentFees.status, "paid"),
          eq(studentFees.month, currentMonth)
        )
      );
    const monthlyRevenue = paidThisMonth.reduce(
      (sum, fee) => sum + parseFloat(fee.amount || "0"),
      0
    );

    // Recent students
    const recentStudents = await db
      .select()
      .from(students)
      .orderBy(desc(students.createdAt))
      .limit(5);

    // Recent pending fees with student data
    const recentPendingFees = pendingFeesList.slice(0, 5);

    return {
      totalStudents,
      activeStudents,
      pendingFees,
      pendingAmount: pendingAmount.toFixed(2),
      monthlyRevenue: monthlyRevenue.toFixed(2),
      recentStudents,
      recentPendingFees,
    };
  }
}

export const storage = new DatabaseStorage();
