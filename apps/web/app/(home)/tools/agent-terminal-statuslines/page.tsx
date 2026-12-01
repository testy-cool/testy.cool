import Link from "next/link";
import { cn } from "@repo/shadverse/lib/utils";
import { Card, CardContent } from "@repo/shadverse/components/card";
import { SitePageHeader } from "@/components/site";
import { CopyLinkButton } from "@/components/tools/statuslines/CopyLinkButton";
import { Terminal } from "@/components/tools/statuslines/Terminal";
import {
  fontCss,
  galleryPath,
  galleryTitle,
  lookUrl,
  looks,
  needsFullRow,
  repoUrl,
  terminalProps,
} from "@/lib/statuslines";
import { createMetadata } from "@/lib/metadata";

const description =
  "Thirteen status lines for Claude Code and Pi, each with a picture and its code. Copy a link, give it to your agent and keep the layout with your own data.";

export const metadata = createMetadata({
  title: galleryTitle,
  description,
  path: galleryPath,
  image: "/images/tools/agent-terminal-statuslines/share.png",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: galleryTitle,
  description,
  url: `https://testy.cool${galleryPath}`,
  itemListElement: looks.map((look, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: look.name,
    url: `https://testy.cool${galleryPath}/${look.slug}`,
  })),
};

export default function StatusLinesPage() {
  return (
    <>
      <link rel="stylesheet" href={fontCss} precedence="default" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SitePageHeader
        title={galleryTitle}
        description="Copy the layout, connect your own data."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: galleryTitle },
        ]}
      >
        <a
          href={repoUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-fd-primary hover:underline"
        >
          GitHub repository
        </a>
      </SitePageHeader>
      <section className="container px-4 py-8 lg:px-6 lg:py-12">
        <ul className="grid gap-x-4 gap-y-6 xl:grid-cols-2">
          {looks.map((look) => (
            <li
              key={look.slug}
              className={cn(
                "flex min-w-0 flex-col",
                needsFullRow(look) && "xl:col-span-2",
              )}
            >
              <Card className="grow justify-end gap-0 overflow-hidden rounded-xl border-fd-border bg-[#0d0d0f] py-0 shadow-none">
                <CardContent className="px-0">
                  <Link
                    href={`${galleryPath}/${look.slug}`}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="block"
                  >
                    <Terminal {...terminalProps(look)} />
                  </Link>
                </CardContent>
              </Card>
              <div className="mt-1 flex items-center gap-2 text-sm">
                <h2 className="font-medium text-fd-foreground">
                  <Link
                    href={`${galleryPath}/${look.slug}`}
                    className="hover:text-fd-primary"
                  >
                    {look.name}
                  </Link>
                </h2>
                <span className="text-fd-muted-foreground">
                  {look.agents.join(", ")}
                </span>
                <div className="ml-auto text-fd-muted-foreground">
                  <CopyLinkButton url={lookUrl(look)} name={look.name} quiet />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
