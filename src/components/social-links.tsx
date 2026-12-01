"use client"

import { Mail, Rss, Link2, ArrowUpRight, type LucideIcon } from "lucide-react"
import { SiX, SiInstagram, SiGithub } from "@icons-pack/react-simple-icons"
import type { StrapiSocialLink, SocialIcon } from "@/lib/strapi/types"

function LinkedInIcon({ size = 15 }: { size?: number | string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 382 382"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M347.445,0H34.555C15.471,0,0,15.471,0,34.555v312.889C0,366.529,15.471,382,34.555,382h312.889C366.529,382,382,366.529,382,347.444V34.555C382,15.471,366.529,0,347.445,0z M118.207,329.844c0,5.554-4.502,10.056-10.056,10.056H65.345c-5.554,0-10.056-4.502-10.056-10.056V150.403c0-5.554,4.502-10.056,10.056-10.056h42.806c5.554,0,10.056,4.502,10.056,10.056V329.844z M86.748,123.432c-22.459,0-40.666-18.207-40.666-40.666S64.289,42.1,86.748,42.1s40.666,18.207,40.666,40.666S109.208,123.432,86.748,123.432z M341.91,330.654c0,5.106-4.14,9.246-9.246,9.246H286.73c-5.106,0-9.246-4.14-9.246-9.246v-84.168c0-12.556,3.683-55.021-32.813-55.021c-28.309,0-34.051,29.066-35.204,42.11v97.079c0,5.106-4.139,9.246-9.246,9.246h-44.426c-5.106,0-9.246-4.14-9.246-9.246V149.593c0-5.106,4.14-9.246,9.246-9.246h44.426c5.106,0,9.246,4.14,9.246,9.246v15.655c10.497-15.753,26.097-27.912,59.312-27.912c73.552,0,73.131,68.716,73.131,106.472L341.91,330.654L341.91,330.654z" />
    </svg>
  )
}

const iconMap: Record<SocialIcon, LucideIcon> = {
  instagram: SiInstagram,
  linkedin: LinkedInIcon as LucideIcon,
  github: SiGithub,
  twitter: SiX,
  email: Mail,
  rss: Rss,
}

function pickIcon(link: StrapiSocialLink): LucideIcon {
  if (link.icon && iconMap[link.icon]) return iconMap[link.icon]
  const byName = link.name.toLowerCase() as SocialIcon
  if (iconMap[byName]) return iconMap[byName]
  return Link2
}

export function SocialLinks({ links }: { links: StrapiSocialLink[] }) {
  return (
    <div>
      {links.map((link, i) => {
        const Icon = pickIcon(link)
        return (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="social-link-row"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "12px 0",
              borderBottom:
                i < links.length - 1 ? "1px solid var(--hairline)" : "none",
              color: "inherit",
              textDecoration: "none",
              transition: "opacity 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.65")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
          >
            <div
              style={{ color: "var(--slate)", flexShrink: 0, display: "flex" }}
            >
              <Icon size={15} strokeWidth={1.75} />
            </div>
            <div style={{ flex: 1 }}>
              <span
                className="social-link-name"
                style={{
                  fontSize: "13px",
                  fontWeight: 400,
                  color: "var(--ink)",
                }}
              >
                {link.name}
              </span>
            </div>
            <div style={{ color: "var(--stone)", display: "flex" }}>
              <ArrowUpRight size={14} strokeWidth={1.5} />
            </div>
          </a>
        )
      })}
    </div>
  )
}
