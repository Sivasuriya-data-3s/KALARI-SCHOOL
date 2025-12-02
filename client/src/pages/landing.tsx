import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  GraduationCap,
  Users,
  Receipt,
  Bell,
  Shield,
  Smartphone,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Link } from "wouter";

const features = [
  {
    icon: Users,
    title: "Student Management",
    description: "Complete student registration with photo uploads, contact details, and enrollment tracking.",
  },
  {
    icon: Receipt,
    title: "Fee Tracking",
    description: "Flexible fee plans with admission and monthly fee management. Track pending payments effortlessly.",
  },
  {
    icon: Smartphone,
    title: "QR Payments",
    description: "Generate payment QR codes for easy fee collection. Instant payment confirmation.",
  },
  {
    icon: Bell,
    title: "WhatsApp Notifications",
    description: "Automated payment reminders and receipts sent directly to parents via WhatsApp.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Role-based access control ensures data security. Admin, accountant, and viewer roles.",
  },
  {
    icon: GraduationCap,
    title: "Reports & Export",
    description: "Export pending fees to CSV. Track payment history and generate detailed reports.",
  },
];

const benefits = [
  "Easy student registration with photo upload",
  "Configurable admission and monthly fees",
  "Real-time pending payment tracking",
  "QR code payment generation",
  "Automated WhatsApp notifications",
  "CSV export for accounting",
  "Role-based admin access",
  "Mobile-responsive design",
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold">Kalari School</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/register">
              <Button variant="ghost" data-testid="link-register">
                Register
              </Button>
            </Link>
            <Button asChild data-testid="button-login">
              <a href="/api/login">Admin Login</a>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden py-20 sm:py-32">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Modern School Management
                <span className="block text-primary">Made Simple</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground sm:text-xl">
                Streamline your school administration with our comprehensive student management
                system. Track fees, send notifications, and manage payments all in one place.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" asChild data-testid="button-get-started">
                  <a href="/api/login">
                    Get Started
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
                <Link href="/register">
                  <Button size="lg" variant="outline" data-testid="button-student-registration">
                    Student Registration
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y bg-card py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything You Need
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                A complete solution for managing your martial arts school or educational institution.
              </p>
            </div>
            <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <Card key={feature.title} className="hover-elevate">
                  <CardContent className="p-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Why Choose Kalari School?
                </h2>
                <p className="mt-4 text-lg text-muted-foreground">
                  Our platform is designed specifically for martial arts schools and small
                  educational institutions that need a simple yet powerful management solution.
                </p>
                <ul className="mt-8 space-y-3">
                  {benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-primary" />
                      <span className="text-muted-foreground">{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative">
                <div className="aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-accent/20 p-8">
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <GraduationCap className="h-24 w-24 text-primary/60" />
                    <h3 className="mt-6 text-2xl font-bold">Kalari School</h3>
                    <p className="mt-2 text-muted-foreground">
                      Traditional Values, Modern Management
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t bg-card py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Ready to Get Started?
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                Join schools that are already using Kalari School to streamline their operations.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" asChild data-testid="button-cta-login">
                  <a href="/api/login">
                    Admin Login
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
                <Link href="/register">
                  <Button size="lg" variant="outline" data-testid="button-cta-register">
                    Register a Student
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-primary" />
              <span className="font-semibold">Kalari School</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Student Management System
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
