import { Button } from "@/components/ui/button";
import { GraduationCap, Home } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background p-4">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-6">
        <GraduationCap className="h-8 w-8 text-primary" />
      </div>
      <h1 className="text-4xl font-bold text-foreground">404</h1>
      <p className="mt-2 text-lg text-muted-foreground">Page not found</p>
      <p className="mt-4 text-center text-sm text-muted-foreground max-w-md">
        The page you're looking for doesn't exist or has been moved. 
        Please check the URL or return to the home page.
      </p>
      <Link href="/">
        <Button className="mt-8" data-testid="button-go-home">
          <Home className="mr-2 h-4 w-4" />
          Go to Home
        </Button>
      </Link>
    </div>
  );
}
