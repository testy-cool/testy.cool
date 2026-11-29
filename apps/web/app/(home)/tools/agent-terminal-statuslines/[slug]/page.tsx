import { notFound } from "next/navigation";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { highlight } from "fumadocs-core/highlight";
import { Button } from "@repo/shadverse/components/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/shadverse/components/tabs";
import { SitePageHeader, TagPill } from "@/components/site";
import { CopyLinkButton } from "@/components/tools/statuslines/CopyLinkButton";
import { Terminal } from "@/components/tools/statuslines/Terminal";
import {
  fontCss,
  galleryPath,
  galleryTitle,
  getLook,
  imageUrl,
  lookUrl,
  looks,
  terminalProps,
} from "@/lib/statuslines";
import { createMetadata } from "@/lib/metadata";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return looks.map((look) => ({ slug: look.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const look = getLook((await params).slug);
  if (!look) return {};
  return createMetadata({
    title: `${look.name} status line`,
    description: look.summary,
    path: `${galleryPath}/${look.slug}`,
    image: imageUrl(look, "share.png"),
  });
}

export default async function LookPage({ params }: PageProps) {
  const look = getLook((await params).slug);
  if (!look) notFound();

  const files = await Promise.all(
    look.code.map(async ({ file, text }) => ({
      file,
      block: await highlight(text, {
        lang: file.endsWith(".ts") ? "ts" : "js",
        components: {
          pre: (props) => (
            <CodeBlock title={file}>
              <Pre {...props} />
            </CodeBlock>
          ),
        },
      }),
    })),
  );

  return (
    <>
      <link rel="stylesheet" href={fontCss} precedence="default" />
      <SitePageHeader
        title={look.name}
        description={look.summary}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Tools", href: "/tools" },
          { label: galleryTitle, href: galleryPath },
          { label: look.name },
        ]}
      >
        <div className="flex flex-wrap items-center gap-3">
          <TagPill>{look.agents.join(", ")}</TagPill>
          <CopyLinkButton url={lookUrl(look)} name={look.name} />
          <Button asChild variant="link">
            <a href={lookUrl(look)} target="_blank" rel="noreferrer">
              View on GitHub
            </a>
          </Button>
        </div>
      </SitePageHeader>
      <section className="container space-y-8 px-4 py-8 lg:px-6 lg:py-12">
        <div className="overflow-hidden rounded-xl border border-fd-border bg-[#0d0d0f]">
          <Terminal {...terminalProps(look)} />
        </div>
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-fd-foreground md:text-3xl">
            Code
          </h2>
          <p className="mt-2 text-base text-fd-foreground/72">
            {look.agents.includes("Claude Code")
              ? "The values in CUSTOM are made up. Give the link to your agent, and ask it to put your own data in their place."
              : "Give the link to your agent, and ask it to connect the drawing to your own data."}
          </p>
          {files.length === 1 ? (
            files[0]!.block
          ) : (
            <Tabs defaultValue={files[0]!.file} className="mt-4">
              <TabsList>
                {files.map(({ file }) => (
                  <TabsTrigger key={file} value={file}>
                    {file}
                  </TabsTrigger>
                ))}
              </TabsList>
              {files.map(({ file, block }) => (
                <TabsContent key={file} value={file}>
                  {block}
                </TabsContent>
              ))}
            </Tabs>
          )}
        </div>
      </section>
    </>
  );
}
