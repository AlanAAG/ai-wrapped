'use strict';

const state = JSON.parse(document.getElementById('wrapped-state').textContent);
const es = state.lang === 'es';
const t = (english, spanish) => es ? spanish : english;
const number = new Intl.NumberFormat(es ? 'es' : 'en');
const n = value => number.format(value);
const byId = id => document.getElementById(id);
const titleCase = text => text.slice(0, 1).toUpperCase() + text.slice(1);
const workCount = state.stats?.localWork || 0;
const chatLabel = workCount && workCount === state.stats.agents.chatgpt ? 'ChatGPT Work' : 'ChatGPT';
const labels = {codex: 'Codex', claude: 'Claude Code', chatgpt: chatLabel, 'claude-chat': 'Claude Chat'};
const themeLabels = {
  debug: t('Fixing bugs', 'Arreglar bugs'), design: t('Design', 'Diseño'), research: t('Research', 'Investigación'),
  shipping: t('Publishing', 'Publicar'), building: t('Building things', 'Crear cosas'),
  business: t('Business', 'Negocios'), automating: t('Automating tasks', 'Automatizar tareas'), writing: t('Writing', 'Escritura'),
};
const habitLabels = {
  retry: t('Try again', 'Otra vez'), quick: t('Quick question', 'Pregunta rápida'),
  thanks: t('Thanks', 'Gracias'), please: t('Please', 'Por favor'),
};

function top(entries) {
  return Object.entries(entries).sort(([keyA, a], [keyB, b]) =>
    b - a || (keyA > keyB) - (keyA < keyB));
}

const cardStyles = [
  ['cover', 'orbit', '#eff957', '#19170f', '#a9b124'],
  ['volume', 'stack', '#243228', '#fbf3de', '#accd8e'],
  ['hours', 'bars', '#302657', '#fff2e4', '#ff9db1'],
  ['season', 'switch', '#ff9767', '#311b1c', '#ffdca0'],
  ['themes', 'ranking', '#afd0ff', '#161b3a', '#699be3'],
  ['pitches', 'ticket', '#1e1430', '#ffe1af', '#f89b67'],
  ['odd', 'question', '#fc6c87', '#25112d', '#ffb1ce'],
  ['habit', 'receipt', '#f5ecce', '#202029', '#d0af60'],
  ['persona', 'burst', '#c9b4ff', '#21183f', '#966bf5'],
  ['split', 'split', '#252818', '#faf2de', '#eff957'],
  ['next-year', 'future', '#ffdd53', '#31152e', '#fd835c'],
];
const cardOrder = cardStyles.map(([id]) => id);

const personas = {
  debug: [t('Bug detective', 'Detective de bugs'), t('The bug was innocent until proven reproducible.', 'El bug era inocente hasta que volvió a fallar.')],
  design: [t('Pixel lawyer', 'Abogado del píxel'), t('Yes, the spacing was evidence.', 'Sí, el espaciado era evidencia.')],
  research: [t('Tab collector', 'Coleccionista de pestañas'), t('One source is a starting point.', 'Una fuente es apenas el principio.')],
  shipping: [t('Release captain', 'Capitán del deploy'), t('Your favorite tense is “shipped”.', 'Tu verbo favorito es «publicar».')],
  business: [t('Serial pitcher', 'Pitcher en serie'), t('Step one: open another deck.', 'Paso uno: abrir otro deck.')],
  automating: [t('Automation fan', 'Fan de automatizar'), t('Doing it twice was one time too many.', 'Hacerlo dos veces ya era demasiado.')],
  writing: [t('Draft whisperer', 'Editor incansable'), t('It just needed one more pass.', 'Solo faltaba una última pasada.')],
  building: [t('The Scope Creep', 'El del «proyectito»'), t('That little project grew legs.', 'Ese proyectito acabó con vida propia.')],
};
const moments = {
  hypothetical: [t('But what if…?', 'Pero ¿y si…?'), t('You wanted to know what might happen if you tried something different.', 'Quisiste saber qué pasaría si probabas algo distinto.')],
  confession: [t('Hear me out.', 'Escúchame tantito.'), t('You knew it sounded a little odd and asked anyway.', 'Sabías que sonaba raro y preguntaste de todos modos.')],
  unexpected: [t('That escalated.', 'Se puso raro.'), t('One question took the chat somewhere unexpected.', 'Una pregunta llevó el chat por donde nadie esperaba.')],
};
const pitchLabels = {
  education: t('Edtech', 'Edtech'), notes: t('Smarter notes', 'Notas más listas'),
  sales: t('Sales tools', 'Herramientas de ventas'), agent: t('AI agents', 'Agentes de IA'),
  content: t('Creator tools', 'Herramientas para creadores'), work: t('Workflow tools', 'Automatización'),
};
const habitJokes = {
  retry: t('The first draft was a warm-up.', 'El primer intento era de calentamiento.'),
  quick: t('“Quick” is between you and your browser tabs.', 'Lo de «rápida» queda entre tú y tus pestañas.'),
  thanks: t('Keeping it classy in case the robots remember.', 'Buena educación, por si los robots se acuerdan.'),
  please: t('Polite. Persistent. Probably still waiting on the build.', 'Amable. Insistente. Seguramente esperando el build.'),
};

function nextYearMove(s, mainTheme, themeCount, retries) {
  if (retries >= 8 && retries / s.total >= .05) {
    return [
      t('Bring receipts.', 'Trae pruebas.'),
      t('Show AI one example of what good looks like before you say “try again.”',
        'Enséñale a la IA un ejemplo de cómo debe quedar antes de pedirle «otra vez».'),
      t(`“Try again” had ${n(retries)} appearances. Give it a smaller role.`,
        'Tu frase «otra vez» merece vacaciones.'),
    ];
  }
  if (s.pitchMessages >= 2 && ['building', 'business', 'design'].includes(mainTheme)) {
    return [
      t('One idea. 48 hours.', 'Una idea. 48 horas.'),
      t('Pick one idea. Give yourself 48 hours to make a tiny demo and show it to one person.',
        'Elige una idea. En 48 horas, arma una mini demo y enséñasela a una persona.'),
      t(`You brought up ideas ${n(s.pitchMessages)} times. The next slide deck can wait.`,
        `Sacaste ideas ${n(s.pitchMessages)} veces. La siguiente presentación puede esperar.`),
    ];
  }
  if (mainTheme === 'debug' && themeCount >= 3) {
    return [
      t('Make it fail first.', 'Primero, haz que falle.'),
      t('Show AI the shortest way to make the bug happen. Then ask it to check that the fix works.',
        'Muéstrale a la IA la forma más corta de provocar el bug. Luego pídele que compruebe el arreglo.'),
      t(`You asked about bugs ${n(themeCount)} times. The detective deserves a day off.`,
        `${n(themeCount)} mensajes sobre bugs. El detective merece un día libre.`),
    ];
  }
  if (mainTheme === 'research' && themeCount >= 3) {
    return [
      t('Close the tabs.', 'Cierra las pestañas.'),
      t('End your next rabbit hole with one decision, one source, and one thing to try.',
        'Cierra tu próxima investigación con una decisión, una fuente y algo que probar.'),
      t(`Research came up in ${n(themeCount)} messages. Honor them with an actual decision.`,
        `${n(themeCount)} mensajes tocaron investigación. Hónralos tomando una decisión.`),
    ];
  }
  if (mainTheme === 'automating' && themeCount >= 3) {
    return [
      t('Delete a chore.', 'Borra un pendiente.'),
      t('Pick one thing you did twice this week and ask AI to make it easier next time.',
        'Elige algo que hiciste dos veces esta semana y pídele a la IA que te lo haga más fácil la próxima vez.'),
      t(`Automation came up in ${n(themeCount)} messages. Give it something boring to do.`,
        `La automatización apareció en ${n(themeCount)} mensajes. Ponla a hacer algo aburrido.`),
    ];
  }
  return [
    t('Finish one small thing.', 'Acaba algo chiquito.'),
    t('Open your next chat with one thing you want to finish and show today.',
      'Abre tu próximo chat diciendo qué quieres acabar y mostrar hoy.'),
    t('The side quest can have a spin-off.', 'La misión secundaria puede tener su propio spin-off.'),
  ];
}

function buildCards(s) {
  const cards = [];
  const add = (id, tag, title, metric, detail, joke, extra = {}) =>
    cards.push({id, tag, title, metric, detail, joke, ...extra});
  const locale = es ? 'es' : 'en';
  const peak = values => values.indexOf(Math.max(...values));
  const hoursTied = s.hours.filter(value => value === Math.max(...s.hours)).length;
  const hour = `${String(peak(s.hours)).padStart(2, '0')}:00`;
  const night = s.hours.slice(0, 5).reduce((sum, count) => sum + count, 0);
  const month = titleCase(new Intl.DateTimeFormat(locale, {month: 'long', timeZone: 'UTC'})
    .format(new Date(Date.UTC(2000, peak(s.months), 1))));
  const peakMonth = Math.max(...s.months);
  const monthsTied = s.months.filter(value => value === peakMonth).length;
  const quest = s.sideQuest;
  const questTopics = quest ? quest.slice(0, 2).map(key => themeLabels[key]) : [];
  const themeRanks = top(s.themes).slice(0, 3);
  const [mainTheme, themeCount = 0] = themeRanks[0] || [];
  const [habit, habitCount = 0] = top(s.habits)[0] || [];
  const retries = s.habits.retry || 0;
  const please = s.habits.please || 0;
  const thanks = s.habits.thanks || 0;
  const courtesyRatio = thanks ? Math.round(please / thanks) : 0;
  const pitchSubjects = top(s.pitchTopics || {}).slice(0, 3).map(([key]) => pitchLabels[key]);
  const catchphrase = retries >= 2 ? 'retry' : habitCount >= 2 ? habit : undefined;
  const context = Object.values(s.chatContext || {});
  const chatThemes = [...new Set(context.flatMap(item => item.themes))].map(key => themeLabels[key]);
  const chatPitch = context.some(item => item.pitch);
  const chatHabit = context.find(item => item.habit)?.habit;
  const chatQuestion = context.find(item => item.oddQuestion)?.oddQuestion;
  const [question, questionDetail] = moments[s.oddQuestion || chatQuestion] || [
    t('Mystery unsolved', 'Misterio sin resolver'), t('Nothing especially weird jumped out this year.', 'Nada especialmente raro saltó a la vista este año.'),
  ];
  const [persona, personaJoke] = themeCount >= 3 ? personas[mainTheme] : [
    t('In the making', 'En construcción'), t('Your next project might give it a name.', 'Tu siguiente proyecto podría darle nombre.'),
  ];
  const split = top(s.agents);
  const sources = split.map(([key]) => labels[key]);
  const sourceCount = split[0][1];
  const ratio = sourceCount / s.total;
  const leaders = split.filter(([, count]) => count === sourceCount).map(([key]) => labels[key]);
  const few = s.total < 5;
  const pending = t('Too early', 'Aún es pronto');
  const dayMultiple = s.medianActiveDay ? s.busiestDay / s.medianActiveDay : 0;
  const dayContrast = new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(dayMultiple);
  const monthShare = Math.round(peakMonth / s.total * 100);
  const [nextMove, moveDetail, moveReason] = nextYearMove(s, mainTheme, themeCount, retries);

  add('cover', t('YEAR IN REVIEW', 'RESUMEN ANUAL'), t('My year with AI', 'Mi año con la IA'), String(s.year),
    sources.join(' + '), t('You said it was a quick question.', 'Dijiste que era una pregunta rápida.'));
  add('volume', t('THE NUMBERS', 'LOS NÚMEROS'), t('One more message', 'Un mensaje más'), n(s.total),
    t(`text messages across ${n(s.sessions)} chats`, `mensajes de texto en ${n(s.sessions)} chats`),
    s.activeDays >= 5 && dayMultiple >= 2
      ? t(`Your busiest day hit ${n(s.busiestDay)} prompts. That’s ${dayContrast}× your usual active day.`,
        `Tu día más intenso tuvo ${n(s.busiestDay)} mensajes. Eso es ${dayContrast}× un día típico.`)
      : t(`Longest streak: ${n(s.streak)} days. So much for “just one thing.”`,
        `Mejor racha: ${n(s.streak)} días. Y eso que era «solo una cosa».`));
  add('hours', t('PEAK HOUR', 'HORA PICO'), t('Clocked in', 'Hora de fichar'), few ? pending : hoursTied > 1 ? t('A tie', 'Empate') : hour,
    few ? t('Five messages unlock your hourly pattern.', 'Con cinco mensajes aparece tu patrón por hora.') :
      hoursTied > 1 ? t(`${hoursTied} hours shared first place`, `${hoursTied} franjas empataron en mensajes`) :
        t(`${n(s.hours[peak(s.hours)])} messages between ${hour} and the next hour`, `${n(s.hours[peak(s.hours)])} mensajes a partir de las ${hour}`),
    night >= 3
      ? t(`${n(night)} prompts between midnight and 5 a.m. The bot had the night shift.`,
        `${n(night)} mensajes entre medianoche y las 5 a. m. Al bot le tocó turno nocturno.`)
      : t('The midnight shift stayed quiet.', 'El turno de medianoche estuvo tranquilo.'),
    {values: s.hours});
  add('season', t('SAME CHAT. NEW PLAN.', 'MISMO CHAT. OTRO PLAN.'), t('Plot Twist', 'Giro de trama'),
    quest ? t(`${n(quest[2])} min later`, `${n(quest[2])} min después`) : t('Stayed on track', 'Sin desvíos'),
    quest ? t(`You went from ${questTopics[0].toLowerCase()} to ${questTopics[1].toLowerCase()} in the same chat.`,
      `Pasaste de ${questTopics[0].toLowerCase()} a ${questTopics[1].toLowerCase()} en el mismo chat.`)
      : t('We couldn’t find a quick change of subject.', 'No encontramos un cambio rápido de tema.'),
    quest ? t('Even the bot had to catch up.', 'Hasta al bot le costó seguirte.')
      : t('For once, one thing really was one thing.', 'Por una vez, una cosa sí fue una cosa.'),
    {questTopics});
  add('themes', t('TOP TOPICS', 'TUS TEMAS MÁS COMUNES'), t('On heavy rotation', 'Tu tema en repeat'),
    themeCount ? themeLabels[mainTheme] : t('Still open', 'Por descubrir'),
    themeCount ? t(`${n(themeCount)} messages about your favorite topic`, `${n(themeCount)} mensajes sobre tu tema principal`) :
      t('No favorite topic stood out.', 'Ningún tema se llevó el primer lugar.'),
    chatThemes.length ? t(`You also talked about ${chatThemes.slice(0, 3).join(', ')}.`, `También hablaste de ${chatThemes.slice(0, 3).join(', ')}.`) :
      monthsTied === 1 ? t(`${month} alone got ${monthShare}% of your messages. Your calendar was doing overtime.`,
        `Solo en ${month} mandaste el ${monthShare}% de tus mensajes. Tu calendario hizo horas extra.`)
        : t('Coming back for one last question, again.', 'Y vuelta con una última pregunta.'),
    {ranks: themeRanks.map(([key, count]) => [themeLabels[key], count])});
  add('pitches', t('THE IDEA VAULT', 'LA BÓVEDA DE IDEAS'), t('Pitch deck fever', 'Otro pitch más'), n(s.pitchMessages),
    t(`messages about ideas you wanted to try, across ${n(s.pitchSessions)} chats`, `mensajes sobre ideas que querías probar, en ${n(s.pitchSessions)} chats`),
    chatPitch ? t('You brought up ideas in chat, too.', 'También soltaste ideas en el chat.') :
      s.pitchMessages ? t('“Quick idea” was apparently a recurring meeting.', '«Idea rápida» terminó siendo una junta recurrente.') :
        t('No big idea popped up in the chats we could see.', 'No salió ninguna gran idea en los chats que pudimos ver.'),
    {subjects: pitchSubjects});
  add('odd', t('QUESTION OF THE YEAR', 'PREGUNTA DEL AÑO'),
    t('You asked what?', '¿Preguntaste qué?'), question, questionDetail,
    !s.oddQuestion && chatQuestion ? t('It stood out in your chats.', 'Destacó entre tus chats.') :
      t('The AI probably needed a minute.', 'La IA seguramente necesitó un minuto.'));
  add('habit', t('YOUR REPEAT OFFENSE', 'TU DELITO RECURRENTE'), t('The Receipt', 'El recibo'),
    catchphrase || chatHabit ? habitLabels[catchphrase || chatHabit] : t('Mixing it up', 'Sin estribillo'),
    catchphrase ? t(`×${n(s.habits[catchphrase])} messages with this phrase or a variant`, `×${n(s.habits[catchphrase])} mensajes con esta frase o una variante`) :
      chatHabit ? t('Something you kept coming back to in chat.', 'Algo que se repetía en tus chats.') :
        t('No catchphrase took the crown.', 'Ninguna frase se quedó con la corona.'),
    courtesyRatio >= 3
      ? t(`“Please” showed up ${n(courtesyRatio)}× as often as “thanks.” Someone’s due a performance review.`,
        `Dijiste «por favor» ${n(courtesyRatio)}× más que «gracias». Al bot le urge su evaluación de desempeño.`)
      : catchphrase ? habitJokes[catchphrase] : t('The script is still improvising.', 'El guion sigue improvisando.'),
    {tallies: [[t('PLEASE', 'POR FAVOR'), n(please)], [t('THANKS', 'GRACIAS'), n(thanks)]]});
  add('persona', t('YOUR BUILDING STYLE', 'TU FORMA DE TRABAJAR'), t('Your AI alter ego', 'Tu alter ego'), persona,
    themeCount >= 3 ? t(`${n(themeCount)} messages about ${themeLabels[mainTheme].toLowerCase()}`,
      `${n(themeCount)} mensajes sobre ${themeLabels[mainTheme].toLowerCase()}`) :
      t('A few more similar messages will reveal your alter ego.', 'Unos mensajes más sobre el mismo tema revelarán tu alter ego.'),
    personaJoke);
  add('split', t('AGENT LINEUP', 'EL EQUIPO'), t('Your AI lineup', 'Tu equipo de IA'),
    leaders.length > 1 ? t('A tie', 'Empate') : sources[0],
    leaders.length > 1 ? t(`${n(sourceCount)} messages each with ${leaders.join(' + ')}`, `${n(sourceCount)} mensajes por agente entre ${leaders.join(' + ')}`) :
      t(`${n(Math.round(ratio * 100))}% of your messages`, `${n(Math.round(ratio * 100))}% de tus mensajes`),
    split.map(([key, value]) => `${labels[key]} ${n(value)}`).join('  /  '), {ratio});
  const nextYear = String(s.year + 1);
  add('next-year', t('NEXT YEAR, SAME CHAOS', 'AÑO NUEVO, MISMO CAOS'),
    t(`Your ${nextYear} move`, `Tu jugada para ${nextYear}`), nextMove, moveDetail,
    moveReason, {nextYear});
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
let shareRevision = 0;
const originals = new Map(cards.map(card => [card.id, card.joke]));
const supportsShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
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

function drawArt(ctx, card, art, center, height, ink, accent) {
  ctx.save();
  ctx.translate(540, center);
  ctx.scale(height / 600, height / 600);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 8;
  if (art === 'orbit' || art === 'loop') {
    const orbit = art === 'orbit';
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
  } else if (art === 'ticket' || art === 'receipt') {
    ctx.rotate(art === 'ticket' ? -.09 : .075);
    ctx.fillRect(-485, -230, 970, 460);
    ctx.fillStyle = '#20192a';
    const rows = art === 'ticket'
      ? (card.subjects?.length ? card.subjects : [t('IDEAS', 'IDEAS')]).map((value, i) => [`0${i + 1}`, value])
      : card.tallies || [];
    ctx.strokeStyle = '#20192a';
    ctx.lineWidth = 3;
    const spacing = Math.min(130, 320 / Math.max(1, rows.length));
    for (const [i, [key, value]] of rows.entries()) {
      const y = spacing * (i - (rows.length - 1) / 2);
      line(ctx, key, -416, y, 380, 52, 800, 'monospace');
      ctx.textAlign = 'right';
      line(ctx, value, 416, y, 640, 60, 850);
      ctx.textAlign = 'left';
      ctx.setLineDash([9, 12]);
      ctx.beginPath(); ctx.moveTo(-416, y + 21); ctx.lineTo(416, y + 21); ctx.stroke();
    }
  } else if (art === 'switch') {
    const items = card.questTopics || [];
    ctx.textAlign = 'center';
    ctx.rotate(-.10);
    ctx.fillRect(-495, -205, 990, 130);
    ctx.fillRect(-495, 75, 990, 130);
    ctx.fillStyle = ink;
    line(ctx, items[0] || t('ONE TAB', 'UNA PESTAÑA'), 0, -113, 875, 90, 900);
    line(ctx, '↳', 0, 56, 300, 145, 900);
    line(ctx, items[1] || t('STILL HERE', 'SIGUES AQUÍ'), 0, 169, 875, 90, 900);
  } else if (art === 'future') {
    ctx.rotate(-.115);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(-470, -195, 970, 450);
    ctx.fillRect(-500, -232, 970, 450);
    ctx.strokeRect(-500, -232, 970, 450);
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    line(ctx, card.nextYear, -20, 115, 810, 255, 950, 'system-ui');
    ctx.textAlign = 'left';
    line(ctx, '↗', 363, -126, 90, 88);
  } else if (art === 'question') {
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 185 + i * 33, 105 + i * 24, -.45, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(-.13);
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    line(ctx, '?', 0, 166, 560, 470, 950);
  } else if (art === 'bars') {
    const max = Math.max(...card.values);
    const width = 1070 / card.values.length;
    card.values.forEach((value, i) => {
      const bar = value / max * 350;
      ctx.fillStyle = value === max ? ink : accent;
      ctx.fillRect(-535 + i * width + 3, 235 - bar, width - 6, Math.max(6, bar));
    });
    ctx.fillRect(-532, 255, 1064, 3);
  } else if (art === 'ranking') {
    const ranks = card.ranks || (card.values || []).map((count, index) => [String(index + 1), count]);
    if (!ranks.length) {
      for (let i = 0; i < 3; i++) ctx.strokeRect(-500, (i - 1) * 140, 1000, 54);
    }
    ranks.forEach(([label, count], i) => {
      const y = 140 * (i - (ranks.length - 1) / 2);
      ctx.fillStyle = ink;
      line(ctx, label, -500, y - 17, 800, 48, 760);
      ctx.textAlign = 'right';
      line(ctx, n(count), 500, y - 17, 170, 48, 850);
      ctx.textAlign = 'left';
      ctx.fillStyle = i === 0 ? ink : accent;
      ctx.fillRect(-500, y, count / ranks[0][1] * 1000, 28);
    });
  } else if (art === 'split') {
    ctx.lineWidth = 80;
    ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.arc(0, 0, 220, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * card.ratio); ctx.stroke();
  } else if (art === 'stack') {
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

function render(target, card, height = 1920) {
  target.width = 1080;
  target.height = height;
  const ctx = target.getContext('2d');
  const slot = cardOrder.indexOf(card.id);
  const [, art, background, ink, accent] = cardStyles[slot];
  const story = height === 1920;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, height);
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(80, story ? 270 : 155); ctx.lineTo(1000, story ? 270 : 155); ctx.stroke();
  line(ctx, '✳ AI WRAPPED', 80, story ? 247 : 132, 575, 37, 900, 'monospace');
  ctx.textAlign = 'right';
  line(ctx, `${state.year || state.stats.year}  /  ${String(slot + 1).padStart(2, '0')}`, 1000, story ? 247 : 132, 350, 35, 800, 'monospace');
  ctx.textAlign = 'left';
  line(ctx, card.tag, 80, story ? 344 : 232, 920, 43, 730, 'monospace');
  line(ctx, card.title, 80, story ? 455 : 320, 920, story ? 104 : 88);
  const chartMissing = (art === 'bars' && !card.values) || (art === 'split' && typeof card.ratio !== 'number') ||
    (art === 'receipt' && !card.tallies) || (art === 'ranking' && !card.ranks && !card.values) ||
    (art === 'switch' && !card.questTopics);
  drawArt(ctx, card, chartMissing ? 'orbit' : art, story ? 835 : 560, story ? 465 : 345, ink, accent);
  line(ctx, card.metric, 73, story ? 1313 : 955, 934, /^[×0-9]/.test(card.metric) ? (story ? 254 : 187) : 143, 900);
  wrap(ctx, card.detail, 80, story ? 1430 : 1048, 920, 49, 690, 60);
  const footer = story ? 1580 : 1180;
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
  render(canvas, card);
  canvas.setAttribute('aria-label', `${card.title}. ${card.metric}. ${card.detail}. ${card.joke}`);
  byId('position').textContent = `${card.title} · ${current + 1}/${cards.length}`;
  byId('back').disabled = current === 0;
  byId('next').disabled = current === cards.length - 1;
  byId('include').checked = included.has(card.id);
  byId('include').disabled = busy;
  byId('apply-line').disabled = busy;
  byId('steps').querySelectorAll('button').forEach((button, index) => {
    if (index === current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  if (supportsShare && shareIndex !== current) {
    shareIndex = current;
    shareFile = undefined;
    const revision = ++shareRevision;
    png(canvas).then(blob => {
      if (revision !== shareRevision) return;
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
  const next = Math.max(0, Math.min(cards.length - 1, index));
  if (next === current) return;
  current = next;
  update();
  showReceipts();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.getAnimations().forEach(animation => animation.cancel());
    canvas.animate([{opacity: .38, transform: 'scale(.98)'}, {opacity: 1, transform: 'scale(1)'}],
      {duration: 210, easing: 'ease-out'});
  }
}

function showReceipts() {
  const card = cards[current];
  const examples = card.id === 'pitches' ? state.receipts?.pitches
    : card.id === 'odd' && state.receipts?.question ? [state.receipts.question] : [];
  const panel = byId('receipts');
  byId('receipt-title').textContent = card.id === 'odd'
    ? t('Read the actual question (private)', 'Leer la pregunta original (privado)')
    : t('Read your actual ideas (private)', 'Leer tus ideas originales (privado)');
  panel.hidden = !examples?.length;
  panel.open = false;
  const items = (examples || []).map(example => {
    const item = document.createElement('li');
    item.textContent = example;
    return item;
  });
  byId('receipt-entries').replaceChildren(...items);
  byId('share-line').value = card.joke === originals.get(card.id) ? '' : card.joke;
}

byId('apply-line').addEventListener('click', () => {
  const card = cards[current];
  const correction = byId('share-line').value.trim().replace(/\s+/g, ' ').slice(0, 88);
  card.joke = correction || originals.get(card.id);
  shareIndex = undefined;
  update();
  byId('status').textContent = correction
    ? t('Your line is on the card and will be included in exports.', 'Tu frase aparece en la tarjeta y se incluirá en las descargas.')
    : t('Restored the original line.', 'Se restauró la frase original.');
});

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

function makeCanvas(card, height) {
  const output = document.createElement('canvas');
  render(output, card, height);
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
    const image = makeCanvas(card, 1920);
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
    const image = makeCanvas(card, 1350);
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
  const safeState = {lang: state.lang, year: state.year || state.stats.year, demo: state.demo, cards: selection, shared: true, contextBased: Boolean(state.contextBased)};
  page.querySelector('#wrapped-state').textContent = JSON.stringify(safeState).replace(/</g, '\\u003c');
  page.querySelector('#steps').replaceChildren();
  page.querySelector('#position').textContent = '';
  page.querySelector('#card').removeAttribute('aria-label');
  page.querySelector('#status').textContent = '';
  page.querySelector('#receipt-entries').replaceChildren();
  page.querySelector('#receipts').open = false;
  page.querySelector('#receipts').hidden = true;
  page.querySelector('#share-line').textContent = '';
  page.querySelector('#coverage').textContent = '';
  page.querySelector('#coverage').hidden = true;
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
  edition: state.contextBased ? t('CHAT CONTEXT RECAP', 'RESUMEN DEL CONTEXTO DEL CHAT') : state.demo ? t('SYNTHETIC DEMO', 'DEMO CON DATOS FICTICIOS') : state.shared ? t('SHARED RECAP', 'RESUMEN COMPARTIDO') : t('LOCAL RECAP', 'RESUMEN LOCAL'),
  heading: state.demo ? t('Your year, in prompts.', 'Tu año en mensajes.') : t('Your year with AI.', 'Un año de hablar con la IA.'),
  intro: state.demo ? t('Explore a fictional year across chat and coding agents. Run the skill locally to make yours.', 'Explora un año ficticio entre chats y sesiones de código del mismo proveedor. Ejecuta la skill en tu equipo para hacer el tuyo.')
    : t('Flip through your year. Share the cards you like.', 'Explora las tarjetas y elige cuáles quieres compartir.'),
  source: t('Install the skill ↗', 'Instalar la skill ↗'),
  'receipt-note': t('From your own chats. Only you see this here.', 'De tus propios chats. Solo tú los ves aquí.'),
  'share-line-label': t('Write a line you’re comfortable sharing', 'Escribe una frase que quieras compartir'),
  'apply-line': t('Put this line on my card', 'Poner esta frase en mi tarjeta'),
  'copy-prompt': t('Copy prompt for ChatGPT', 'Copiar prompt para ChatGPT'),
  'open-chatgpt': t('Open ChatGPT ↗', 'Abrir ChatGPT ↗'),
  'include-label': t('Include this card in exports', 'Incluir esta tarjeta en las descargas'),
  'story-png': t('Download Story PNG', 'Descargar Story PNG'),
  'story-pack': t('Selected Stories ZIP', 'Stories seleccionadas ZIP'),
  'feed-png': t('Feed PNG · 4:5', 'Feed PNG · 4:5'),
  pdf: t('LinkedIn PDF', 'PDF de LinkedIn'),
  web: t('Web page HTML', 'Página web HTML'),
  caption: t('Show caption draft', 'Ver texto para el post'),
  privacy: state.contextBased
    ? t('Based on the chat context available to this AI. Choose which cards to share.', 'Basado en el contexto disponible para esta IA. Elige qué tarjetas compartir.')
    : t('Exports contain only the selected cards or the current PNG. Counts come from the chats we could read. Topics are best guesses.',
    'Cada descarga contiene las tarjetas seleccionadas o el PNG actual. Contamos los chats que pudimos leer. Los temas son aproximados.'),
};

document.documentElement.lang = state.lang;
for (const [id, text] of Object.entries(copy)) byId(id).textContent = text;
byId('source').hidden = !state.demo || location.hostname !== 'alanaag.github.io';
if (state.stats) {
  const counts = state.stats.agents;
  const contexts = state.stats.chatContext || {};
  const details = (state.sourcePair || Object.keys(counts)).map(key => {
    const status = counts[key] ? n(counts[key]) :
      contexts[key] ? t('context only', 'solo contexto') : t('no messages found', 'sin mensajes encontrados');
    let breakdown = '';
    if (key === 'chatgpt' && workCount && chatLabel !== 'ChatGPT Work') {
      breakdown = t(` (${n(workCount)} local Work)`, ` (${n(workCount)} de Work local)`);
    }
    if (key === 'codex' && state.stats.claudian) {
      breakdown = t(` (${n(state.stats.claudian)} via Claudian)`, ` (${n(state.stats.claudian)} desde Claudian)`);
    }
    return `${labels[key]} · ${status}${breakdown}`;
  });
  byId('coverage').textContent = details.join(' | ');
  byId('coverage').hidden = false;
}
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
    const image = makeCanvas(card, size);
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
showReceipts();
