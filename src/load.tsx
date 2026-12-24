import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// A request's three states, which a view keeps apart: loading, failed and done with its value.
// A view that shows another key is mounted afresh (React's `key`), so a new key starts at
// "loading" without a state change inside the effect. A null key asks nothing.
export type Load<T> =
  { state: "loading" } | { state: "failed" } | { state: "done"; value: T };

export function useLoad<K, T>(
  load: (key: K) => Promise<T>,
  key: K | null,
): [Load<T>, () => void] {
  const [result, setResult] = useState<Load<T>>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === null) return;
    let left = false;
    load(key).then(
      (value) => {
        if (!left) setResult({ state: "done", value });
      },
      () => {
        if (!left) setResult({ state: "failed" });
      },
    );
    return () => {
      left = true;
    };
  }, [load, key, attempt]);

  // asks again, from "loading"
  function retry() {
    setResult({ state: "loading" });
    setAttempt((value) => value + 1);
  }

  return [result, retry];
}

// A card that says one thing, a heading and what follows it.
export function Notice({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
        <h1 className="text-xl font-semibold">{title}</h1>
        {children}
      </CardContent>
    </Card>
  );
}

// A request that failed, and the way to ask it again.
export function Failed({ title, retry }: { title: string; retry: () => void }) {
  return (
    <Notice title={title}>
      <p className="text-muted-foreground">
        The API did not answer, or its answer was not valid.
      </p>
      <Button type="button" variant="outline" onClick={retry}>
        Try again
      </Button>
    </Notice>
  );
}
