"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

export function UrlFilterInput({
  name = "search",
  placeholder = "Search",
}: {
  name?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get(name) ?? "");
  const debouncedValue = useDebouncedValue(value);

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedValue) params.set(name, debouncedValue);
    else params.delete(name);
    const next = params.toString();
    if (next !== searchParams.toString())
      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [debouncedValue, name, pathname, router, searchParams]);

  return (
    <Input
      value={value}
      onChange={(event) => setValue(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  );
}
