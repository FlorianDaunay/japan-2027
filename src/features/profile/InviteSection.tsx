import { useState } from "react";
import { inviteLink, isPlausibleToken } from "@/core/access";
import { useT } from "@/i18n";
import { webAppUrl } from "@/store/access";

/**
 * Builds the private link that gives an iPhone access to the web app. The token is typed here
 * and never stored: it only ends up in the link you send.
 */
export function InviteSection() {
  const t = useT();
  const [token, setToken] = useState("");
  const [copied, setCopied] = useState(false);
  if (!webAppUrl) return null;

  const clean = token.trim();
  const valid = isPlausibleToken(clean);
  const link = valid ? inviteLink(webAppUrl, clean) : "";

  return (
    <section>
      <h2 className="section-title">{t("invite.title")}</h2>
      <div className="card space-y-3 p-4">
        <p className="text-sm text-text-secondary">{t("invite.body")}</p>
        <input
          className="input font-mono text-sm"
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          placeholder={t("invite.token")}
          aria-label={t("invite.token")}
          value={token}
          onChange={(e) => {
            setToken(e.target.value);
            setCopied(false);
          }}
        />
        {clean && !valid && <p className="text-sm text-danger">{t("invite.invalid")}</p>}
        {valid && (
          <div className="flex gap-2">
            <button
              className="btn-primary flex-1 text-sm"
              onClick={() =>
                navigator.clipboard?.writeText(link).then(
                  () => setCopied(true),
                  () => setCopied(false)
                )
              }
            >
              {copied ? t("invite.copied") : t("invite.copy")}
            </button>
            {"share" in navigator && (
              <button className="btn-ghost flex-1 text-sm" onClick={() => navigator.share({ url: link }).catch(() => undefined)}>
                {t("invite.share")}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
