import { Toaster as Sonner } from "sonner";
import { useTheme } from "@/components/ThemeProvider";
import { toastClassNames } from "./sonner-config";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      toastOptions={{
        classNames: toastClassNames,
      }}
      {...props}
    />
  );
};

export { Toaster };
