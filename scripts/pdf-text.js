// PDF에서 쪽마다 글자를 뽑아 JSON으로 저장해요 (macOS에 들어 있는 PDFKit을 써요).
//   osascript -l JavaScript scripts/pdf-text.js 약관.pdf 결과.json
ObjC.import('Quartz');
function run([src, out]) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(src));
  if (!doc || doc.isNil()) return 'PDF를 열지 못했어요';
  const pages = [];
  for (let i = 0; i < doc.pageCount; i++) pages.push(ObjC.unwrap(doc.pageAtIndex(i).string) || '');
  $(JSON.stringify(pages)).writeToFileAtomicallyEncodingError(out, true, $.NSUTF8StringEncoding, null);
  return `${pages.length}쪽, ${pages.join('').length}자`;
}
