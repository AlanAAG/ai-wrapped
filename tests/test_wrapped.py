from datetime import timezone, timedelta
import json
import re
import sqlite3
import subprocess
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'skills' / 'ai-wrapped' / 'scripts'))
from wrapped import collect, demo, viewer


SECRET = 'PRIVATE_PROJECT_<example@company.invalid>'


def write_log(path, *records):
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = [json.dumps(record) if not isinstance(record, str) else record for record in records]
    path.write_text('\n'.join(rows), encoding='utf-8')


def codex(kind, payload, when='2025-12-31T23:20:00Z'):
    return {'type': kind, 'timestamp': when, 'payload': payload}


def claude(uuid, content, **flags):
    return {
        'type': 'user', 'timestamp': '2026-01-02T06:30:00Z', 'uuid': uuid, 'sessionId': 'SECRET_SESSION',
        'message': {'role': 'user', 'content': content}, **flags,
    }


class WrappedTests(unittest.TestCase):
    def test_year_boundary_mirrors_distinct_repeats_and_private_output(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            prompt = 'Please fix this bug and try again ' + SECRET
            meta = codex('session_meta', {'id': 'HIDDEN_CODEX'})
            user = codex('event_msg', {'type': 'user_message', 'message': prompt})
            another = codex('event_msg', {'type': 'user_message', 'message': prompt}, '2026-01-01T23:20:00Z')
            mirror = codex('response_item', {'role': 'user', 'type': 'message', 'content': [{'type': 'input_text', 'text': prompt}]})
            write_log(root / 'codex/a.jsonl', meta, user, mirror, another)
            write_log(root / 'codex/b.jsonl', meta, user, another)
            write_log(root / 'codex/helper.jsonl', codex('session_meta', {'id': 'HELPER', 'source': {'subagent': 'review'}}), user)
            write_log(root / 'claude/a.jsonl', claude('UUID_A', 'gracias por el CSS'),
                      claude('UUID_A', 'gracias por el CSS'), claude('UUID_B', prompt, isMeta=True),
                      claude('UUID_C', [{'type': 'tool_result', 'content': prompt}]),
                      claude('UUID_D', [{'type': 'text', 'text': prompt}], isSidechain=True), '{broken')
            write_log(root / 'claude/subagents/agent-a.jsonl', claude('UUID_E', prompt))
            stats, diagnostics = collect({'codex': [root / 'codex'], 'claude': [root / 'claude']},
                                         2026, timezone(timedelta(hours=8)))
        self.assertEqual(stats['agents'], {'codex': 2, 'claude': 1})
        self.assertEqual(stats['sessions'], 2)
        self.assertEqual(stats['hours'][7], 2)
        self.assertEqual(stats['hours'][14], 1)
        self.assertEqual(stats['medianActiveDay'], 1.5)
        self.assertEqual(stats['streak'], 2)
        self.assertEqual(stats['habits'], {'please': 2, 'retry': 2, 'thanks': 1})
        self.assertEqual(stats['themes'], {'debug': 2, 'design': 1})
        self.assertEqual(diagnostics['unreadable_rows'], 1)
        html = viewer({'stats': stats, 'lang': 'es', 'demo': False})
        for private in ('PRIVATE_PROJECT', 'example@company', 'HIDDEN_CODEX', 'SECRET_SESSION', 'UUID_A', '2026-01-02'):
            self.assertNotIn(private, html)

    def test_codex_fallback_and_exclusion_of_wrappers(self):
        def response(text):
            return codex('response_item', {'type': 'message', 'role': 'user',
                         'content': [{'type': 'input_text', 'text': text}]}, '2026-01-01T12:00:00Z')
        with TemporaryDirectory() as folder:
            root = Path(folder)
            write_log(root / 'codex.jsonl', response('<environment_context>please</environment_context>'),
                      response('# AGENTS.md instructions for folder XYZ'), response('gracias'))
            stats, _ = collect({'codex': [root]}, 2026, timezone.utc)
        self.assertEqual(stats['total'], 1)
        self.assertEqual(stats['habits'], {'thanks': 1})

    def test_detects_pitches_and_keeps_optional_question_separate(self):
        question = '¿Y si un mapache administra el proyecto PRIVADO_123?'
        with TemporaryDirectory() as folder:
            root = Path(folder)
            write_log(root / 'claude.jsonl',
                      claude('a', 'Tengo una idea para un negocio de automatización.'),
                      claude('b', 'I have an idea for a startup.'),
                      claude('c', '¿Cómo arreglo un bug en la app?'),
                      claude('e', 'Quiero hacer una app que lleve la cuenta.'),
                      claude('f', 'I want to build a platform for volunteers.'),
                      claude('d', question))
            public, _ = collect({'claude': [root]}, 2026, timezone.utc)
            private = []
            same_public, _ = collect({'claude': [root]}, 2026, timezone.utc, private)
            receipts = {}
            with_receipts, _ = collect({'claude': [root]}, 2026, timezone.utc, receipts=receipts)
        self.assertEqual(public, same_public)
        self.assertEqual(public, with_receipts)
        self.assertEqual(receipts['question'], question)
        self.assertIn('Tengo una idea para un negocio de automatización.', receipts['pitches'])
        self.assertEqual(public['pitchMessages'], 4)
        self.assertEqual(public['pitchSessions'], 1)
        self.assertEqual(public['oddQuestion'], 'unexpected')
        self.assertEqual(public['themes']['business'], 2)
        self.assertEqual(private, [question])
        self.assertNotIn('PRIVADO_123', viewer({'stats': public, 'lang': 'es', 'demo': False}))

    def test_chatgpt_zip_uses_active_branch_and_deduplicates(self):
        def node(identity, parent, role, parts, timestamp=1767321000, **metadata):
            return {'parent': parent, 'message': {
                'id': identity, 'author': {'role': role}, 'create_time': timestamp,
                'content': {'parts': parts}, 'metadata': metadata,
            }}

        chat = [{
            'conversation_id': 'HIDDEN_CHAT_ID', 'title': 'HIDDEN_TITLE', 'current_node': 'answer',
            'mapping': {
                'draft': node('draft', None, 'user', ['Tengo una idea de negocio']),
                'before': node('before', None, 'user', ['Old year'], timestamp=1767000000),
                'hidden': node('hidden', 'before', 'user', ['Tengo una idea'], is_visually_hidden_from_conversation=True),
                'question': node('question', 'hidden', 'user', ['Gracias PRIVADO_987', {'asset_pointer': 'hidden.png'}]),
                'answer': node('answer', 'question', 'assistant', ['Intenta otra vez']),
            },
        }]
        with TemporaryDirectory() as folder:
            root = Path(folder)
            export = root / 'Export test.zip'
            with ZipFile(export, 'w') as archive:
                archive.writestr('exports/conversations-000.json', json.dumps(chat))
                archive.writestr('exports/conversations-001.json', json.dumps(chat))
                archive.writestr('account.json', 'invalid contents; irrelevant to parser')
            stats, diagnostics = collect({}, 2026, timezone.utc, chatgpt_export=export)
        self.assertEqual(diagnostics['chat_files'], 2)
        self.assertEqual(stats['agents'], {'chatgpt': 1})
        self.assertEqual(stats['sessions'], 1)
        self.assertEqual(stats['habits'], {'thanks': 1})
        self.assertEqual(stats['pitchMessages'], 0)
        html = viewer({'stats': stats, 'lang': 'es', 'demo': False})
        for private in ('HIDDEN_TITLE', 'HIDDEN_CHAT_ID', 'PRIVADO_987'):
            self.assertNotIn(private, html)

    def test_cli_pairs_each_chat_export_with_its_own_coding_logs(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            write_log(root / 'codex/record.jsonl', codex('event_msg', {'type': 'user_message',
                      'message': 'fix a bug'}, '2026-01-01T13:20:00Z'))
            write_log(root / 'codex/work.jsonl', codex('session_meta',
                      {'id': 'work-conversation', 'originator': 'codex_work_desktop'}),
                      codex('event_msg', {'type': 'user_message', 'message': 'Research this topic'}, '2026-01-01T13:20:00Z'))
            write_log(root / 'code/record.jsonl', claude('same-id', 'Please research this idea.'))
            chatgpt = root / 'gpt.json'
            chatgpt.write_text(json.dumps([{'id': 'gpt-conversation', 'mapping': {'node': {'message': {
                'id': 'same-id', 'author': {'role': 'user'}, 'create_time': 1767321000,
                'content': {'parts': ['Design a CSS layout']},
            }}}}]), encoding='utf-8')
            claude_zip = root / 'claude-chat.zip'
            conversations = [{'uuid': 'claude-chat-conversation', 'chat_messages': [
                {'uuid': 'same-id', 'sender': 'human', 'created_at': '2026-01-03T12:00:00Z',
                 'content': [{'type': 'text', 'text': 'I have an idea, ' + SECRET}], 'text': 'duplicate'},
                {'uuid': 'assistant', 'sender': 'assistant', 'created_at': '2026-01-03T12:12:00Z',
                 'text': 'Please please'},
            ]}]
            with ZipFile(claude_zip, 'w') as archive:
                archive.writestr('nested/conversations.json', json.dumps(conversations))
            base = [sys.executable, str(Path(sys.path[0]) / 'wrapped.py'), '--year', '2026', '--timezone', 'UTC',
                    '--codex-dir', str(root / 'codex'), '--claude-dir', str(root / 'code')]
            cases = [
                (['--chatgpt-export', str(chatgpt)], {'codex': 1, 'chatgpt': 2}, ['chatgpt', 'codex'], 0),
                (['--claude-export', str(claude_zip)] * 2, {'claude': 1, 'claude-chat': 1}, ['claude-chat', 'claude'], 1),
                ([], {'codex': 1, 'chatgpt': 1}, ['chatgpt', 'codex'], 0),
                (['--agent', 'codex'], {'codex': 1}, ['chatgpt', 'codex'], 0),
                (['--agent', 'chatgpt'], {'chatgpt': 1}, ['chatgpt', 'codex'], 0),
            ]
            for index, (arguments, counts, pair, pitches) in enumerate(cases):
                output = root / f'wrapped-{index}.html'
                result = subprocess.run(base + arguments + ['--output', str(output)], text=True, capture_output=True, check=True)
                html = output.read_text(encoding='utf-8')
                state = json.loads(re.search(r'id="wrapped-state">(.*?)</script>', html)[1])
                self.assertIn('Counted sources:', result.stderr)
                self.assertEqual(state['stats']['agents'], counts)
                self.assertEqual(state['stats']['total'], sum(counts.values()))
                self.assertEqual(state['stats']['pitchMessages'], pitches)
                self.assertEqual(state['sourcePair'], pair)
                self.assertEqual(state['stats']['localWork'], int('chatgpt' in counts))
                self.assertNotIn('PRIVATE_PROJECT', html)
            wrong = subprocess.run(base + ['--chatgpt-export', str(chatgpt), '--claude-export', str(claude_zip)],
                                   text=True, capture_output=True)
            self.assertEqual(wrong.returncode, 2)
            self.assertIn('one provider per recap', wrong.stderr)

            quick = root / 'context.json'
            quick.write_text(json.dumps({'year': 2026, 'source': 'claude-chat', 'themes': ['business', SECRET],
                                         'pitch': True, 'habit': 'retry', 'oddQuestion': 'unexpected'}), encoding='utf-8')
            quick_output = root / 'with-context.html'
            subprocess.run(base + ['--chat-context', str(quick), '--output', str(quick_output)],
                           text=True, capture_output=True, check=True)
            quick_html = quick_output.read_text(encoding='utf-8')
            merged = json.loads(re.search(r'id="wrapped-state">(.*?)</script>', quick_html)[1])['stats']
            self.assertEqual(merged['total'], 1)
            self.assertEqual(merged['pitchMessages'], 0)
            self.assertEqual(merged['chatContext']['claude-chat']['themes'], ['business'])
            self.assertTrue(merged['chatContext']['claude-chat']['pitch'])
            self.assertNotIn('PRIVATE_PROJECT', quick_html)

    def test_recovers_desktop_history_with_thread_scoped_item_ids(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            write_log(root / 'sessions/present.jsonl', codex('session_meta', {'id': 'present'}),
                      codex('event_msg', {'type': 'user_message', 'message': 'Review this'}, '2026-01-01T12:00:00Z'))
            with sqlite3.connect(root / 'state_5.sqlite') as catalog:
                catalog.execute('CREATE TABLE threads (id, originator, thread_source, source)')
                catalog.executemany('INSERT INTO threads VALUES (?, ?, ?, ?)', [
                    ('present', None, 'user', 'vscode'), ('old-one', None, None, 'vscode'),
                    ('old-two', 'claudian', 'user', 'vscode'), ('work', 'codex_work_desktop', 'user', 'vscode'),
                    ('guardian', 'codex_work_desktop', 'guardian_review', 'vscode'),
                ])
            items = root / 'thread_history_1.sqlite'
            with sqlite3.connect(items) as history:
                history.execute('CREATE TABLE thread_items (thread_id, item_id, created_at_ms, item_json, item_type, rollout_ordinal)')
                history.executemany('INSERT INTO thread_items VALUES (?, ?, ?, ?, ?, ?)', [
                    (thread, 'reused-id', 1767321000000, json.dumps({'content': [{'type': 'text', 'text': message}]}), 'userMessage', 0)
                    for thread, message in [('present', 'Duplicate'), ('old-one', 'Fix a bug ' + SECRET),
                                            ('old-two', 'Please review'), ('work', 'Write a post'), ('guardian', 'ignored')]
                ])
            original = items.read_bytes()
            stats, diagnostics = collect({'codex': [root / 'sessions']}, 2026, timezone.utc, codex_home=root,
                                         claudian_ids={'old-one'})
            self.assertEqual(items.read_bytes(), original)
        self.assertEqual(stats['agents'], {'codex': 3, 'chatgpt': 1})
        self.assertEqual(stats['claudian'], 2)
        self.assertEqual(stats['localWork'], 1)
        self.assertEqual(diagnostics['recovered_sessions'], 3)
        html = viewer({'stats': stats, 'lang': 'en', 'demo': False})
        self.assertNotIn('PRIVATE_PROJECT', html)
        self.assertNotIn('old-one', html)

    def test_empty_history_can_render_a_context_deck_without_inventing_counts(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            context = root / 'context.json'
            output = root / 'wrapped.html'
            context.write_text(json.dumps({
                'themes': {'headline': 'Making things', 'detail': 'You kept coming back to small prototypes.',
                           'punchline': 'The side project started having side projects.'},
            }), encoding='utf-8')
            base = [sys.executable, str(Path(sys.path[0]) / 'wrapped.py'),
                    '--context-deck', str(context), '--provider', 'anthropic', '--year', '2026']
            result = subprocess.run(base + ['--output', str(output)], text=True, capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            state = json.loads(re.search(r'id="wrapped-state">(.*?)</script>', output.read_text())[1])
            self.assertTrue(state['contextBased'])
            self.assertNotIn('stats', state)
            self.assertEqual(len(state['cards']), 11)
            self.assertEqual(state['cards'][1]['metric'], 'No count')
            self.assertEqual(state['cards'][4]['metric'], 'Making things')
            self.assertEqual(state['cards'][-1]['nextYear'], '2027')
            context.write_text(json.dumps({'unknown': {'headline': 'No thanks'}}), encoding='utf-8')
            bad = subprocess.run(base + ['--output', str(root / 'bad.html')], text=True, capture_output=True)
            self.assertNotEqual(bad.returncode, 0)
            self.assertIn('Unknown card', bad.stderr)

    def test_demo_distribution_matches_total(self):
        stats = demo(2026)
        for key in ('hours', 'weekdays', 'months'):
            self.assertEqual(sum(stats[key]), stats['total'])


if __name__ == '__main__':
    unittest.main()
