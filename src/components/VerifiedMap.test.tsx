import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VerifiedMap } from "./VerifiedMap";

vi.mock("leaflet", () => {
  const addTo = vi.fn().mockReturnThis();
  const bindPopup = vi.fn().mockReturnThis();
  const clearLayers = vi.fn();
  const setView = vi.fn().mockReturnThis();
  const remove = vi.fn();

  return {
    map: vi.fn(() => ({ setView, remove })),
    tileLayer: vi.fn(() => ({ addTo })),
    layerGroup: vi.fn(() => ({ addTo, clearLayers })),
    circleMarker: vi.fn(() => ({ bindPopup, addTo })),
  };
});

describe("VerifiedMap", () => {
  it("renders map region and counts verified plotted incidents", async () => {
    render(<VerifiedMap locale="en" incidents={[]} />);
    expect(
      screen.getByRole("region", { name: /Verified map/i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText(/0 of 0 reports are verified and plotted/i)
      ).toBeInTheDocument();
    });
  });
});
