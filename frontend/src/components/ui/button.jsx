import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cva, classNames } from "./cva";

/**
 * Button berbasis pola SeraUI (varian default/destructive/outline/secondary/
 * ghost/link, ukuran default/sm/lg, prop loading, ripple) yang dipetakan ke
 * token Rental Karsa. API lama (primary/danger) tetap didukung agar halaman yang
 * belum dimigrasi tidak rusak.
 */
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Aksi utama: permukaan putih, teks hitam (identitas pelanggan)
        default: "bg-accent text-black hover:bg-accent-hover shadow-sm",
        primary: "bg-accent text-black hover:bg-accent-hover shadow-sm",
        destructive: "bg-danger text-black hover:bg-danger/85 shadow-sm",
        danger: "bg-danger text-black hover:bg-danger/85 shadow-sm",
        outline:
          "border border-line-strong bg-transparent text-ink hover:bg-raised",
        secondary: "bg-raised text-ink border border-line hover:bg-line",
        ghost: "text-ink-secondary hover:bg-raised hover:text-ink",
        link: "text-ink underline-offset-4 hover:underline h-auto p-0",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-10 px-4",
        lg: "h-11 px-6",
        icon: "relative h-9 w-9 p-0 after:absolute after:-inset-1.5 after:content-['']",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// Alias lama supaya pemakaian existing tetap valid.
const variantAlias = {
  primary: "default",
  danger: "destructive",
};

const rippleStyles = `
@keyframes rental-karsa-ripple {
  from { transform: scale(0); opacity: 1; }
  to { transform: scale(2); opacity: 0; }
}
.rental-karsa-ripple {
  animation: rental-karsa-ripple 0.6s ease-out forwards;
}
`;

const Button = React.forwardRef(
  (
    {
      className,
      variant = "default",
      size = "default",
      asChild = false,
      loading = false,
      iconLeft,
      iconRight,
      disableRipple = false,
      children,
      onClick,
      disabled,
      ...props
    },
    ref,
  ) => {
    const [ripples, setRipples] = React.useState([]);
    const resolvedVariant = variantAlias[variant] || variant;

    React.useEffect(() => {
      const styleId = "rental-karsa-ripple-style";
      if (document.getElementById(styleId)) return;
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = rippleStyles;
      document.head.appendChild(style);
    }, []);

    const handleClick = (event) => {
      if (!disableRipple && !asChild && !loading && !disabled) {
        const rect = event.currentTarget.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        const id = Date.now() + Math.random();
        setRipples((current) => [...current, { x, y, size, id }]);
        window.setTimeout(() => {
          setRipples((current) => current.filter((r) => r.id !== id));
        }, 600);
      }
      onClick?.(event);
    };

    const classes = classNames(
      buttonVariants({ variant: resolvedVariant, size }),
      className,
    );

    // Radix Slot menuntut satu anak tunggal, jadi mode asChild tidak memakai
    // wrapper ikon/ripple.
    if (asChild) {
      return (
        <Slot ref={ref} className={classes} onClick={onClick} {...props}>
          {children}
        </Slot>
      );
    }

    const iconOnly = !children && (iconLeft || iconRight);
    const rippleColor =
      resolvedVariant === "default"
        ? "bg-black/10"
        : resolvedVariant === "destructive"
          ? "bg-white/25"
          : "bg-white/10";

    return (
      <button
        ref={ref}
        type={props.type || "button"}
        className={classNames(classes, iconOnly && size !== "icon" && "px-0")}
        onClick={handleClick}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        <span className="relative z-10 flex items-center gap-2">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            iconLeft
          )}
          {children}
          {!loading && iconRight}
        </span>
        {!disableRipple && (
          <span className="pointer-events-none absolute inset-0 z-0">
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                className={classNames(
                  "rental-karsa-ripple absolute rounded-full",
                  rippleColor,
                )}
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  width: ripple.size,
                  height: ripple.size,
                }}
              />
            ))}
          </span>
        )}
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
