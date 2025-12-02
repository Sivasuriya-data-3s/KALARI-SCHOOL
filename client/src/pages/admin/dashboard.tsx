import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Receipt, AlertCircle, TrendingUp, Plus, Eye } from "lucide-react";
import { formatCurrency } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import type { Student, StudentFee } from "@shared/schema";

interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  pendingFees: number;
  pendingAmount: string;
  monthlyRevenue: string;
  recentStudents: Student[];
  recentPendingFees: (StudentFee & { student: Student })[];
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  isLoading,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon: React.ElementType;
  trend?: string;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <Skeleton className="h-4 w-16" />
          </div>
          <Skeleton className="mt-4 h-8 w-24" />
          <Skeleton className="mt-2 h-4 w-32" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-elevate">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          {trend && (
            <div className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
              <TrendingUp className="h-4 w-4" />
              {trend}
            </div>
          )}
        </div>
        <div className="mt-4">
          <p className="text-3xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{title}</p>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's an overview of your school.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/students/new">
            <Button data-testid="button-add-student">
              <Plus className="mr-2 h-4 w-4" />
              Add Student
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Students"
          value={stats?.totalStudents ?? 0}
          description={`${stats?.activeStudents ?? 0} active`}
          icon={Users}
          isLoading={isLoading}
        />
        <StatCard
          title="Pending Fees"
          value={stats?.pendingFees ?? 0}
          description="Students with pending payments"
          icon={AlertCircle}
          isLoading={isLoading}
        />
        <StatCard
          title="Pending Amount"
          value={stats?.pendingAmount ? formatCurrency(stats.pendingAmount) : formatCurrency(0)}
          description="Total amount to collect"
          icon={Receipt}
          isLoading={isLoading}
        />
        <StatCard
          title="Monthly Revenue"
          value={stats?.monthlyRevenue ? formatCurrency(stats.monthlyRevenue) : formatCurrency(0)}
          description="Collected this month"
          icon={TrendingUp}
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Recent Students</CardTitle>
              <CardDescription>Latest student registrations</CardDescription>
            </div>
            <Link href="/admin/students">
              <Button variant="ghost" size="sm" data-testid="link-view-all-students">
                View All
                <Eye className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="mt-1 h-3 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : stats?.recentStudents && stats.recentStudents.length > 0 ? (
              <div className="space-y-4">
                {stats.recentStudents.slice(0, 5).map((student) => (
                  <Link
                    key={student.id}
                    href={`/admin/students/${student.id}`}
                    className="flex items-center gap-4 rounded-lg p-2 hover-elevate"
                    data-testid={`link-student-${student.id}`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                      {student.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate font-medium">{student.name}</p>
                      <p className="truncate text-sm text-muted-foreground">{student.phone}</p>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Age {student.age}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Users className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-sm text-muted-foreground">No students yet</p>
                <Link href="/admin/students/new">
                  <Button variant="outline" size="sm" className="mt-4" data-testid="button-add-first-student">
                    Add First Student
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Pending Payments</CardTitle>
              <CardDescription>Students with overdue or pending fees</CardDescription>
            </div>
            <Link href="/admin/pending">
              <Button variant="ghost" size="sm" data-testid="link-view-all-pending">
                View All
                <Eye className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="mt-1 h-3 w-24" />
                    </div>
                    <Skeleton className="h-6 w-16" />
                  </div>
                ))}
              </div>
            ) : stats?.recentPendingFees && stats.recentPendingFees.length > 0 ? (
              <div className="space-y-4">
                {stats.recentPendingFees.slice(0, 5).map((fee) => (
                  <Link
                    key={fee.id}
                    href={`/admin/students/${fee.studentId}`}
                    className="flex items-center gap-4 rounded-lg p-2 hover-elevate"
                    data-testid={`link-pending-fee-${fee.id}`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10 text-sm font-medium text-destructive">
                      {fee.student?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate font-medium">{fee.student?.name || "Unknown"}</p>
                      <p className="truncate text-sm text-muted-foreground">{fee.month} - {fee.feeType}</p>
                    </div>
                    <div className="text-sm font-medium text-destructive">
                      {formatCurrency(fee.amount)}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-sm text-muted-foreground">No pending fees</p>
                <p className="text-xs text-muted-foreground">All payments are up to date</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
