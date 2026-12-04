from datetime import timezone, timedelta
import json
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
        self.assertEqual(public, same_public)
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

    def test_demo_distribution_matches_total(self):
        stats = demo(2026)
        for key in ('hours', 'weekdays', 'months'):
            self.assertEqual(sum(stats[key]), stats['total'])


if __name__ == '__main__':
    unittest.main()
