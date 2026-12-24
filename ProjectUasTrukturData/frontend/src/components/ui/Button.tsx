import { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
  wide?: boolean;
};

export function Button({
  variant = "primary",
  wide = false,
  className = "",
  ...props
}: ButtonProps) {
  const classes = ["button", `button-${variant}`, wide && "button-wide", className]
    .filter(Boolean)
    .join(" ");

  return <button className={classes} {...props} />;
}
