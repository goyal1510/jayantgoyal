import { stringify } from "yaml";

function tokenize(command: string): string[] {
  const tokens: string[] = [];
  let value = "",
    quote = "",
    started = false;
  for (let i = 0; i < command.length; i++) {
    const char = command[i]!;
    if (char === "\\" && quote !== "'") {
      const next = command[++i];
      if (next === undefined) throw new Error("Incomplete escape.");
      if (next !== "\n") {
        value += next;
        started = true;
      }
    } else if (quote) {
      if (quote === '"' && /[`$]/.test(char))
        throw new Error("Use literal values without shell expansion.");
      if (char === quote) quote = "";
      else value += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      started = true;
    } else if (/\s/.test(char)) {
      if (started) {
        tokens.push(value);
        value = "";
        started = false;
      }
    } else {
      if (/[;|&<>`$]/.test(char))
        throw new Error(
          "Use a literal docker run command without shell operators or expansion.",
        );
      value += char;
      started = true;
    }
  }
  if (quote) throw new Error("Unclosed quote.");
  if (started) tokens.push(value);
  return tokens;
}
/** Converts supported literal Docker flags; unsupported flags fail instead of disappearing. */
export function dockerRunToCompose(input: string): string {
  const tokens = tokenize(input);
  if (tokens[0] !== "docker" || tokens[1] !== "run")
    throw new Error("Start with docker run.");
  const service: Record<string, unknown> = {};
  const lists: Record<string, string[]> = {
    ports: [],
    volumes: [],
    environment: [],
  };
  const listFlags: Record<string, string> = {
    "-p": "ports",
    "--publish": "ports",
    "-v": "volumes",
    "--volume": "volumes",
    "-e": "environment",
    "--env": "environment",
  };
  const fields: Record<string, string> = {
    "--name": "container_name",
    "--restart": "restart",
    "-w": "working_dir",
    "--workdir": "working_dir",
    "-u": "user",
    "--user": "user",
    "--entrypoint": "entrypoint",
    "--network": "network_mode",
  };
  let i = 2;
  for (; i < tokens.length; i++) {
    const raw = tokens[i]!;
    if (!raw.startsWith("-")) break;
    if (raw === "--") {
      i++;
      break;
    }
    if (["-d", "--detach", "--rm"].includes(raw)) continue;
    if (raw === "-i" || raw === "--interactive") {
      service.stdin_open = true;
      continue;
    }
    if (raw === "-t" || raw === "--tty") {
      service.tty = true;
      continue;
    }
    if (raw === "-it" || raw === "-ti") {
      service.stdin_open = true;
      service.tty = true;
      continue;
    }
    const equal = raw.indexOf("=");
    const flag = equal >= 0 ? raw.slice(0, equal) : raw;
    if (!listFlags[flag] && !fields[flag])
      throw new Error(`Unsupported Docker flag: ${flag}`);
    const value = equal >= 0 ? raw.slice(equal + 1) : tokens[++i];
    if (!value) throw new Error(`Missing value for ${flag}.`);
    if (listFlags[flag]) lists[listFlags[flag]!]!.push(value);
    else service[fields[flag]!] = value;
  }
  if (!tokens[i]) throw new Error("Include the container image.");
  service.image = tokens[i];
  if (tokens.length > i + 1) service.command = tokens.slice(i + 1);
  for (const [key, values] of Object.entries(lists))
    if (values.length) service[key] = values;
  return stringify({ services: { app: service } });
}
