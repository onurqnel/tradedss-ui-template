import { Notice } from "../load";

// The one protected page, a placeholder for the application's own.
export function Dashboard() {
  return (
    <Notice title="Dashboard">
      <p className="text-muted-foreground">
        A protected page: a production build shows it to a signed-in account
        alone.
      </p>
    </Notice>
  );
}
