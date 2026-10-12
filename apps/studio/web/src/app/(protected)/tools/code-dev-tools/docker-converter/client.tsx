"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { dockerRunToCompose } from "@/lib/tools/docker-compose";
export default function Converter() { return <TextWorkbench inputLabel="Docker run command" outputLabel="Compose YAML" transform={dockerRunToCompose} description="Supports ports, volumes, environment, name, restart, user, workdir, entrypoint, network, interactive and tty flags. Unsupported flags are reported. Detached/auto-remove flags do not change service configuration." />; }
