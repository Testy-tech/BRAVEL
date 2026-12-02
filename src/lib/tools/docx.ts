import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
export async function draftDocument(content: string, jurisdiction: string, sourceNote: string) {
  const lines = content.split("\n").map(line => {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    return new Paragraph(heading ? { text: heading[2], heading: heading[1].length === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2 } : { children: [new TextRun(line)] });
  });
  return Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph(`Jurisdiction: ${jurisdiction}`), new Paragraph(sourceNote), ...lines] }] }));
}
