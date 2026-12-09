"use client";

import type {
  ChannelDispatchResult,
  IntegrationConfigInput,
} from "@/lib/integrations";

interface SettingsModalProps {
  config: IntegrationConfigInput;
  onChangeConfig: (next: IntegrationConfigInput) => void;
  serverStatus: {
    telegramEnvConfigured: boolean;
    whatsappEnvConfigured: boolean;
  } | null;
  testResults: ChannelDispatchResult[];
  isTesting: boolean;
  onTestChannel: (channel: "telegram" | "whatsapp" | "both") => void;
  onClose: () => void;
}

export function SettingsModal({
  config,
  onChangeConfig,
  serverStatus,
  testResults,
  isTesting,
  onTestChannel,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-heading"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border-2 border-[var(--ink)] bg-[var(--sheet)] p-6"
      >
        <div className="mb-4 flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div>
            <h2 id="settings-heading" className="text-2xl font-bold">
              Coordinator Messaging Settings
            </h2>
            <p className="text-xs text-[var(--mut)]">
              Connect Telegram Bot API or WhatsApp Cloud API. Session overrides
              stay strictly in memory and are cleared on lock.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="krisis-btn !min-h-[38px]"
          >
            Close
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3 border border-[var(--line)] bg-[var(--bg)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-lg font-bold">Telegram Bot API</h3>
              <span className="rounded bg-[var(--sheet)] px-2 py-0.5 text-xs font-semibold">
                Env:{" "}
                {serverStatus?.telegramEnvConfigured ? "Configured" : "Not set"}
              </span>
            </div>

            <label className="block text-xs font-bold">
              Bot Token (optional override)
              <input
                type="password"
                value={config.telegramBotToken ?? ""}
                onChange={(e) =>
                  onChangeConfig({ ...config, telegramBotToken: e.target.value })
                }
                placeholder="123456:ABC-DEF..."
                className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--sheet)] px-2.5 py-2 text-xs font-normal"
              />
            </label>

            <label className="block text-xs font-bold">
              Coordinator Chat ID
              <input
                type="text"
                value={config.telegramChatId ?? ""}
                onChange={(e) =>
                  onChangeConfig({ ...config, telegramChatId: e.target.value })
                }
                placeholder="-1001234567890"
                className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--sheet)] px-2.5 py-2 text-xs font-normal"
              />
            </label>

            <button
              type="button"
              disabled={isTesting}
              onClick={() => onTestChannel("telegram")}
              className="krisis-btn w-full justify-center"
            >
              {isTesting ? "Testing..." : "Test Telegram"}
            </button>
          </div>

          <div className="space-y-3 border border-[var(--line)] bg-[var(--bg)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-lg font-bold">WhatsApp Cloud API</h3>
              <span className="rounded bg-[var(--sheet)] px-2 py-0.5 text-xs font-semibold">
                Env:{" "}
                {serverStatus?.whatsappEnvConfigured ? "Configured" : "Not set"}
              </span>
            </div>

            <label className="block text-xs font-bold">
              Access Token (optional override)
              <input
                type="password"
                value={config.whatsappAccessToken ?? ""}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    whatsappAccessToken: e.target.value,
                  })
                }
                placeholder="EAAG..."
                className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--sheet)] px-2.5 py-2 text-xs font-normal"
              />
            </label>

            <label className="block text-xs font-bold">
              Phone Number ID
              <input
                type="text"
                value={config.whatsappPhoneNumberId ?? ""}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    whatsappPhoneNumberId: e.target.value,
                  })
                }
                placeholder="109876543210"
                className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--sheet)] px-2.5 py-2 text-xs font-normal"
              />
            </label>

            <label className="block text-xs font-bold">
              Coordinator WhatsApp Number
              <input
                type="text"
                value={config.whatsappRecipientNumber ?? ""}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    whatsappRecipientNumber: e.target.value,
                  })
                }
                placeholder="919876543210"
                className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--sheet)] px-2.5 py-2 text-xs font-normal"
              />
            </label>

            <button
              type="button"
              disabled={isTesting}
              onClick={() => onTestChannel("whatsapp")}
              className="krisis-btn w-full justify-center"
            >
              {isTesting ? "Testing..." : "Test WhatsApp"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={isTesting}
            onClick={() => onTestChannel("both")}
            className="krisis-btn krisis-btn-go"
          >
            Test Both Channels
          </button>
        </div>

        {testResults.length > 0 && (
          <div role="status" className="mt-4 space-y-2">
            {testResults.map((res) => (
              <div
                key={res.channel}
                className="rounded border border-[var(--ml)] bg-[var(--mark)] p-2.5 text-xs"
              >
                <strong className="uppercase">{res.channel}:</strong>{" "}
                {res.detail}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
