import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  Edit,
  Phone,
  MapPin,
  Calendar,
  GraduationCap,
  Users,
  Receipt,
  QrCode,
  CheckCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  getInitials,
  getStudentStatusColor,
  getStatusColor,
  formatDate,
  formatCurrency,
  formatMonth,
} from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Student, StudentFee, FeePlan, Transaction } from "@shared/schema";

interface StudentDetails extends Student {
  feePlan?: FeePlan | null;
  studentFees?: StudentFee[];
  transactions?: Transaction[];
}

export default function StudentDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState<StudentFee | null>(null);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);

  const { data: student, isLoading } = useQuery<StudentDetails>({
    queryKey: ["/api/students", params.id],
  });

  const generateQrMutation = useMutation({
    mutationFn: async (feeId: string) => {
      const response = await apiRequest("POST", `/api/fees/${feeId}/generate-qr`);
      return response.json();
    },
    onSuccess: (data) => {
      setQrCodeData(data.qrCode);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate QR code",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: async (feeId: string) => {
      const response = await apiRequest("POST", `/api/fees/${feeId}/mark-paid`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Payment Recorded",
        description: "The fee has been marked as paid.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/students", params.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to mark payment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleGenerateQr = (fee: StudentFee) => {
    setSelectedFee(fee);
    setQrCodeData(null);
    setQrModalOpen(true);
    generateQrMutation.mutate(fee.id);
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-[400px]" />
          <Skeleton className="h-[400px] lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <AlertCircle className="h-16 w-16 text-muted-foreground/50" />
        <h2 className="mt-4 text-xl font-semibold">Student Not Found</h2>
        <p className="mt-2 text-muted-foreground">The student you're looking for doesn't exist.</p>
        <Link href="/admin/students">
          <Button className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Students
          </Button>
        </Link>
      </div>
    );
  }

  const pendingFees = student.studentFees?.filter((f) => f.status !== "paid") || [];
  const paidFees = student.studentFees?.filter((f) => f.status === "paid") || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/students">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{student.name}</h1>
            <p className="text-muted-foreground">Student Details</p>
          </div>
        </div>
        <Link href={`/admin/students/${student.id}/edit`}>
          <Button variant="outline" data-testid="button-edit-student">
            <Edit className="mr-2 h-4 w-4" />
            Edit Student
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              <Avatar className="h-24 w-24">
                <AvatarImage
                  src={student.photoUrl || undefined}
                  alt={student.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                  {getInitials(student.name)}
                </AvatarFallback>
              </Avatar>
              <h2 className="mt-4 text-xl font-semibold">{student.name}</h2>
              <Badge
                variant="secondary"
                className={`mt-2 ${getStudentStatusColor(student.status || "active")}`}
              >
                {student.status || "active"}
              </Badge>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{student.phone}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <span className="text-sm">{student.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Age: {student.age} years</span>
              </div>
              {student.currentStudy && (
                <div className="flex items-center gap-3">
                  <GraduationCap className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{student.currentStudy}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Enrolled: {formatDate(student.enrollmentDate)}</span>
              </div>
            </div>

            {(student.parentName || student.parentPhone) && (
              <div className="mt-6 border-t pt-6">
                <h3 className="flex items-center gap-2 text-sm font-medium">
                  <Users className="h-4 w-4" />
                  Parent/Guardian
                </h3>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {student.parentName && <p>{student.parentName}</p>}
                  {student.parentPhone && <p>{student.parentPhone}</p>}
                </div>
              </div>
            )}

            {student.feePlan && (
              <div className="mt-6 border-t pt-6">
                <h3 className="flex items-center gap-2 text-sm font-medium">
                  <Receipt className="h-4 w-4" />
                  Fee Plan
                </h3>
                <div className="mt-3 space-y-2 text-sm">
                  <p className="font-medium">{student.feePlan.name}</p>
                  <p className="text-muted-foreground">
                    Admission: {formatCurrency(student.feePlan.admissionFee)}
                  </p>
                  <p className="text-muted-foreground">
                    Monthly: {formatCurrency(student.feePlan.monthlyFee)}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <Tabs defaultValue="pending" className="w-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Fee History</CardTitle>
                <TabsList>
                  <TabsTrigger value="pending" data-testid="tab-pending-fees">
                    Pending ({pendingFees.length})
                  </TabsTrigger>
                  <TabsTrigger value="paid" data-testid="tab-paid-fees">
                    Paid ({paidFees.length})
                  </TabsTrigger>
                </TabsList>
              </div>
              <CardDescription>View and manage student fee payments</CardDescription>
            </CardHeader>
            <CardContent>
              <TabsContent value="pending" className="mt-0">
                {pendingFees.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingFees.map((fee) => (
                        <TableRow key={fee.id}>
                          <TableCell>{formatMonth(fee.month)}</TableCell>
                          <TableCell className="capitalize">{fee.feeType}</TableCell>
                          <TableCell>{formatCurrency(fee.amount)}</TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={getStatusColor(fee.status || "pending")}
                            >
                              {fee.status || "pending"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleGenerateQr(fee)}
                                data-testid={`button-generate-qr-${fee.id}`}
                              >
                                <QrCode className="mr-2 h-4 w-4" />
                                QR
                              </Button>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => markPaidMutation.mutate(fee.id)}
                                disabled={markPaidMutation.isPending}
                                data-testid={`button-mark-paid-${fee.id}`}
                              >
                                {markPaidMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <>
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    Mark Paid
                                  </>
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <CheckCircle className="h-12 w-12 text-green-500" />
                    <p className="mt-4 font-medium">All fees are paid</p>
                    <p className="text-sm text-muted-foreground">
                      This student has no pending payments
                    </p>
                  </div>
                )}
              </TabsContent>
              <TabsContent value="paid" className="mt-0">
                {paidFees.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Month</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Paid On</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paidFees.map((fee) => (
                        <TableRow key={fee.id}>
                          <TableCell>{formatMonth(fee.month)}</TableCell>
                          <TableCell className="capitalize">{fee.feeType}</TableCell>
                          <TableCell>{formatCurrency(fee.amount)}</TableCell>
                          <TableCell>{formatDate(fee.paidOn)}</TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={getStatusColor("paid")}
                            >
                              Paid
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Receipt className="h-12 w-12 text-muted-foreground/50" />
                    <p className="mt-4 text-muted-foreground">No payment history yet</p>
                  </div>
                )}
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>

      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Payment QR Code</DialogTitle>
            <DialogDescription>
              {selectedFee && (
                <>
                  {student.name} - {formatMonth(selectedFee.month)} ({selectedFee.feeType})
                  <br />
                  Amount: {formatCurrency(selectedFee.amount)}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-6">
            {generateQrMutation.isPending ? (
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Generating QR code...</p>
              </div>
            ) : qrCodeData ? (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={qrCodeData}
                  alt="Payment QR Code"
                  className="h-64 w-64 rounded-lg border"
                  data-testid="img-qr-code"
                />
                <p className="text-sm text-muted-foreground">
                  Scan to pay {formatCurrency(selectedFee?.amount || 0)}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <p className="text-sm text-muted-foreground">Failed to generate QR code</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQrModalOpen(false)}>
              Close
            </Button>
            {qrCodeData && (
              <Button
                onClick={() => {
                  const link = document.createElement("a");
                  link.download = `payment-qr-${selectedFee?.id}.png`;
                  link.href = qrCodeData;
                  link.click();
                }}
                data-testid="button-download-qr"
              >
                Download QR
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
