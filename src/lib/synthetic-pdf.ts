import { createRequire } from 'node:module'
import { join } from 'node:path'

export async function validatePdf(bytes: Buffer) {
  if (bytes.length > 5242880 || bytes.length < 40 ||
      bytes.subarray(0, 5).toString() !== '%PDF-' || !bytes.subarray(-1024).includes(Buffer.from('%%EOF'))) {
    throw Error('INVALID_PDF')
  }
  // PDF.js must use its Node distribution and native worker resolution even in a Next standalone build.
  const require = createRequire(join(process.cwd(), 'package.json'))
  const directory = join(process.cwd(), 'node_modules', 'pdfjs-dist', 'legacy', 'build')
  const pdfjs = require(join(directory, 'pdf.mjs')) as typeof import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = join(directory, 'pdf.worker.mjs')
  const task = pdfjs.getDocument({
    data: new Uint8Array(bytes), enableXfa: false, disableFontFace: true, useSystemFonts: false, verbosity: 0,
  })
  try {
    const pdf = await task.promise
    if (pdf.numPages < 1 || pdf.numPages > 50 || await pdf.getJSActions() ||
        Object.keys(await pdf.getAttachments() ?? {}).length) throw Error('UNSAFE_PDF')
    for (let index = 1; index <= pdf.numPages; index++) {
      const page = await pdf.getPage(index)
      if ((await page.getAnnotations()).some(annotation =>
        ['JavaScript', 'Launch', 'RichMedia'].includes(annotation.action || annotation.subtype))) throw Error('UNSAFE_PDF')
    }
    return pdf.numPages
  } finally { await task.destroy() }
}
