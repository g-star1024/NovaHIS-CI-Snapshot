export function downloadReportCsv(blob: Blob, filename: string) {
  if (!(blob instanceof Blob) || !blob.size || blob.type.split(';')[0].trim() !== 'text/csv') {
    throw new Error('未收到有效的 CSV 文件，请重试')
  }
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  try { link.click() }
  finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
}
