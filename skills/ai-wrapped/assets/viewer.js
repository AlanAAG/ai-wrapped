'use strict';

const state = JSON.parse(document.getElementById('wrapped-state').textContent);
const es = state.lang === 'es';
const t = (english, spanish) => es ? spanish : english;
const number = new Intl.NumberFormat(es ? 'es' : 'en');
const n = value => number.format(value);
const byId = id => document.getElementById(id);
const titleCase = text => text.slice(0, 1).toUpperCase() + text.slice(1);
const labels = {codex: 'Codex', claude: 'Claude Code', chatgpt: 'ChatGPT'};
const themeLabels = {
  debug: t('Debugging', 'Depuración'), design: t('Design', 'Diseño'), research: t('Research', 'Investigación'),
  shipping: t('Shipping', 'Publicación'), building: t('Building', 'Construcción'),
  business: t('Business', 'Negocios'), automating: t('Automation', 'Automatización'), writing: t('Writing', 'Escritura'),
};
const habitLabels = {
  retry: t('Try again', 'Otra vez'), quick: t('Quick question', 'Pregunta rápida'),
  thanks: t('Thanks', 'Gracias'), please: t('Please', 'Por favor'),
};

function top(entries) {
  return Object.entries(entries).sort(([, a], [, b]) => b - a);
}

function buildCards(s) {
  const cards = [];
  const add = (id, tag, title, metric, detail, joke, art, extra = {}) =>
    cards.push({id, tag, title, metric, detail, joke, art, ...extra});
  const sources = top(s.agents).map(([key]) => labels[key]);
  const locale = es ? 'es' : 'en';
  const month = index => titleCase(new Intl.DateTimeFormat(locale, {month: 'long', timeZone: 'UTC'})
    .format(new Date(Date.UTC(2000, index, 1))));
  const weekday = index => titleCase(new Intl.DateTimeFormat(locale, {weekday: 'long', timeZone: 'UTC'})
    .format(new Date(Date.UTC(2000, 0, 3 + index))));
  const peak = values => values.indexOf(Math.max(...values));
  const peakHour = peak(s.hours);
  const hour = `${String(peakHour).padStart(2, '0')}:00`;
  const night = s.hours.slice(0, 5).reduce((sum, count) => sum + count, 0);
  const themeRanks = top(s.themes).slice(0, 3);
  const [mainTheme, themeCount] = themeRanks[0] || [];
  const [habit, habitCount] = top(s.habits)[0] || [];
  add('cover', t('YEAR IN REVIEW', 'RESUMEN ANUAL'), t('My year with AI', 'Mi año con la IA'), String(s.year),
    sources.join(' + '), t('The receipts are in.', 'Aquí están los recibos.'), 'orbit');
  add('volume', t('THE NUMBERS', 'LOS NÚMEROS'), t('One more message', 'Un mensaje más'), n(s.total),
    t(`text messages across ${n(s.sessions)} sessions`, `mensajes de texto en ${n(s.sessions)} sesiones`),
    t(`Your busiest day alone had ${n(s.busiestDay)}.`, `Solo en tu día más intenso mandaste ${n(s.busiestDay)}.`), 'stack');
  if (s.total >= 5) {
    add('hours', t('PEAK HOUR', 'HORA PICO'), t('Clocked in', 'Hora de fichar'), hour,
      t(`${n(s.hours[peakHour])} messages during your busiest hour`, `${n(s.hours[peakHour])} mensajes en tu hora más activa`),
      night ? t(`${n(night)} arrived between midnight and 05:00.`, `${n(night)} llegaron entre medianoche y las 05:00.`)
        : t(`${weekday(peak(s.weekdays))} was your most active weekday.`, `${weekday(peak(s.weekdays))} fue tu día más activo de la semana.`),
      'bars', {values: s.hours});
    add('season', t('PEAK MONTH', 'MES MÁS ACTIVO'), t('It was a whole era', 'Tu era más intensa'), month(peak(s.months)),
      t(`${n(Math.max(...s.months))} messages in your busiest month`, `${n(Math.max(...s.months))} mensajes en tu mes más activo`),
      t(`${n(s.activeDays)} active days. Your best streak was ${n(s.streak)}.`, `${n(s.activeDays)} días de uso. Tu mejor racha fue de ${n(s.streak)}.`),
      'bars', {values: s.months});
  }
  if (themeCount) {
    const runners = themeRanks.slice(1).map(([key, count]) => `${themeLabels[key]} · ${n(count)}`);
    add('themes', t('YOUR TOP TOPICS', 'TUS TEMAS MÁS COMUNES'), t('On heavy rotation', 'Tu tema en repeat'),
      themeLabels[mainTheme], t(`${n(themeCount)} messages matched this topic`, `${n(themeCount)} mensajes coincidieron con este tema`),
      runners.length ? runners.join('  /  ') : t('The only recurring theme detected.', 'Fue el tema que detectamos en tus mensajes.'),
      'ranking', {values: themeRanks.map(([, count]) => count)});
  }
  if (s.pitchMessages) {
    add('pitches', t('THE PITCH ROOM', 'LA SALA DE PITCHES'), t('Hear me out…', 'Tengo una idea…'), n(s.pitchMessages),
      t(`pitch-like messages across ${n(s.pitchSessions)} sessions`, `mensajes con señales de pitch en ${n(s.pitchSessions)} sesiones`),
      t('Some of those ideas definitely had a deck.', 'Seguro alguna de esas ideas ya tenía deck.'), 'stack');
  }
  if (s.oddQuestion) {
    const moments = {
      hypothetical: [t('What if…?', '¿Y si…?'), t('The hypothetical that opened a new tab.', 'La hipótesis que abrió otra pestaña.')],
      confession: [t('Confession', 'Confesión'), t('It started with a disclaimer.', 'Empezó con un «igual suena raro».')],
      unexpected: [t('Plot twist', 'Giro de trama'), t('A question with an unexpected subject.', 'Una pregunta que se salió del guion.')],
    };
    const [label, detail] = moments[s.oddQuestion];
    add('odd', t('THE WILDCARD', 'LA PREGUNTA MÁS RANDOM'), t('Wait, what?', 'A ver, ¿qué?'), label, detail,
      t('Selected by words associated with unusual questions.', 'Elegida por señales de curiosidad o humor.'), 'orbit');
  }
  if (habitCount >= 2) {
    const jokes = {
      retry: t('The first draft was a warm-up.', 'El primer intento era de calentamiento.'),
      quick: t('“Quick” is between you and your browser tabs.', 'Lo de «rápida» queda entre tú y tus pestañas.'),
      thanks: t('Keeping it classy in case the robots remember.', 'Buena educación, por si los robots se acuerdan.'),
      please: t('Polite. Persistent. Probably still waiting on the build.', 'Amable. Insistente. Seguramente esperando el build.'),
    };
    add('habit', t('ON REPEAT', 'EN BUCLE'), habitLabels[habit], `×${n(habitCount)}`,
      t('messages matching this phrase or a variant', 'mensajes con esa frase o alguna variante'), jokes[habit], 'loop');
  }
  if (themeCount >= 3) {
    const personas = {
      debug: [t('Bug detective', 'Detective de bugs'), t('The plot twist was in the logs.', 'El giro de trama estaba en los logs.')],
      design: [t('Pixel lawyer', 'Abogado del píxel'), t('Yes, the spacing was evidence.', 'Sí, el espaciado era evidencia.')],
      research: [t('Tab collector', 'Coleccionista de pestañas'), t('One source is a starting point.', 'Una fuente es apenas el principio.')],
      shipping: [t('Release captain', 'Capitán del deploy'), t('Your favorite tense is “shipped”.', 'Tu verbo favorito es «publicar».')],
      business: [t('Serial pitcher', 'Pitcher en serie'), t('Step one: open another deck.', 'Paso uno: abrir otro deck.')],
      automating: [t('Workflow hacker', 'Fan de automatizar'), t('Doing it twice was one time too many.', 'Hacerlo dos veces ya era demasiado.')],
      writing: [t('Draft whisperer', 'Editor incansable'), t('It just needed one more pass.', 'Solo faltaba una última pasada.')],
      building: [t('Prototype machine', 'Fábrica de prototipos'), t('It started as a tiny project.', 'Empezó como un proyectito.')],
    };
    const [persona, joke] = personas[mainTheme];
    add('persona', t('YOUR AI ALTER EGO', 'TU ALTER EGO CON IA'), persona, themeLabels[mainTheme],
      t(`${n(themeCount)} messages matched this theme`, `${n(themeCount)} mensajes coincidieron con este tema`),
      joke, 'burst');
  }
  if (sources.length > 1) {
    const split = top(s.agents);
    const sourceCount = split[0][1];
    const percentage = Math.round(sourceCount / s.total * 100);
    const leaders = split.filter(([, count]) => count === sourceCount).map(([key]) => labels[key]);
    const tied = leaders.length > 1;
    add('split', t('THE LINEUP', 'EL EQUIPO'), tied ? t('Double feature', 'Función doble') : t('Most played', 'Tu más usado'),
      tied && split.length === 2 ? '50 / 50' : `${percentage}%`,
      tied ? t(`${n(sourceCount)} messages each with ${leaders.join(' + ')}`, `${n(sourceCount)} mensajes por agente entre ${leaders.join(' + ')}`)
        : t(`of your messages went to ${sources[0]}`, `de tus mensajes fueron para ${sources[0]}`),
      split.map(([key, value]) => `${labels[key]}  ${n(value)}`).join('  /  '), 'split', {ratio: sourceCount / s.total});
  }
  return cards;
}

const cards = state.cards || buildCards(state.stats);
const included = new Set(cards.map(card => card.id));
const canvas = byId('card');
const exportButtons = ['story-png', 'story-pack', 'feed-png', 'pdf', 'web', 'caption'];
let current = 0;
let busy = false;
let shareFile;
let shareIndex;
const supportsShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
const palettes = [
  ['#eff957', '#19170f', '#c9d231'], ['#202b23', '#fbf3de', '#accd8e'],
  ['#302657', '#fff2e4', '#ff9db1'], ['#ff9767', '#311b1c', '#d56746'],
  ['#202029', '#fff5d7', '#fd769c'], ['#c9b4ff', '#21183f', '#a98afb'],
  ['#252818', '#faf2de', '#eff957'], ['#afd0ff', '#161b3a', '#699be3'],
  ['#582325', '#ffedc5', '#f19a62'], ['#f7b7cb', '#442047', '#db80a1'],
];
const cardOrder = ['cover', 'volume', 'hours', 'season', 'habit', 'persona', 'split', 'themes', 'pitches', 'odd'];

function line(ctx, text, x, y, width, size, weight = 800, family = 'system-ui') {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillText(text, x, y, width);
}

function wrap(ctx, text, x, y, width, size, weight, lineHeight, family = 'system-ui') {
  ctx.font = `${weight} ${size}px ${family}`;
  let row = '';
  for (const word of text.split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (row && ctx.measureText(next).width > width) {
      ctx.fillText(row, x, y, width);
      y += lineHeight;
      row = word;
    } else row = next;
  }
  if (row) ctx.fillText(row, x, y, width);
}

function drawArt(ctx, card, center, height, ink, accent) {
  ctx.save();
  ctx.translate(540, center);
  ctx.scale(height / 600, height / 600);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 8;
  if (card.art === 'orbit' || card.art === 'loop') {
    const orbit = card.art === 'orbit';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 365, 137 + i * 10, i * Math.PI / 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    if (orbit) {
      ctx.translate(0, 16);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-15, -131, 30, 115);
      }
    } else {
      ctx.rotate(-.35);
      line(ctx, '↻', -118, 90, 236, 230);
    }
  } else if (card.art === 'bars') {
    const max = Math.max(...card.values);
    const width = 1070 / card.values.length;
    card.values.forEach((value, i) => {
      const bar = value / max * 350;
      ctx.fillStyle = value === max ? ink : accent;
      ctx.fillRect(-535 + i * width + 3, 235 - bar, width - 6, Math.max(6, bar));
    });
    ctx.fillRect(-532, 255, 1064, 3);
  } else if (card.art === 'ranking') {
    card.values.forEach((value, i) => {
      ctx.fillStyle = i === 0 ? ink : accent;
      ctx.fillRect(-499, 125 * (i - (card.values.length - 1) / 2) - 36, value / card.values[0] * 998, 72);
    });
  } else if (card.art === 'split') {
    ctx.lineWidth = 80;
    ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.arc(0, 0, 220, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * card.ratio); ctx.stroke();
  } else if (card.art === 'stack') {
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(i * 41 - 102, i * 33 - 82);
      ctx.rotate(i * .095 - .33);
      ctx.strokeStyle = i === 5 ? ink : accent;
      ctx.strokeRect(-292, -182, 584, 364);
      ctx.restore();
    }
  } else {
    for (let i = 0; i < 32; i++) {
      ctx.rotate(Math.PI / 16);
      ctx.fillStyle = i % 4 === 0 ? ink : accent;
      ctx.fillRect(-6, i % 4 ? -270 : -306, 12, i % 4 ? 137 : 210);
    }
  }
  ctx.restore();
}

function render(target, card, index, height = 1920) {
  target.width = 1080;
  target.height = height;
  const ctx = target.getContext('2d');
  const [background, ink, accent] = palettes[cardOrder.indexOf(card.id)];
  const story = height === 1920;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, height);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, 155); ctx.lineTo(1000, 155); ctx.stroke();
  line(ctx, '✳ AI WRAPPED', 80, 132, 575, 37, 900, 'monospace');
  ctx.textAlign = 'right';
  line(ctx, `${state.year || state.stats.year}  /  ${String(index + 1).padStart(2, '0')}`, 1000, 132, 350, 35, 800, 'monospace');
  ctx.textAlign = 'left';
  line(ctx, card.tag, 80, story ? 245 : 232, 920, 43, 730, 'monospace');
  line(ctx, card.title, 80, story ? 380 : 320, 920, story ? 104 : 88);
  drawArt(ctx, card, story ? 750 : 560, story ? 500 : 345, ink, accent);
  line(ctx, card.metric, 73, story ? 1370 : 955, 934, /^[×0-9]/.test(card.metric) ? (story ? 254 : 187) : 143, 900);
  wrap(ctx, card.detail, 80, story ? 1492 : 1048, 920, 49, 690, 60);
  const footer = story ? 1690 : 1180;
  ctx.beginPath(); ctx.moveTo(80, footer); ctx.lineTo(1000, footer); ctx.stroke();
  wrap(ctx, card.joke, 80, footer + 58, 920, 40, 570, 47);
  if (state.demo) {
    line(ctx, t('SYNTHETIC DEMO', 'DEMO CON DATOS FICTICIOS'), 80, height - 26, 920, 22, 700, 'monospace');
  }
}

function selectedCards() {
  return cards.filter(card => included.has(card.id));
}

function update() {
  const card = cards[current];
  render(canvas, card, current);
  canvas.setAttribute('aria-label', `${card.title}. ${card.metric}. ${card.detail}. ${card.joke}`);
  byId('position').textContent = `${card.title} · ${current + 1}/${cards.length}`;
  byId('back').disabled = current === 0;
  byId('next').disabled = current === cards.length - 1;
  byId('include').checked = included.has(card.id);
  byId('include').disabled = busy;
  byId('steps').querySelectorAll('button').forEach((button, index) => {
    if (index === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (supportsShare && shareIndex !== current) {
    shareIndex = current;
    shareFile = undefined;
    const index = current;
    png(canvas).then(blob => {
      if (index !== current) return;
      const file = new File([blob], `ai-wrapped-${card.id}-story.png`, {type: 'image/png'});
      if (navigator.canShare({files: [file]})) shareFile = file;
      updateShare();
    }).catch(() => {});
  }
  updateShare();
  byId('export-title').textContent = t(`Export · ${included.size} selected`, `Exportar · ${included.size} seleccionadas`);
  for (const id of exportButtons) byId(id).disabled = busy || (id.endsWith('png') ? !included.has(card.id) : !included.size);
}

function updateShare() {
  const button = byId('share-story');
  button.textContent = shareFile ? t('Share Story', 'Compartir Story') : t('Download Story', 'Descargar Story');
  button.disabled = busy || !included.has(cards[current].id);
}

byId('share-story').addEventListener('click', async () => {
  if (busy || !included.has(cards[current].id)) return;
  if (!shareFile) {
    byId('story-png').click();
    return;
  }
  try {
    await navigator.share({files: [shareFile]});
  } catch (error) {
    if (error.name !== 'AbortError') {
      shareFile = undefined;
      updateShare();
      byId('status').textContent = t('Use Download Story PNG to share manually.', 'Usa Descargar Story PNG para compartir desde la galería.');
    }
  }
});

function go(index) {
  current = Math.max(0, Math.min(cards.length - 1, index));
  update();
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function makeCanvas(card, index, height) {
  const output = document.createElement('canvas');
  render(output, card, index, height);
  return output;
}

function png(canvasToSave) {
  return new Promise((resolve, reject) => canvasToSave.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error('Canvas export failed'));
  }, 'image/png'));
}

const crcTable = Uint32Array.from({length: 256}, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}

function zipRecord(length, words, doubleWords) {
  const view = new DataView(new ArrayBuffer(length));
  for (const [offset, value] of words) view.setUint16(offset, value, true);
  for (const [offset, value] of doubleWords) view.setUint32(offset, value, true);
  return view.buffer;
}

async function storyPack(selection) {
  // PNG is already compressed. Each ZIP entry uses the store method.
  const files = [], directory = [];
  const encoder = new TextEncoder();
  let offset = 0, directorySize = 0;
  for (const [index, card] of selection.entries()) {
    const image = makeCanvas(card, index, 1920);
    const bytes = new Uint8Array(await (await png(image)).arrayBuffer());
    const name = encoder.encode(`${String(index + 1).padStart(2, '0')}-ai-wrapped-${card.id}.png`);
    const crc = crc32(bytes);
    const local = zipRecord(30, [[4, 20], [12, 33], [26, name.length]],
      [[0, 0x04034b50], [14, crc], [18, bytes.length], [22, bytes.length]]);
    const central = zipRecord(46, [[4, 20], [6, 20], [14, 33], [28, name.length]],
      [[0, 0x02014b50], [16, crc], [20, bytes.length], [24, bytes.length], [42, offset]]);
    files.push(local, name, bytes);
    directory.push(central, name);
    offset += local.byteLength + name.byteLength + bytes.byteLength;
    directorySize += central.byteLength + name.byteLength;
  }
  const end = zipRecord(22, [[8, selection.length], [10, selection.length]],
    [[0, 0x06054b50], [12, directorySize], [16, offset]]);
  return new Blob([...files, ...directory, end], {type: 'application/zip'});
}

function pdfBlob(selection) {
  // Embed one browser-encoded JPEG per page. Stream lengths and xref use byte offsets.
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let length = 0;
  function append(value) {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    chunks.push(bytes);
    length += bytes.byteLength;
  }
  function object(id, body, stream) {
    offsets[id] = length;
    append(`${id} 0 obj\n${body}`);
    if (stream) { append('\nstream\n'); append(stream); append('\nendstream'); }
    append('\nendobj\n');
  }
  append('%PDF-1.4\n%âãÏÓ\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  const kids = selection.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  object(2, `<< /Type /Pages /Count ${selection.length} /Kids [${kids}] >>`);
  for (const [i, card] of selection.entries()) {
    const page = 3 + i * 3;
    const image = makeCanvas(card, i, 1350);
    const jpeg = dataUrlBytes(image.toDataURL('image/jpeg', .93));
    const instructions = encoder.encode('q\n540 0 0 675 0 0 cm\n/Photo Do\nQ\n');
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 540 675] /Contents ${page + 1} 0 R /Resources << /XObject << /Photo ${page + 2} 0 R >> >> >>`);
    object(page + 1, `<< /Length ${instructions.byteLength} >>`, instructions);
    object(page + 2, `<< /Type /XObject /Subtype /Image /Width 1080 /Height 1350 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.byteLength} >>`, jpeg);
  }
  const xref = length;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const offset of offsets.slice(1)) append(`${String(offset).padStart(10, '0')} 00000 n \n`);
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, {type: 'application/pdf'});
}

function dataUrlBytes(dataUrl) {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function webBlob(selection) {
  // Clone the offline viewer and discard its original data and runtime UI.
  const page = document.documentElement.cloneNode(true);
  const safeState = {lang: state.lang, year: state.year || state.stats.year, demo: state.demo, cards: selection, shared: true};
  page.querySelector('#wrapped-state').textContent = JSON.stringify(safeState).replace(/</g, '\\u003c');
  page.querySelector('#steps').replaceChildren();
  page.querySelector('#position').textContent = '';
  page.querySelector('#card').removeAttribute('aria-label');
  page.querySelector('#status').textContent = '';
  page.querySelector('#quick-status').textContent = '';
  page.querySelector('#quick-prompt').textContent = '';
  page.querySelector('#caption-text').textContent = '';
  page.querySelector('#caption-text').hidden = true;
  return new Blob(['<!doctype html>\n', page.outerHTML], {type: 'text/html;charset=utf-8'});
}

function captionText(selection) {
  const year = state.year || state.stats.year;
  const heading = state.demo ? t(`AI Wrapped ${year} · synthetic demo`, `AI Wrapped ${year} · demo con datos ficticios`)
    : t(`My AI Wrapped for ${year}`, `Mi AI Wrapped de ${year}`);
  const highlights = selection.filter(card => card.id !== 'cover').map(card => `• ${card.title}: ${card.metric}. ${card.detail}.`);
  return [heading, highlights.join('\n'), t('Made from local agent activity with AI Wrapped.', 'Hecho con AI Wrapped a partir de actividad local de mis agentes.')]
    .filter(Boolean).join('\n\n');
}

async function runExport(action) {
  if (busy) return;
  busy = true;
  update();
  byId('status').textContent = t('Preparing…', 'Preparando…');
  try {
    await action();
    byId('status').textContent = t('Download ready.', 'Descarga lista.');
  } catch (_) {
    byId('status').textContent = t('Export failed. Try again or use another browser.', 'Falló la descarga. Intenta de nuevo o usa otro navegador.');
  } finally {
    busy = false;
    update();
  }
}

const copy = {
  edition: state.demo ? t('SYNTHETIC DEMO', 'DEMO CON DATOS FICTICIOS') : state.shared ? t('SHARED RECAP', 'RESUMEN COMPARTIDO') : t('LOCAL RECAP', 'RESUMEN LOCAL'),
  heading: state.demo ? t('Your year, in prompts.', 'Tu año en mensajes.') : t('The year you prompted.', 'Un año de hablar con la IA.'),
  intro: state.demo ? t('Explore a fictional year of Codex and Claude Code. Run the skill locally to make yours.', 'Explora un año ficticio de Codex y Claude Code. Ejecuta la skill en tu equipo para hacer el tuyo.')
    : t('Browse the cards and choose what goes into your export.', 'Explora las tarjetas y elige cuáles quieres compartir.'),
  source: t('Install the skill ↗', 'Instalar la skill ↗'),
  'copy-prompt': t('Copy prompt for ChatGPT', 'Copiar prompt para ChatGPT'),
  'open-chatgpt': t('Open ChatGPT ↗', 'Abrir ChatGPT ↗'),
  'include-label': t('Include this card in exports', 'Incluir esta tarjeta en las descargas'),
  'story-png': t('Download Story PNG', 'Descargar Story PNG'),
  'story-pack': t('Selected Stories ZIP', 'Stories seleccionadas ZIP'),
  'feed-png': t('Feed PNG · 4:5', 'Feed PNG · 4:5'),
  pdf: t('LinkedIn PDF', 'PDF de LinkedIn'),
  web: t('Web page HTML', 'Página web HTML'),
  caption: t('Show caption draft', 'Ver texto para el post'),
  privacy: t('Exports contain only the selected cards or the current PNG. Totals reflect recognized local text messages. Themes are based on keyword matches.',
    'Cada descarga contiene las tarjetas seleccionadas o el PNG actual. Los totales reflejan los mensajes de texto reconocidos en tus registros locales. Los temas se estiman por palabras clave.'),
};

document.documentElement.lang = state.lang;
for (const [id, text] of Object.entries(copy)) byId(id).textContent = text;
byId('source').hidden = !state.demo || location.hostname !== 'alanaag.github.io';
byId('quick').hidden = !state.quickPrompt;
byId('open-chatgpt').hidden = true;
byId('quick-prompt').hidden = true;
byId('quick-prompt').setAttribute('aria-label', copy['copy-prompt']);
byId('copy-prompt').addEventListener('click', async () => {
  const status = byId('quick-status');
  try {
    await navigator.clipboard.writeText(state.quickPrompt);
    status.textContent = t('Copied. Paste it into a ChatGPT conversation.', 'Copiado. Pégalo en una conversación de ChatGPT.');
  } catch (_) {
    const prompt = byId('quick-prompt');
    prompt.value = state.quickPrompt;
    prompt.hidden = false;
    prompt.focus();
    prompt.select();
    status.textContent = t('Copy the selected prompt and paste it into a ChatGPT conversation.', 'Copia el prompt seleccionado y pégalo en una conversación de ChatGPT.');
  }
  byId('open-chatgpt').hidden = false;
});
byId('steps').setAttribute('aria-label', t('Story cards', 'Tarjetas del resumen'));
byId('back').setAttribute('aria-label', t('Previous card', 'Tarjeta anterior'));
byId('next').setAttribute('aria-label', t('Next card', 'Siguiente tarjeta'));
byId('caption-text').setAttribute('aria-label', t('Caption draft', 'Texto para el post'));
for (const [index, card] of cards.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', card.title);
  button.addEventListener('click', () => go(index));
  byId('steps').append(button);
}
byId('back').addEventListener('click', () => go(current - 1));
byId('next').addEventListener('click', () => go(current + 1));
let touchStart;
canvas.addEventListener('touchstart', event => { touchStart = event.touches[0]; }, {passive: true});
canvas.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = undefined;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
}, {passive: true});
canvas.addEventListener('touchcancel', () => { touchStart = undefined; });
document.addEventListener('keydown', event => {
  if (event.target.closest('textarea, input') || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft') go(current - 1);
  if (event.key === 'ArrowRight') go(current + 1);
});
byId('include').addEventListener('change', event => {
  const id = cards[current].id;
  if (event.target.checked) included.add(id);
  else included.delete(id);
  byId('caption-text').hidden = true;
  byId('caption-text').value = '';
  update();
});
for (const [id, size] of [['story-png', 1920], ['feed-png', 1350]]) {
  byId(id).addEventListener('click', () => runExport(async () => {
    const card = cards[current];
    const image = makeCanvas(card, current, size);
    download(await png(image), `ai-wrapped-${card.id}-${size}.png`);
  }));
}
byId('story-pack').addEventListener('click', () => runExport(async () => download(await storyPack(selectedCards()), 'ai-wrapped-stories.zip')));
byId('pdf').addEventListener('click', () => runExport(() => download(pdfBlob(selectedCards()), 'ai-wrapped-linkedin.pdf')));
byId('web').addEventListener('click', () => runExport(() => download(webBlob(selectedCards()), 'index.html')));
byId('caption').addEventListener('click', () => {
  const text = byId('caption-text');
  text.value = captionText(selectedCards());
  text.hidden = false;
  text.focus();
  text.select();
});
update();
