import data from "@/data/statuslines.json";

/** A piece of colored text: the text, its color, 1 when it is bold, and its background. */
export type Piece = [
  text: string,
  color: string,
  bold?: number,
  background?: string | null,
];

/** A drawing. Each frame lists the rows it shows. */
export interface View {
  columns: number;
  interval: number;
  rows: Piece[][];
  frames: number[][];
}

export interface Look {
  slug: string;
  name: string;
  summary: string;
  agents: string[];
  dancer: boolean;
  view: View;
  code: { file: string; text: string }[];
}

/** Written by scripts/sync-statuslines.mjs. */
export const looks = data.looks as unknown as Look[];
export const repoUrl = `https://github.com/${data.repo}`;
export const galleryPath = "/tools/agent-terminal-statuslines";
export const galleryTitle = "Terminal agent status lines";

export const lookUrl = (look: Look) =>
  `${repoUrl}/tree/main/looks/${look.slug}`;
export const imageUrl = (look: Look, file: string) =>
  `/images/tools/agent-terminal-statuslines/${look.slug}/${file}`;
export const getLook = (slug: string) =>
  looks.find((look) => look.slug === slug);
/** The font is linked by the pages that use it, so other pages do not load it. */
export const fontCss = "/fonts/statuslines/statuslines.css";

export const terminalProps = (look: Look) => ({
  label: `${look.name} status line with the input of ${look.agents[0]}`,
  view: look.view,
  dancer: look.dancer
    ? `/images/tools/agent-terminal-statuslines/${look.slug}`
    : undefined,
});

/** Half a row holds 66 columns of 14px text. */
export const needsFullRow = (look: Look) =>
  look.view.rows.some(
    (row) => [...row.map(([text]) => text).join("")].length > 66,
  );
