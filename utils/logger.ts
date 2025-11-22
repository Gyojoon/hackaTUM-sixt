export const logToTerminal = (message: string, data?: any) => {
  if (import.meta.env.DEV) {
    fetch("/__log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, data }),
    }).catch(() => {
      // Ignore errors if logging fails
    });
  }
};
