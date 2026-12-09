import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminLoginGate } from "./AdminLoginGate";

describe("AdminLoginGate", () => {
  it("fills demo passcode, submits login, and renders auth errors", async () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminLoginGate
        onLogin={onLogin}
        isAuthenticating={false}
        authError="Invalid passcode"
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Invalid passcode");
    expect(screen.getByRole("note")).toHaveTextContent(/Decision-support prototype/i);

    fireEvent.change(
      screen.getByRole("textbox", { name: /Operator Name/i }),
      { target: { value: "Shift Lead" } }
    );
    fireEvent.change(screen.getByPlaceholderText(/Enter control-room passcode/i), {
      target: { value: "secret-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Fill demo key" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(onLogin).toHaveBeenCalledWith("Shift Lead", "krisis-ops-2026");
    });
  });
});
