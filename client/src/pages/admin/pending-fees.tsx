import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Download,
  QrCode,
  CheckCircle,
  Loader2,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import {
  getInitials,
  getStatusColor,
  formatCurrency,
  formatMonth,
  getCurrentMonth,
  getMonthOptions,
} from "@/lib/authUtils";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { StudentFee, Student } from "@shared/schema";

interface PendingFeeWithStudent extends StudentFee {
  student: Student;
}

export default function PendingFees() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState<PendingFeeWithStudent | null>(null);
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);

  const monthOptions = getMonthOptions(2024);

  const { data: pendingFees, isLoading } = useQuery<PendingFeeWithStudent[]>({
    queryKey: ["/api/fees/pending", selectedMonth],
  });

  const filteredFees = pendingFees?.filter((fee) => {
    const matchesSearch =
      fee.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
      fee.student?.phone?.includes(search) ||
      fee.student?.parentPhone?.includes(search);

    const matchesStatus = statusFilter === "all" || fee.status === statusFilter;

    return matchesSearch && matchesStatus;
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
      queryClient.invalidateQueries({ queryKey: ["/api/fees/pending"] });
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

  const exportCsvMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/fees/pending/export?month=${selectedMonth}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to export CSV");
      return response.blob();
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `pending-fees-${selectedMonth}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Export Successful",
        description: "Pending fees exported to CSV.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Export Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleGenerateQr = (fee: PendingFeeWithStudent) => {
    setSelectedFee(fee);
    setQrCodeData(null);
    setQrModalOpen(true);
    generateQrMutation.mutate(fee.id);
  };

  const totalPending = filteredFees?.reduce(
    (sum, fee) => sum + parseFloat(fee.amount),
    0
  ) || 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pending Fees</h1>
          <p className="text-muted-foreground">
            View and manage students with pending payments
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => exportCsvMutation.mutate()}
          disabled={exportCsvMutation.isPending || !filteredFees?.length}
          data-testid="button-export-csv"
        >
          {exportCsvMutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          Export CSV
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold">{filteredFees?.length ?? 0}</p>
              <p className="text-sm text-muted-foreground">Pending Payments</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold">{formatCurrency(totalPending)}</p>
              <p className="text-sm text-muted-foreground">Total Amount Due</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
                <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold">
                {filteredFees?.filter((f) => f.status === "overdue").length ?? 0}
              </p>
              <p className="text-sm text-muted-foreground">Overdue Payments</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending Fee List</CardTitle>
          <CardDescription>
            Filter and manage pending fee payments for {formatMonth(selectedMonth)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by student name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search-fees"
              />
            </div>
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-month">
                <SelectValue placeholder="Select month" />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px]" data-testid="select-status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4 rounded-lg border p-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-8 w-24" />
                </div>
              ))}
            </div>
          ) : filteredFees && filteredFees.length > 0 ? (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Month</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFees.map((fee) => (
                      <TableRow key={fee.id} data-testid={`row-fee-${fee.id}`}>
                        <TableCell>
                          <Link
                            href={`/admin/students/${fee.studentId}`}
                            className="flex items-center gap-3 hover-elevate rounded-lg p-1"
                          >
                            <Avatar className="h-10 w-10">
                              <AvatarImage
                                src={fee.student?.photoUrl || undefined}
                                alt={fee.student?.name}
                                className="object-cover"
                              />
                              <AvatarFallback className="bg-primary/10 text-primary text-sm">
                                {getInitials(fee.student?.name || "")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{fee.student?.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {fee.student?.phone}
                              </p>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell>{formatMonth(fee.month)}</TableCell>
                        <TableCell className="capitalize">{fee.feeType}</TableCell>
                        <TableCell className="font-medium">
                          {formatCurrency(fee.amount)}
                        </TableCell>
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
                              data-testid={`button-qr-${fee.id}`}
                            >
                              <QrCode className="mr-2 h-4 w-4" />
                              QR
                            </Button>
                            <Button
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
                                  Paid
                                </>
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-4 md:hidden">
                {filteredFees.map((fee) => (
                  <Card key={fee.id} data-testid={`card-fee-${fee.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <Link
                          href={`/admin/students/${fee.studentId}`}
                          className="flex items-center gap-3"
                        >
                          <Avatar className="h-12 w-12">
                            <AvatarImage
                              src={fee.student?.photoUrl || undefined}
                              alt={fee.student?.name}
                              className="object-cover"
                            />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {getInitials(fee.student?.name || "")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{fee.student?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {fee.student?.phone}
                            </p>
                          </div>
                        </Link>
                        <Badge
                          variant="secondary"
                          className={getStatusColor(fee.status || "pending")}
                        >
                          {fee.status || "pending"}
                        </Badge>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {formatMonth(fee.month)} - {fee.feeType}
                        </span>
                        <span className="font-medium">{formatCurrency(fee.amount)}</span>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => handleGenerateQr(fee)}
                        >
                          <QrCode className="mr-2 h-4 w-4" />
                          Generate QR
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => markPaidMutation.mutate(fee.id)}
                          disabled={markPaidMutation.isPending}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Mark Paid
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle className="h-16 w-16 text-green-500" />
              <h3 className="mt-4 text-lg font-medium">No Pending Fees</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {search || statusFilter !== "all"
                  ? "No results match your search criteria"
                  : `All fees for ${formatMonth(selectedMonth)} are paid`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={qrModalOpen} onOpenChange={setQrModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Payment QR Code</DialogTitle>
            <DialogDescription>
              {selectedFee && (
                <>
                  {selectedFee.student?.name} - {formatMonth(selectedFee.month)} ({selectedFee.feeType})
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
