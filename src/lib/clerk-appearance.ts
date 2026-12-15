// Matches the dashboard's .theme-warm tokens; overrides the global dark baseTheme.
export const clerkLight = {
  variables: {
    colorBackground: "#ffffff",
    colorForeground: "#141414",
    colorMutedForeground: "#555555",
    colorPrimary: "#141414",
    colorPrimaryForeground: "#ffffff",
    colorInput: "#ffffff",
    colorInputForeground: "#141414",
    colorNeutral: "#141414",
    colorDanger: "#b71c1c",
    colorSuccess: "#2e7d32",
    borderRadius: "0.375rem",
    fontFamily: "var(--font-plex-sans), system-ui, sans-serif",
  },
  elements: {
    cardBox: { boxShadow: "none", border: "1px solid #e2e2e2" },
    card: { boxShadow: "none" },
    // The global dark baseTheme inverts monochrome provider logos.
    socialButtonsProviderIcon: { filter: "none" },
    providerIcon__apple: { filter: "none" },
    providerIcon__github: { filter: "none" },
    providerIcon__okx_wallet: { filter: "none" },
    providerIcon__vercel: { filter: "none" },
    formButtonPrimary: { backgroundImage: "none", boxShadow: "none" },
  },
};
