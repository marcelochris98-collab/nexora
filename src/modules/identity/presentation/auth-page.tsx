import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

export function AuthPage({
  title,
  description,
  children,
  maxWidth = "xl",
}: {
  title: string;
  description: string;
  children: ReactNode;
  maxWidth?: "xl" | "2xl" | "4xl";
}) {
  const widthClass =
    maxWidth === "4xl"
      ? "max-w-4xl"
      : maxWidth === "2xl"
        ? "max-w-2xl"
        : "max-w-xl";

  return (
    <main id="main-content" className="flex-1 bg-background py-8 sm:py-14">
      <Container>
        <Card
          className={`mx-auto ${widthClass} border-t-4 border-primary shadow-sm [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(8)]`}
        >
          <CardHeader className="gap-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight">
              {title}
            </h1>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </Container>
    </main>
  );
}
