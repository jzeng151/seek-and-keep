import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { readResume } from '../../src/lib/logic/readResume'

function wordFile(xml: string) {
  const bytes = zipSync({ 'word/document.xml': strToU8(xml) })
  return new File([bytes], 'Résumé.docx')
}

it('extracts list paragraphs across Word runs without reading deleted text', async () => {
  const file = wordFile(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    <w:p><w:r><w:t>Shift lead</w:t></w:r></w:p>
    <w:p><w:pPr><w:numPr><w:numId w:val="2"/></w:numPr></w:pPr><w:r><w:t>Trained </w:t></w:r><w:r><w:t>staff &amp; interns.</w:t></w:r></w:p>
    <w:del><w:p><w:r><w:t>Removed</w:t></w:r></w:p></w:del>
    <w:p><w:pPr><w:pStyle w:val="ListBullet"/></w:pPr><w:r><w:t>Closed tills.</w:t></w:r></w:p>
  </w:body></w:document>`)
  await expect(readResume(file)).resolves.toBe('Shift lead\n• Trained staff & interns.\n• Closed tills.')
})

it('rejects unreadable documents and offers a manual alternative', async () => {
  await expect(readResume(wordFile('not xml'))).rejects.toThrow(/paste the text/)
  await expect(readResume(new File(['plain text'], 'resume.txt'))).rejects.toThrow(/PDF or DOCX/)
})
