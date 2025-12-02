import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, MessageSquare, Settings as SettingsIcon, Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

const settingsSchema = z.object({
  schoolName: z.string().min(2, "School name is required"),
  schoolPhone: z.string().optional(),
  schoolEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  schoolAddress: z.string().optional(),
  paymentReminderEnabled: z.boolean(),
  paymentReminderDaysBefore: z.coerce.number().min(1).max(30),
  paymentReceivedNotification: z.boolean(),
  whatsappEnabled: z.boolean(),
  paymentReminderTemplate: z.string(),
  paymentReceivedTemplate: z.string(),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

interface SettingsData {
  schoolName: string;
  schoolPhone: string;
  schoolEmail: string;
  schoolAddress: string;
  paymentReminderEnabled: boolean;
  paymentReminderDaysBefore: number;
  paymentReceivedNotification: boolean;
  whatsappEnabled: boolean;
  paymentReminderTemplate: string;
  paymentReceivedTemplate: string;
}

const defaultSettings: SettingsData = {
  schoolName: "Kalari School",
  schoolPhone: "",
  schoolEmail: "",
  schoolAddress: "",
  paymentReminderEnabled: true,
  paymentReminderDaysBefore: 5,
  paymentReceivedNotification: true,
  whatsappEnabled: false,
  paymentReminderTemplate: "Dear Parent, this is a reminder that the fee payment of {{amount}} for {{studentName}} is due on {{dueDate}}. Please make the payment at the earliest.",
  paymentReceivedTemplate: "Dear Parent, we have received a payment of {{amount}} for {{studentName}}. Thank you for your timely payment.",
};

export default function Settings() {
  const { toast } = useToast();

  const { data: settings, isLoading } = useQuery<SettingsData>({
    queryKey: ["/api/settings"],
  });

  const form = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    defaultValues: defaultSettings,
    values: settings || defaultSettings,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: SettingsFormData) => {
      const response = await apiRequest("PUT", "/api/settings", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Settings Saved",
        description: "Your settings have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SettingsFormData) => {
    saveMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-2 h-4 w-64" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-[400px]" />
          <Skeleton className="h-[400px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Configure your school and notification settings
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <SettingsIcon className="h-5 w-5" />
                  School Information
                </CardTitle>
                <CardDescription>
                  Basic information about your school
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="schoolName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>School Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter school name"
                          {...field}
                          data-testid="input-school-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="schoolPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Phone</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter phone number"
                          {...field}
                          data-testid="input-school-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="schoolEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="Enter email address"
                          {...field}
                          data-testid="input-school-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="schoolAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter school address"
                          className="resize-none"
                          {...field}
                          data-testid="input-school-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notification Settings
                </CardTitle>
                <CardDescription>
                  Configure automatic notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="whatsappEnabled"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">WhatsApp Notifications</FormLabel>
                        <FormDescription>
                          Send notifications via WhatsApp
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-whatsapp"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <Separator />

                <FormField
                  control={form.control}
                  name="paymentReminderEnabled"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Payment Reminders</FormLabel>
                        <FormDescription>
                          Automatically remind parents about pending fees
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-payment-reminder"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentReminderDaysBefore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reminder Days Before Due Date</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={30}
                          {...field}
                          data-testid="input-reminder-days"
                        />
                      </FormControl>
                      <FormDescription>
                        Number of days before the due date to send reminder
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentReceivedNotification"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Payment Confirmation</FormLabel>
                        <FormDescription>
                          Notify parents when payment is received
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-payment-received"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Message Templates
              </CardTitle>
              <CardDescription>
                Customize notification messages. Use placeholders: {"{{studentName}}"}, {"{{amount}}"}, {"{{dueDate}}"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="paymentReminderTemplate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Reminder Template</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter reminder message template..."
                        className="min-h-[100px]"
                        {...field}
                        data-testid="input-reminder-template"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paymentReceivedTemplate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Received Template</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter confirmation message template..."
                        className="min-h-[100px]"
                        {...field}
                        data-testid="input-received-template"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              data-testid="button-save-settings"
            >
              {saveMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Settings
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
