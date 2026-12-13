// A detached worker can outlive the terminal that launched it. Node emits
// stream errors asynchronously, outside the mail delivery try/catch.
export function guardWorkerLogs(...streams) {
  for (const stream of streams) {
    stream.on("error", (error) => {
      if (error.code !== "EPIPE") throw error;
    });
  }
}
