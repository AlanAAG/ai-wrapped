#!/usr/bin/env python3
"""Read local session logs and build an offline viewer from aggregate metrics."""

import argparse
from collections import Counter
from contextlib import closing
from datetime import datetime, timedelta
import json
import os
from pathlib import Path
import re
import sqlite3
from statistics import median
import sys
import tempfile
from zipfile import BadZipFile, ZipFile
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


ASSETS = Path(__file__).resolve().parents[1] / 'assets'
AGENTS = {'codex': 'Codex', 'claude': 'Claude Code', 'chatgpt': 'ChatGPT', 'claude-chat': 'Claude Chat'}
PROVIDERS = {'openai': ('chatgpt', 'codex'), 'anthropic': ('claude-chat', 'claude')}
THEMES = {
    'debug': r'\b(debug\w*|bug[s]?|error\w*|fix\w*|arregl\w*|corrig\w*|fall[ao]\w*)\b',
    'design': r'\b(design\w*|diseñ\w*|css|ui|ux|layout|typography|tipograf\w*)\b',
    'research': r'\b(research\w*|investig\w*|compar\w*|explain\w*|explica\w*|summari[sz]\w*|resum\w*)\b',
    'shipping': r'\b(deploy\w*|ship\w*|release\w*|publish\w*|publica\w*|launch\w*|lanza\w*)\b',
    'business': r'\b(startups?|business|negocios?|pricing|marketplaces?|mercado|ventas|sales|customers?|clientes?|monetiz\w*|pitch[ea]?\w*|revenue|ingresos)\b',
    'automating': r'\b(automat\w*|cron|workflow[s]?|scripts?|pipelines?|integraci[oó]n|integration[s]?)\b',
    'writing': r'\b(escri\w*|redact\w*|rewrite|proofread|copywriting|caption[s]?|blog[s]?|post[s]?|newsletter[s]?)\b',
    'building': r'\b(build\w*|implement\w*|crea\w*|constru\w*|develop\w*|desarroll\w*)\b',
}
HABITS = {
    'retry': r'\b(try again|one more time|intenta otra vez|inténtalo de nuevo|otra vez|de nuevo)\b',
    'quick': r'\b(quick question|quick fix|just one thing|pregunta rápida|cambio rápido|solo una cosa)\b',
    'thanks': r'\b(thanks|thank you|gracias)\b',
    'please': r'\b(please|pls|por favor|porfa)\b',
}
THEMES = {key: re.compile(rule, re.I) for key, rule in THEMES.items()}
HABITS = {key: re.compile(rule, re.I) for key, rule in HABITS.items()}
PITCH = re.compile(
    r"\b(?:business ideas?|startup ideas?|ideas? de (?:negocio|startup)|my startup|mi startup|"
    r"se me ocurri[oó]|tengo una idea|i have an idea|what if we (?:built|launched|sold)|"
    r"y si (?:lanzamos|vendemos|monetizamos)|"
    r"(?:i(?:['’]m| am) (?:building|working on)|estoy (?:haciendo|construyendo|trabajando en)) "
    r"(?:an?|una?|my|mi) (?:app|startup|producto|product|platform|plataforma|tool|herramienta|negocio)|"
    r"(?:quiero|me gustar[ií]a|estoy pensando en) (?:hacer|crear|construir|lanzar|montar|empezar|desarrollar) "
    r"(?:un|una|mi|otro|otra) (?:app|aplicaci[oó]n|negocio|startup|producto|servicio|marca|plataforma|skill|herramienta)|"
    r"(?:i want to|i['’]d like to|i['’]m thinking (?:of|about)) (?:build|create|start|launch|make|building|creating|starting|launching) "
    r"(?:an?|a new|my own) (?:app|business|startup|product|service|brand|platform|skill|tool))\b", re.I,
)
QUESTIONS = re.compile(r"(?:^|(?<=[.!?\n]))\s*([^.!?\n]{6,240}\?)")
ODD_SIGNALS = {
    'hypothetical': re.compile(r"\b(what if|y si|imag[ií]nate si|hypothetically|hipot[eé]ticamente|would it be possible|ser[ií]a posible)\b", re.I),
    'confession': re.compile(r"\b(dumb question|stupid question|this may sound weird|wild idea|random question|pregunta random|pregunta tonta|pregunta est[uú]pida|suena raro)\b", re.I),
    'unexpected': re.compile(r"\b(meme[s]?|goose|geese|raccoon[s]?|alien[s]?|zombi[e]?[s]?|dinosaurs?|dinosaurios?|mapache[s]?|ardilla[s]?|ganso[s]?|cursed|maldito|ridiculous|absurd[oa]?|weirdest)\b", re.I),
}

PITCH_TOPICS = {
    'education': r'\b(students?|teachers?|schools?|learning|tutor\w*|alumn\w*|maestr\w*|educaci[oó]n)\b',
    'notes': r'\b(notes?|notebook|obsidian|vault|notas?|apuntes|knowledge)\b',
    'sales': r'\b(sales|leads?|customers?|crm|ventas|clientes?|prospect\w*)\b',
    'agent': r'\b(agent[s]?|ai assistant|coding assistant|asistente|agente[s]?)\b',
    'content': r'\b(content|newsletter|social media|contenido|redes sociales|creator[s]?)\b',
    'work': r'\b(workflow|automati[sz]\w*|integraci[oó]n|reports?|reportes?|procesos?)\b',
}
PITCH_TOPICS = {key: re.compile(rule, re.I) for key, rule in PITCH_TOPICS.items()}

WRAPPER = re.compile(
    r'<(system-reminder|environment_context|user-prompt-submit-hook|local-command-stdout|local-command-stderr)\b[^>]*>.*?</\1>',
    re.I | re.S,
)
GENERATED = re.compile(
    r'^\s*(?:<(?:(?:system-reminder|environment_context|user-prompt-submit-hook|local-command-[\w-]+|command-name|command-message|command-args|task-notification|subagent_notification|resume-summary|collaboration_event)\b|/?skills_instructions\b)|'
    r'# AGENTS\.md instructions for\b|This session is being continued from a previous conversation\b)',
    re.I,
)


def dictionary(value):
    return value if isinstance(value, dict) else {}


def human_text(content, block_types):
    if isinstance(content, list):
        blocks = [dictionary(block) for block in content]
        if any(block.get('type') == 'tool_result' for block in blocks):
            return ''
        content = '\n'.join(block['text'] for block in blocks
                            if block.get('type') in block_types and isinstance(block.get('text'), str))
    if not isinstance(content, str):
        return ''
    text = content.strip()
    text = WRAPPER.sub('', text).strip()
    if GENERATED.match(text) or text == 'Warmup':
        return ''
    return text


def event_time(value, zone):
    if not isinstance(value, str):
        return None
    try:
        instant = datetime.fromisoformat(value.replace('Z', '+00:00'))
        return instant.astimezone(zone) if instant.tzinfo is not None else None
    except (ValueError, OverflowError, OSError):
        return None


def pitch_excerpt(text, match):
    tail = re.split(r'\n|(?<=[.!?])\s', text[match.start():], maxsplit=1)[0]
    snippet = ' '.join(tail.split())
    if len(snippet) > 200:
        snippet = snippet[:200].rsplit(' ', 1)[0] + '…'
    return snippet


def features(text, keep_quote):
    themes = tuple(key for key, rule in THEMES.items() if rule.search(text))
    habits = tuple(key for key, rule in HABITS.items() if rule.search(text))
    candidate = None
    for match in QUESTIONS.finditer(text):
        question = match[1].strip()
        hits = [kind for kind, pattern in ODD_SIGNALS.items() if pattern.search(question)]
        if not hits:
            continue
        score = sum({'hypothetical': 1, 'confession': 2, 'unexpected': 3}[kind] for kind in hits)
        if candidate is None or score > candidate[0]:
            candidate = (score, hits[-1], question if keep_quote else None)
    pitch = PITCH.search(text)
    sample = pitch_excerpt(text, pitch) if pitch else ''
    pitch_topics = tuple(key for key, rule in PITCH_TOPICS.items() if rule.search(sample))
    return themes, habits, bool(pitch), candidate, pitch_topics, sample if keep_quote else None


def read_session(path, agent, year, zone, diagnostics, keep_quote):
    session = None
    source_agent = agent
    originator = None
    primary, fallback = [], []
    mirrored_user_record = False
    generated_session = False
    try:
        with path.open(encoding='utf-8', errors='replace') as source:
            for line in source:
                try:
                    record = dictionary(json.loads(line))
                except (ValueError, RecursionError):
                    diagnostics['unreadable_rows'] += 1
                    continue
                kind = record.get('type')
                payload = dictionary(record.get('payload'))
                if agent == 'codex':
                    if kind == 'session_meta':
                        session = payload.get('id') or session
                        originator = payload.get('originator')
                        if originator == 'codex_work_desktop':
                            source_agent = 'chatgpt'
                        origin = payload.get('source')
                        if 'subagent' in dictionary(origin) or origin == 'subagent':
                            generated_session = True
                            break
                    if kind == 'event_msg' and payload.get('type') == 'user_message':
                        content, target = payload.get('message'), primary
                        mirrored_user_record = True
                    elif kind == 'response_item' and payload.get('role') == 'user' and payload.get('type') == 'message':
                        content, target = payload.get('content'), fallback
                    else:
                        continue
                    message_id = payload.get('id')
                    blocks = {'input_text', 'text'}
                else:
                    if kind != 'user' or any(record.get(flag) for flag in (
                        'isSidechain', 'isMeta', 'isReplay', 'isSynthetic', 'parent_tool_use_id', 'sourceToolAssistantUUID',
                    )):
                        continue
                    if dictionary(record.get('origin')).get('kind') in {'agent', 'task-notification', 'teammate', 'system'}:
                        continue
                    session = record.get('sessionId') or session
                    message = dictionary(record.get('message'))
                    if message.get('role') not in (None, 'user'):
                        continue
                    content, target = message.get('content'), primary
                    message_id = record.get('uuid')
                    blocks = {'text'}
                stamp = event_time(record.get('timestamp'), zone)
                if stamp is None or stamp.year != year:
                    continue
                text = human_text(content, blocks)
                if text:
                    target.append((stamp, message_id if isinstance(message_id, str) else None, features(text, keep_quote)))
    except OSError:
        diagnostics['unreadable_files'] += 1
    if generated_session:
        return source_agent, None, [], originator
    entries = primary if mirrored_user_record or agent == 'claude' else fallback
    return source_agent, session if isinstance(session, str) else None, entries, originator


def session_files(roots):
    seen = set()
    for root in roots:
        if not root.is_dir():
            continue
        for directory, folders, files in os.walk(root, followlinks=False):
            folders[:] = sorted(folder for folder in folders if folder != 'subagents')
            for name in sorted(files):
                path = Path(directory, name)
                if path.suffix != '.jsonl' or path.is_symlink() or not path.is_file():
                    continue
                resolved = path.resolve()
                if resolved not in seen:
                    seen.add(resolved)
                    yield resolved


CHAT_FILES = re.compile(r'conversations(?:[-_.]?\d+)?\.json', re.I)


def chat_payloads(path):
    if path.is_dir():
        for candidate in sorted(path.rglob('*.json')):
            if CHAT_FILES.fullmatch(candidate.name) and candidate.is_file():
                with candidate.open(encoding='utf-8-sig') as source:
                    yield json.load(source)
    elif path.suffix.lower() == '.zip':
        with ZipFile(path) as archive:
            entries = [item for item in archive.infolist()
                       if not item.is_dir() and CHAT_FILES.fullmatch(Path(item.filename).name)]
            for item in sorted(entries, key=lambda entry: entry.filename):
                with archive.open(item) as source:
                    yield json.load(source)
    else:
        with path.open(encoding='utf-8-sig') as source:
            yield json.load(source)


def chat_nodes(conversation, mapping):
    current = conversation.get('current_node')
    if not isinstance(current, str) or current not in mapping:
        return mapping.values()
    chain = []
    visited = set()
    while isinstance(current, str) and current in mapping and current not in visited:
        visited.add(current)
        node = dictionary(mapping[current])
        chain.append(node)
        current = node.get('parent')
    return reversed(chain)


def chatgpt_messages(conversation, zone):
    mapping = dictionary(conversation.get('mapping'))
    for node in chat_nodes(conversation, mapping):
        message = dictionary(dictionary(node).get('message'))
        if dictionary(message.get('author')).get('role') != 'user':
            continue
        if dictionary(message.get('metadata')).get('is_visually_hidden_from_conversation'):
            continue
        parts = dictionary(message.get('content')).get('parts')
        raw_time = message.get('create_time')
        if not isinstance(parts, list) or type(raw_time) not in (int, float):
            continue
        try:
            stamp = datetime.fromtimestamp(raw_time, zone).astimezone(zone)
        except (ValueError, OverflowError, OSError):
            continue
        yield message.get('id'), stamp, '\n'.join(part for part in parts if isinstance(part, str))


def claude_chat_messages(conversation, zone):
    for raw in conversation['chat_messages']:
        message = dictionary(raw)
        if message.get('sender') != 'human':
            continue
        stamp = event_time(message.get('created_at'), zone)
        content = human_text(message.get('content'), {'text'})
        yield message.get('uuid'), stamp, content or message.get('text')


CHAT_ADAPTERS = {
    'chatgpt': ('mapping', dict, chatgpt_messages),
    'claude-chat': ('chat_messages', list, claude_chat_messages),
}


def read_chat_export(agent, path, year, zone, diagnostics, keep_quote, export_number):
    field, shape, messages = CHAT_ADAPTERS[agent]
    recognized = False
    for payload in chat_payloads(path):
        diagnostics['chat_files'] += 1
        conversations = payload if isinstance(payload, list) else dictionary(payload).get('conversations')
        if not isinstance(conversations, list):
            continue
        if not conversations:
            recognized = True
        for index, record in enumerate(conversations):
            conversation = dictionary(record)
            if not isinstance(conversation.get(field), shape):
                continue
            recognized = True
            identity = conversation.get('conversation_id') or conversation.get('uuid') or conversation.get('id')
            session = identity if isinstance(identity, str) else f"export-{export_number}-{diagnostics['chat_files']}-{index}"
            entries = []
            for message_id, stamp, raw_text in messages(conversation, zone):
                if not stamp or stamp.year != year:
                    continue
                text = human_text(raw_text, {'text'})
                if text:
                    entries.append((stamp, message_id if isinstance(message_id, str) else None, features(text, keep_quote)))
            yield agent, session, entries
    if not recognized:
        raise ValueError(f'No {AGENTS[agent]} conversation JSON recognized in import #{export_number}.')


def read_cached_codex(codex_home, excluded, year, zone, diagnostics, keep_quote, selected):
    history = codex_home / 'thread_history_1.sqlite'
    try:
        state = max(codex_home.glob('state_*.sqlite'), key=lambda path: path.stat().st_mtime, default=None)
        if state is None or not history.is_file():
            return
        with closing(sqlite3.connect(history.resolve().as_uri() + '?mode=ro', uri=True, timeout=1)) as connection:
            connection.execute('ATTACH DATABASE ? AS catalog', (state.resolve().as_uri() + '?mode=ro',))
            connection.execute('PRAGMA query_only = ON')
            rows = connection.execute("""
                SELECT i.thread_id, i.item_id, i.created_at_ms, i.item_json, t.originator
                FROM thread_items AS i JOIN catalog.threads AS t ON t.id = i.thread_id
                WHERE i.item_type = 'userMessage'
                  AND (t.thread_source IS NULL OR t.thread_source = 'user')
                  AND t.source IN ('cli', 'vscode')
                ORDER BY i.thread_id, i.rollout_ordinal
            """)
            by_thread = {}
            for session, message_id, timestamp, item_json, originator in rows:
                source = 'chatgpt' if originator == 'codex_work_desktop' else 'codex'
                if session in excluded or selected not in ('all', source):
                    continue
                try:
                    stamp = datetime.fromtimestamp(timestamp / 1000, zone).astimezone(zone)
                    if stamp.year != year:
                        continue
                    text = human_text(dictionary(json.loads(item_json)).get('content'), {'text', 'input_text'})
                except (ValueError, TypeError, OverflowError, OSError, RecursionError):
                    diagnostics['unreadable_rows'] += 1
                    continue
                if text:
                    entries = by_thread.setdefault((source, session, originator), [])
                    # The desktop projection can reuse an item ID in another thread.
                    entries.append((stamp, f'cache:{session}:{message_id}', features(text, keep_quote)))
        for (source, session, originator), entries in by_thread.items():
            diagnostics['recovered_sessions'] += 1
            yield source, session, entries, originator
    except (OSError, sqlite3.Error):
        diagnostics['unreadable_history'] += 1


def source_sessions(roots, year, zone, diagnostics, keep_quote, chat_exports, selected, codex_home):
    seen_rollouts = set()
    for agent, directories in roots.items():
        for path in session_files(directories):
            diagnostics['files'] += 1
            source, session, entries, originator = read_session(path, agent, year, zone, diagnostics, keep_quote)
            if agent == 'codex' and session and entries:
                seen_rollouts.add(session)
            if selected in ('all', source):
                yield source, session or path.name, entries, originator
    if codex_home:
        yield from read_cached_codex(codex_home, seen_rollouts, year, zone, diagnostics, keep_quote, selected)
    for agent, paths in chat_exports.items():
        for number, path in enumerate(paths, start=1):
            for source, session, entries in read_chat_export(agent, path, year, zone, diagnostics, keep_quote, number):
                yield source, session, entries, None


def claudian_session_ids(obsidian_registry):
    try:
        registry = dictionary(json.loads(obsidian_registry.read_text(encoding='utf-8')))
    except (OSError, ValueError, RecursionError):
        return set()
    sessions = set()
    for vault in dictionary(registry.get('vaults')).values():
        path = dictionary(vault).get('path')
        if not isinstance(path, str):
            continue
        for file in (Path(path) / '.claudian' / 'sessions').rglob('*.json'):
            try:
                entry = dictionary(json.loads(file.read_text(encoding='utf-8')))
            except (OSError, ValueError, RecursionError):
                continue
            if entry.get('providerId') != 'codex':
                continue
            session = dictionary(entry.get('providerState')).get('threadId') or entry.get('sessionId')
            if isinstance(session, str) and session:
                sessions.add(session)
    return sessions


def collect(roots, year, zone, private_moment=None, chatgpt_export=None, *, chat_exports=None, selected='all',
            codex_home=None, claudian_ids=(), receipts=None):
    exports = dict(chat_exports or {})
    if chatgpt_export is not None:
        exports['chatgpt'] = [*exports.get('chatgpt', []), chatgpt_export]
    diagnostics, counts, hour, weekdays, months = (Counter() for _ in range(5))
    days, themes, habits = Counter(), Counter(), Counter()
    sessions, seen, pitching_sessions = set(), set(), set()
    pitches, local_work, claudian, best_moment = 0, 0, 0, None
    idea_topics, pitch_receipts = Counter(), {}
    side_quest = None
    for agent, session, entries, originator in source_sessions(
        roots, year, zone, diagnostics, private_moment is not None or receipts is not None, exports, selected, codex_home,
    ):
        session_key = (agent, session)
        repeated_at = Counter()
        previous_topic = None
        for stamp, message_id, (labels, phrases, pitch, moment, pitch_topics, sample) in entries:
            # Identical wording can be a new message. Fall back to a per-timestamp ordinal.
            repeated_at[stamp] += 1
            key = (agent, message_id) if message_id else (*session_key, stamp, repeated_at[stamp])
            if key in seen:
                continue
            seen.add(key)
            sessions.add(session_key)
            counts[agent] += 1
            local_work += originator == 'codex_work_desktop'
            claudian += agent == 'codex' and (originator == 'claudian' or session in claudian_ids)
            hour[stamp.hour] += 1
            weekdays[stamp.weekday()] += 1
            months[stamp.month] += 1
            days[stamp.date()] += 1
            themes.update(labels)
            habits.update(phrases)
            if len(labels) != 1:
                previous_topic = None
            elif previous_topic:
                minutes = int((stamp - previous_topic[0]).total_seconds() / 60)
                if previous_topic[1] != labels[0] and 1 <= minutes <= 45 and (side_quest is None or minutes < side_quest[2]):
                    side_quest = (previous_topic[1], labels[0], minutes)
            if len(labels) == 1:
                previous_topic = (stamp, labels[0])
            if pitch:
                pitches += 1
                pitching_sessions.add(session_key)
                idea_topics.update(pitch_topics)
                if receipts is not None and sample and len(sample.split()) >= 6:
                    old = pitch_receipts.get(session_key, '')
                    if abs(len(sample) - 125) < abs(len(old) - 125):
                        pitch_receipts[session_key] = sample
            if moment and (best_moment is None or moment[0] > best_moment[0]):
                best_moment = moment
    previous, streak, best_streak = None, 0, 0
    for day in sorted(days):
        streak = streak + 1 if previous and day - previous == timedelta(days=1) else 1
        best_streak = max(best_streak, streak)
        previous = day
    if receipts is not None:
        examples = []
        words_seen = []
        for sample in sorted(pitch_receipts.values(), key=lambda line: (abs(len(line) - 125), line.casefold())):
            words = set(re.findall(r'\w{4,}', sample.casefold()))
            if not words or any(len(words & seen) / len(words | seen) > 0.62 for seen in words_seen):
                continue
            examples.append(sample)
            words_seen.append(words)
            if len(examples) == 3:
                break
        receipts.update(pitches=examples, question=best_moment[2] if best_moment else None)
    if private_moment is not None and best_moment:
        private_moment.append(best_moment[2])
    return {
        'year': year, 'total': sum(counts.values()), 'agents': dict(counts), 'sessions': len(sessions),
        'activeDays': len(days), 'streak': best_streak, 'busiestDay': max(days.values(), default=0),
        'medianActiveDay': median(days.values()) if days else 0,
        'hours': [hour[i] for i in range(24)], 'weekdays': [weekdays[i] for i in range(7)],
        'months': [months[i] for i in range(1, 13)], 'themes': dict(themes), 'habits': dict(habits),
        'pitchMessages': pitches, 'pitchSessions': len(pitching_sessions), 'localWork': local_work, 'claudian': claudian,
        'pitchTopics': dict(idea_topics), 'sideQuest': side_quest,
        'oddQuestion': best_moment[1] if best_moment else None,
    }, diagnostics


def load_chat_context(paths, year):
    contexts = {}
    for path in paths:
        try:
            data = json.loads(path.read_text(encoding='utf-8-sig'))
        except (OSError, ValueError, RecursionError):
            raise ValueError('Could not read chat context. Save the quick-context JSON as a local file.') from None
        if not isinstance(data, dict) or data.get('year') != year:
            raise ValueError('Chat context must use the selected recap year.')
        source = data.get('source')
        if not isinstance(source, str) or source not in CHAT_ADAPTERS:
            raise ValueError('Chat context source must be chatgpt or claude-chat.')
        themes = data.get('themes')
        habit = data.get('habit')
        odd = data.get('oddQuestion')
        previous = contexts.get(source, {})
        summary = {
            'themes': sorted(set(previous.get('themes', ())) | {
                label for label in themes if isinstance(label, str) and label in THEMES
            }) if isinstance(themes, list) else previous.get('themes', []),
            'habit': habit if isinstance(habit, str) and habit in HABITS else previous.get('habit'),
            'oddQuestion': odd if isinstance(odd, str) and odd in ODD_SIGNALS else previous.get('oddQuestion'),
            'pitch': data.get('pitch') is True or previous.get('pitch', False),
        }
        if any(summary.values()):
            contexts[source] = summary
    return contexts


def demo(year, provider='openai'):
    chat, code = PROVIDERS[provider]
    return {
        'year': year, 'total': 1842, 'agents': {chat: 1074, code: 768}, 'sessions': 267,
        'activeDays': 142, 'streak': 11, 'busiestDay': 91, 'medianActiveDay': 10,
        'hours': [56,40,28,19,9,5,6,11,18,35,52,105,94,72,82,105,133,97,106,118,136,145,289,81],
        'weekdays': [250,312,294,264,282,234,206],
        'months': [71,83,90,110,114,118,144,168,208,238,343,155],
        'themes': {'debug': 384, 'building': 290, 'design': 210, 'business': 149, 'shipping': 88, 'research': 115},
        'pitchMessages': 34, 'pitchSessions': 21, 'pitchTopics': {'notes': 15, 'education': 11, 'agent': 7}, 'sideQuest': ['debug', 'business', 3], 'oddQuestion': 'unexpected',
        'habits': {'retry': 43, 'quick': 19, 'thanks': 32, 'please': 26},
    }


CONTEXT_SLOTS = {
    'cover': ('My year with AI', 'Mi año con la IA'),
    'volume': ('One more message', 'Un mensaje más'),
    'hours': ('Clocked in', 'Hora de fichar'),
    'season': ('Plot Twist', 'Giro de trama'),
    'themes': ('On heavy rotation', 'Tu tema en repeat'),
    'pitches': ('Pitch deck fever', 'Otro pitch más'),
    'odd': ('You asked what?', '¿Preguntaste qué?'),
    'habit': ('The Receipt', 'El recibo'),
    'persona': ('Your AI alter ego', 'Tu alter ego'),
    'split': ('Your AI lineup', 'Tu equipo de IA'),
    'next-year': ('Your {year} move', 'Tu jugada para {year}'),
}


def load_context_deck(path, year, lang, provider):
    try:
        data = json.loads(path.read_text(encoding='utf-8-sig'))
    except (OSError, ValueError, RecursionError):
        raise ValueError('Could not read the context deck JSON.') from None
    if not isinstance(data, dict):
        raise ValueError('Context deck must be an object keyed by card ID.')
    if data.keys() - CONTEXT_SLOTS.keys():
        raise ValueError('Unknown card in the context deck.')
    language = int(lang == 'es')
    cards = []
    for slot, titles in CONTEXT_SLOTS.items():
        fields = data.get(slot, {})
        limits = {'headline': 48, 'detail': 120, 'punchline': 88}
        if not isinstance(fields, dict) or fields.keys() - limits.keys():
            raise ValueError(f'Invalid fields for card {slot}.')
        copy = {}
        for field, value in fields.items():
            if not isinstance(value, str) or len(value) > limits[field]:
                raise ValueError(f'Invalid text for {slot}.{field}.')
            copy[field] = ' '.join(value.split())
        metric = copy.get('headline') or ('No clear pick', 'Sin favorito claro')[language]
        detail = copy.get('detail') or ('Nothing clear enough to call out here.', 'Nada suficientemente claro para destacar.')[language]
        if slot == 'cover':
            metric = str(year)
            detail = ('ChatGPT', 'Claude')[provider == 'anthropic']
        elif slot in ('volume', 'hours'):
            metric = ('No count', 'Sin conteo')[language] if slot == 'volume' else ('Off the clock', 'Sin horario')[language]
            detail = ('This recap uses chat context instead of a message log.',
                      'Este resumen usa el contexto del chat.')[language]
        card = {
            'id': slot, 'tag': ('FROM AVAILABLE CHAT CONTEXT', 'DEL CONTEXTO DISPONIBLE')[language],
            'title': titles[language].format(year=year + 1), 'metric': metric,
            'detail': detail, 'joke': copy.get('punchline', ''),
        }
        if slot == 'next-year':
            card['nextYear'] = str(year + 1)
        cards.append(card)
    return cards


def viewer(state):
    template = (ASSETS / 'viewer.html').read_text(encoding='utf-8')
    style = (ASSETS / 'viewer.css').read_text(encoding='utf-8')
    script = (ASSETS / 'viewer.js').read_text(encoding='utf-8')
    if state.get('demo'):
        state = {**state, 'quickPrompt': (ASSETS / 'chatgpt-prompt.txt').read_text(encoding='utf-8').strip()}
    data = json.dumps(state, ensure_ascii=True).replace('<', '\\u003c')
    return template.replace('@@STYLE@@', style).replace('@@SCRIPT@@', script).replace('@@DATA@@', data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--year', type=int, help='calendar year (default: current local year)')
    parser.add_argument('--provider', choices=PROVIDERS,
                        help='choose one pair: OpenAI (ChatGPT and Codex) or Anthropic (Claude Chat and Claude Code)')
    parser.add_argument('--agent', choices=('all', *AGENTS),
                        default='all', help='use the selected provider pair or restrict it to one source')
    parser.add_argument('--chatgpt-export', type=Path, action='append', metavar='ZIP_OR_JSON',
                        help='add a ChatGPT export (repeat for multiple ZIPs, JSONs or folders)')
    parser.add_argument('--claude-export', type=Path, action='append', metavar='ZIP_OR_JSON',
                        help='add a Claude Chat export (repeat for multiple ZIPs, JSONs or folders)')
    parser.add_argument('--chat-context', type=Path, action='append', metavar='JSON_FILE', default=[],
                        help='add quick chat context as qualitative evidence without using it for activity counts')
    parser.add_argument('--context-deck', type=Path, metavar='JSON_FILE',
                        help='render a share-safe recap from available chat context without scanning local history')
    parser.add_argument('--lang', choices=('en', 'es'), default='en')
    parser.add_argument('--timezone', help='IANA timezone, e.g. Asia/Shanghai (default: system local)')
    parser.add_argument('--codex-dir', type=Path, help='override the Codex session directory')
    parser.add_argument('--claude-dir', type=Path, help='override the Claude Code project log directory')
    parser.add_argument('--demo', action='store_true', help='use synthetic data without reading logs')
    parser.add_argument('--output', type=Path, help='path to a new HTML file (default: a private temporary folder)')
    parser.add_argument('--private-moments', type=Path, metavar='NEW_TXT_FILE',
                        help='optionally write the selected question verbatim to a separate local text file')
    parser.add_argument('--private-receipts', action='store_true',
                        help='show short source excerpts in the local viewer, excluded from exports')
    options = parser.parse_args()
    receipts = {} if options.private_receipts else None
    private_moment = [] if options.private_moments else None
    context_cards = None
    selected = options.agent
    exports = {key: [path.expanduser() for path in paths] for key, paths in (
        ('chatgpt', options.chatgpt_export), ('claude-chat', options.claude_export),
    ) if paths}
    if selected == 'claude-chat' and selected not in exports and not options.demo:
        parser.error(f'--agent {selected} requires its conversation export')
    if any(selected not in ('all', key) for key in exports):
        parser.error('select your provider pair to combine coding logs and chat exports')
    if options.chat_context and selected != 'all':
        parser.error('use --agent all with --chat-context')
    if options.demo and (exports or options.chat_context or options.context_deck or options.private_moments):
        parser.error('--demo uses only fictional data')
    if options.context_deck and (exports or options.chat_context or selected != 'all' or options.private_moments or options.private_receipts):
        parser.error('--context-deck is a context-only recap')
    try:
        zone = ZoneInfo(options.timezone) if options.timezone else None
    except (ZoneInfoNotFoundError, ValueError):
        parser.error('unknown timezone. Use an IANA name and install system timezone data if needed.')
    year = datetime.now(zone).year if options.year is None else options.year
    if not 1 <= year <= 9999:
        parser.error('year must be between 1 and 9999')
    try:
        contexts = load_chat_context([path.expanduser() for path in options.chat_context], year)
    except ValueError as error:
        parser.error(str(error))
    requested_sources = set(exports) | set(contexts)
    if selected != 'all':
        requested_sources.add(selected)
    candidates = [key for key, pair in PROVIDERS.items() if requested_sources.issubset(pair)]
    if not candidates or (options.provider and options.provider not in candidates):
        parser.error('use one provider per recap: ChatGPT and Codex, or Claude Chat and Claude Code')
    provider = options.provider or candidates[0]
    pair = PROVIDERS[provider]
    if options.context_deck:
        try:
            context_cards = load_context_deck(options.context_deck.expanduser(), year, options.lang, provider)
        except ValueError as error:
            parser.error(str(error))
        print('Coverage: available chat context. No message totals or activity times.', file=sys.stderr)
    elif options.demo:
        stats = demo(year, provider)
        receipts = {
            'question': 'Could a raccoon run a coworking space if it only accepts shiny objects?',
            'pitches': ['I want to build a tool that names all my untitled notes.',
                        'What if we built a virtual tutor for people learning during their commute?'],
        }
    else:
        codex_home = Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex').expanduser()
        claude_home = Path(os.environ.get('CLAUDE_CONFIG_DIR') or Path.home() / '.claude').expanduser()
        defaults = {
            'codex': [options.codex_dir.expanduser()] if options.codex_dir else [codex_home / 'sessions', codex_home / 'archived_sessions'],
            'claude': [options.claude_dir.expanduser()] if options.claude_dir else [claude_home / 'projects'],
        }
        roots = {key: directories for key, directories in defaults.items()
                 if key in pair and selected in ('all', key, 'chatgpt')}
        try:
            local_codex = codex_home if 'codex' in roots and not options.codex_dir else None
            registry = Path.home() / 'Library' / 'Application Support' / 'obsidian' / 'obsidian.json'
            claudian_ids = claudian_session_ids(registry) if local_codex else set()
            stats, diagnostics = collect(roots, year, zone, private_moment, chat_exports=exports, selected=selected,
                                         codex_home=local_codex, claudian_ids=claudian_ids, receipts=receipts)
            stats['chatContext'] = {source: context for source, context in contexts.items()
                                    if source not in stats['agents']}
        except (OSError, BadZipFile, RuntimeError, json.JSONDecodeError, RecursionError):
            sys.exit('Could not read a chat export. Choose the original ZIP, a conversations JSON file, or its extracted folder.')
        except ValueError as error:
            sys.exit(str(error))
        print(f"Scanned {diagnostics['files']:,} local logs and {diagnostics['chat_files']:,} export files. "
              f"Unreadable logs: {diagnostics['unreadable_files']:,}. Skipped malformed rows: {diagnostics['unreadable_rows']:,}.",
              file=sys.stderr)
        print('Counted sources: ' + (', '.join(AGENTS[key] for key in stats['agents']) or 'none') + '. '
              f"Local ChatGPT Work messages: {stats['localWork']:,}. Claudian messages: {stats['claudian']:,}. "
              f"Recovered local history sessions: {diagnostics['recovered_sessions']:,}. "
              f"Unreadable history databases: {diagnostics['unreadable_history']:,}. "
              'Qualitative sources: ' + (', '.join(AGENTS[key] for key in stats['chatContext']) or 'none') + '.', file=sys.stderr)
        if not stats['total']:
            sys.exit(f'No recognized text messages for {year}. Check --year / --agent, set a log directory, or try --demo.')
    if options.output:
        output = options.output.expanduser().resolve()
    else:
        filename = 'private-recap.html' if options.private_receipts and not options.demo else 'index.html'
        output = Path(tempfile.mkdtemp(prefix=f'ai-wrapped-{year}-')) / filename
    try:
        with os.fdopen(os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w', encoding='utf-8') as handle:
            if context_cards is not None:
                state = {'cards': context_cards, 'year': year, 'lang': options.lang, 'contextBased': True}
            else:
                state = {'stats': stats, 'sourcePair': pair, 'lang': options.lang, 'demo': options.demo}
            if receipts:
                state['receipts'] = receipts
            handle.write(viewer(state))
    except OSError as error:
        sys.exit(f'Could not create viewer: {error.strerror}. Choose a new filename in an existing directory.')
    print(output)
    if private_moment:
        try:
            path = options.private_moments.expanduser().resolve()
            with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w', encoding='utf-8') as handle:
                handle.write(private_moment[0] + '\n')
        except OSError as error:
            sys.exit(f'No private question saved: {error.strerror}. Choose a new filename in an existing directory.')
        print(f'Private question saved locally: {path}', file=sys.stderr)
    elif options.private_moments:
        print('No matching quirky question found. No private file written.', file=sys.stderr)


if __name__ == '__main__':
    main()
