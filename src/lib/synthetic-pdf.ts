import {createRequire} from 'node:module'
const require = createRequire(import.meta.url)

export async function validatePdf(bytes:Buffer){
 if(bytes.length>5242880||bytes.length<40||bytes.subarray(0,5).toString()!=='%PDF-'||!bytes.subarray(-1024).includes(Buffer.from('%%EOF')))throw Error('INVALID_PDF')
 // Parsing does not execute document scripts, render forms or fetch linked resources.
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc=require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');const task=pdfjs.getDocument({data:new Uint8Array(bytes),enableXfa:false,disableFontFace:true,useSystemFonts:false,verbosity:0})
 try{const pdf=await task.promise;if(pdf.numPages<1||pdf.numPages>50||await pdf.getJSActions()||Object.keys(await pdf.getAttachments()||{}).length)throw Error('UNSAFE_PDF');for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);if((await page.getAnnotations()).some(a=>['JavaScript','Launch','RichMedia'].includes(a.action||a.subtype)))throw Error('UNSAFE_PDF')}return pdf.numPages}finally{await task.destroy()}
}
