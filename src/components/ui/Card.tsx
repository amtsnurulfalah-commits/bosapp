import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className = "", children, ...rest }: CardProps) {
  return (
    <div
      className={`bg-white/95 backdrop-blur-sm border border-neutral-200/80 rounded-2xl shadow-card ${
        interactive ? "card-interactive" : ""
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-6 py-4 border-b border-neutral-100 ${className}`}>
      {children}
    </div>
  );
}

export function CardBody({
  className = "",
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}

export function CardFooter({
  className = "",
  children,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`px-6 py-4 border-t border-neutral-100 bg-neutral-50/60 rounded-b-2xl ${className}`}>
      {children}
    </div>
  );
}
