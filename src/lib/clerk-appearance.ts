// Matches the dashboard's .theme-warm tokens; overrides the global dark baseTheme.
export const clerkLight = {
  variables: {
    colorBackground: "#ffffff",
    colorText: "#141414",
    colorTextSecondary: "#555555",
    colorPrimary: "#141414",
    colorTextOnPrimaryBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#141414",
    colorNeutral: "#141414",
    colorDanger: "#b71c1c",
    colorSuccess: "#2e7d32",
    borderRadius: "0.375rem",
    fontFamily: "var(--font-plex-sans), system-ui, sans-serif",
  },
  elements: {
    cardBox: { boxShadow: "none", border: "1px solid #e2e2e2" },
    card: { boxShadow: "none" },
    formButtonPrimary: { backgroundImage: "none", boxShadow: "none" },
  },
};
