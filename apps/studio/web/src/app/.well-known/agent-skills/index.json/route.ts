import crypto from "crypto"

import { NextResponse } from "next/server"

import { PORTFOLIO_URL } from "@/lib/platform/urls"
import { SITE_URL } from "@/lib/seo/config"
import { allTools } from "@/lib/tools/tools"

export async function GET() {
  const skills = [
    {
      name: "developer-tools",
      type: "tool",
      description: `${allTools.length} developer utilities for generation, conversion, formatting, validation, and inspection`,
      url: `${SITE_URL}/tools`,
      digest: "",
    },
    {
      name: "portfolio",
      type: "content",
      description:
        "Full-stack developer portfolio with projects, skills, experience, and certifications",
      url: PORTFOLIO_URL,
      digest: "",
    },
  ]

  for (const skill of skills) {
    skill.digest = crypto
      .createHash("sha256")
      .update(JSON.stringify({ name: skill.name, url: skill.url }))
      .digest("hex")
  }

  return NextResponse.json({
    $schema: "https://agentskills.io/schema/v0.2.0",
    skills,
  })
}
