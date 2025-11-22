export const logToTerminal = (message: string, data?: any) => {
  if (import.meta.env.DEV) {
    let safeData = data;
    if (data instanceof Error) {
      safeData = {
        message: data.message,
        stack: data.stack,
        name: data.name,
      };
    }

    fetch("/__log", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, data: safeData }),
    }).catch(() => {
      // Ignore errors if logging fails
    });
  }
};
