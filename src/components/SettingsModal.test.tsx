import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SettingsModal } from "./SettingsModal";

describe("SettingsModal", () => {
  it("updates Telegram/WhatsApp fields, triggers tests, and closes", () => {
    const onChangeConfig = vi.fn();
    const onTestChannel = vi.fn();
    const onClose = vi.fn();

    render(
      <SettingsModal
        config={{}}
        onChangeConfig={onChangeConfig}
        serverStatus={{
          telegramEnvConfigured: false,
          whatsappEnvConfigured: true,
        }}
        testResults={[
          {
            channel: "telegram",
            sent: false,
            simulated: true,
            detail: "Preview mode",
            previewText: "Test",
          },
        ]}
        isTesting={false}
        onTestChannel={onTestChannel}
        onClose={onClose}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("123456:ABC-DEF..."), {
      target: { value: "bot-tok" },
    });
    expect(onChangeConfig).toHaveBeenCalledWith({ telegramBotToken: "bot-tok" });

    fireEvent.change(screen.getByPlaceholderText("-1001234567890"), {
      target: { value: "-10099" },
    });
    expect(onChangeConfig).toHaveBeenCalledWith({ telegramChatId: "-10099" });

    fireEvent.change(screen.getByPlaceholderText("EAAG..."), {
      target: { value: "wa-tok" },
    });
    expect(onChangeConfig).toHaveBeenCalledWith({ whatsappAccessToken: "wa-tok" });

    fireEvent.change(screen.getByPlaceholderText("109876543210"), {
      target: { value: "999" },
    });
    expect(onChangeConfig).toHaveBeenCalledWith({ whatsappPhoneNumberId: "999" });

    fireEvent.change(screen.getByPlaceholderText("919876543210"), {
      target: { value: "919000" },
    });
    expect(onChangeConfig).toHaveBeenCalledWith({
      whatsappRecipientNumber: "919000",
    });

    fireEvent.click(screen.getByRole("button", { name: "Test Telegram" }));
    expect(onTestChannel).toHaveBeenCalledWith("telegram");

    fireEvent.click(screen.getByRole("button", { name: "Test WhatsApp" }));
    expect(onTestChannel).toHaveBeenCalledWith("whatsapp");

    fireEvent.click(screen.getByRole("button", { name: "Test Both Channels" }));
    expect(onTestChannel).toHaveBeenCalledWith("both");

    expect(screen.getByRole("status")).toHaveTextContent("Preview mode");

    fireEvent.click(screen.getByRole("button", { name: "Close settings" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
