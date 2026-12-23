import { emitKeypressEvents } from "node:readline";
import { hashAdminPassword } from "../src/services/auth/adminCredentials.js";

if (!process.stdin.isTTY || !process.stdin.setRawMode) {
  console.error("Run this command in an interactive terminal to enter the password securely.");
  process.exitCode = 1;
} else {
  const readHiddenPassword = (prompt) =>
    new Promise((resolve, reject) => {
      const input = process.stdin;
      emitKeypressEvents(input);
      input.setRawMode(true);
      input.resume();
      process.stdout.write(prompt);
      let value = "";

      const cleanup = () => {
        input.removeListener("keypress", onKeypress);
        input.setRawMode(false);
        input.pause();
        process.stdout.write("\n");
      };

      const onKeypress = (character, key) => {
        if (key.ctrl && key.name === "c") {
          cleanup();
          reject(new Error("Password hashing cancelled."));
        } else if (key.name === "return") {
          cleanup();
          resolve(value);
        } else if (key.name === "backspace") {
          value = value.slice(0, -1);
        } else if (!key.ctrl && !key.meta) {
          value += character;
        }
      };

      input.on("keypress", onKeypress);
    });

  try {
    const password = await readHiddenPassword("Admin password (minimum 12 characters): ");
    if (password.length < 12 || password.length > 256) {
      throw new Error("The password must contain between 12 and 256 characters.");
    }

    const confirmation = await readHiddenPassword("Confirm admin password: ");
    if (password !== confirmation) throw new Error("The passwords do not match.");
    console.log(await hashAdminPassword(password));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
