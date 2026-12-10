// Inspeção de metadados sem dependências (JPEG, WebP, PNG). Usada pelo verificador
// para garantir que nenhuma imagem pública carregue EXIF, XMP, IPTC, ICC ou GPS.
export function metadadosDaImagem(buf) {
  const achados = [];
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let o = 2;
    while (o + 4 < buf.length && buf[o] === 0xff) {
      const m = buf[o + 1];
      if (m === 0xda || m === 0xd9) break;
      const len = buf.readUInt16BE(o + 2);
      const ini = buf.toString('latin1', o + 4, o + 4 + 30);
      if (m === 0xe1 && ini.startsWith('Exif')) achados.push('EXIF');
      else if (m === 0xe1 && ini.startsWith('http://ns.adobe.com/xap')) achados.push('XMP');
      else if (m === 0xed) achados.push('IPTC');
      else if (m === 0xe2 && ini.startsWith('ICC_PROFILE')) achados.push('ICC');
      else if (m === 0xfe) achados.push('COMENTARIO');
      o += 2 + len;
    }
    return { formato: 'jpeg', achados };
  }
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') {
    let o = 12;
    while (o + 8 <= buf.length) {
      const id = buf.toString('latin1', o, o + 4);
      const tam = buf.readUInt32LE(o + 4);
      if (id === 'EXIF') achados.push('EXIF');
      if (id === 'XMP ') achados.push('XMP');
      if (id === 'ICCP') achados.push('ICC');
      o += 8 + tam + (tam & 1);
    }
    return { formato: 'webp', achados };
  }
  if (buf.readUInt32BE(0) === 0x89504e47) {
    let o = 8;
    while (o + 8 <= buf.length) {
      const tam = buf.readUInt32BE(o);
      const tipo = buf.toString('latin1', o + 4, o + 8);
      if (tipo === 'eXIf') achados.push('EXIF');
      if (tipo === 'iCCP') achados.push('ICC');
      if (['tEXt', 'iTXt', 'zTXt'].includes(tipo)) achados.push(`TEXTO(${tipo})`);
      o += 12 + tam;
    }
    return { formato: 'png', achados };
  }
  return { formato: 'desconhecido', achados };
}
